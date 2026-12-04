import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, sendEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, isLocalhostIp } from "@/lib/rate-limiter";

// Max 3 contact messages per IP within 5 minutes
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 3;
const MAX_BODY_BYTES = 16 * 1024; // 16 KB
const EMAIL_REGEX = /^[^\s@?,;&<>"']+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

type ParsedBodyResult =
    | { ok: true; data: Record<string, unknown> }
    | { ok: false; status: 400 | 413; error: string };

async function readJsonBodyWithLimit(
    request: NextRequest,
    maxBytes: number
): Promise<ParsedBodyResult> {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
        const declaredLength = Number(contentLengthHeader);
        if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
            return { ok: false, status: 413, error: "İstek boyutu çok büyük." };
        }
    }

    let rawText: string;
    if (request.body) {
        const reader = request.body.getReader();
        const chunks: Uint8Array[] = [];
        let totalBytes = 0;

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) {
                    totalBytes += value.byteLength;
                    if (totalBytes > maxBytes) {
                        await reader.cancel().catch(() => undefined);
                        return { ok: false, status: 413, error: "İstek boyutu çok büyük." };
                    }
                    chunks.push(value);
                }
            }
        } catch {
            return { ok: false, status: 400, error: "Geçersiz istek gövdesi." };
        }

        const merged = new Uint8Array(totalBytes);
        let offset = 0;
        for (const chunk of chunks) {
            merged.set(chunk, offset);
            offset += chunk.byteLength;
        }
        rawText = new TextDecoder().decode(merged);
    } else {
        try {
            rawText = await request.text();
        } catch {
            return { ok: false, status: 400, error: "Geçersiz istek gövdesi." };
        }
        if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
            return { ok: false, status: 413, error: "İstek boyutu çok büyük." };
        }
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(rawText);
    } catch {
        return { ok: false, status: 400, error: "Geçersiz JSON formatı." };
    }

    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        return { ok: false, status: 400, error: "Geçersiz istek formatı." };
    }

    return { ok: true, data: parsed as Record<string, unknown> };
}

function sanitizeHeaderValue(text: string): string {
    let out = "";
    for (let i = 0; i < text.length; i += 1) {
        const code = text.charCodeAt(i);
        out += code < 32 || code === 127 ? " " : text[i];
    }
    return out.replace(/\s+/g, " ").trim();
}

export async function POST(request: NextRequest) {
    try {
        // 1. Extract client IP directly from server/proxy headers
        const ipAddress = getClientIp(request);
        const userAgent = (request.headers.get("user-agent") || "unknown").slice(0, 500);

        // 2. Rate limiting check (never exempt "unknown"; only exempt localhost in local dev)
        const isDevLocalhost =
            process.env.NODE_ENV === "development" && isLocalhostIp(ipAddress);

        if (!isDevLocalhost) {
            const rateResult = checkRateLimit(
                `contact_api_${ipAddress}`,
                MAX_REQUESTS_PER_WINDOW,
                RATE_LIMIT_WINDOW_MS
            );

            if (!rateResult.allowed) {
                return NextResponse.json(
                    { error: "Çok fazla istek gönderdiniz. Lütfen birkaç dakika sonra tekrar deneyin." },
                    {
                        status: 429,
                        headers: {
                            "Retry-After": rateResult.retryAfter.toString(),
                            "X-RateLimit-Limit": rateResult.limit.toString(),
                            "X-RateLimit-Remaining": "0",
                            "X-RateLimit-Reset": rateResult.resetAt.toString(),
                        },
                    }
                );
            }
        }

        // 3. Enforce body size limit and parse JSON safely
        const bodyResult = await readJsonBodyWithLimit(request, MAX_BODY_BYTES);
        if (!bodyResult.ok) {
            return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
        }

        const { name, email, subject, message, website_url } = bodyResult.data;

        // 4. Honeypot check: If the hidden honeypot field is filled, it's an automated bot
        if (website_url !== undefined && website_url !== null && String(website_url).trim().length > 0) {
            // Silently drop and pretend success to mislead spam bots
            return NextResponse.json({ success: true, message: "Mesajınız başarıyla gönderildi!" });
        }

        // 5. Validation
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof subject !== "string" ||
            typeof message !== "string"
        ) {
            return NextResponse.json(
                { error: "Lütfen tüm alanları doldurun." },
                { status: 400 }
            );
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim();
        const cleanSubject = subject.trim();
        const cleanMessage = message.trim();

        if (!cleanName || !cleanEmail || !cleanSubject || !cleanMessage) {
            return NextResponse.json(
                { error: "Lütfen tüm alanları doldurun." },
                { status: 400 }
            );
        }

        if (!EMAIL_REGEX.test(cleanEmail)) {
            return NextResponse.json(
                { error: "Lütfen geçerli bir e-posta adresi girin." },
                { status: 400 }
            );
        }

        if (
            cleanName.length > 100 ||
            cleanEmail.length > 200 ||
            cleanSubject.length > 200 ||
            cleanMessage.length > 5000
        ) {
            return NextResponse.json(
                { error: "Giriş alanları çok uzun." },
                { status: 400 }
            );
        }

        // 6. Save to Supabase (with backward compatibility for ip_address column)
        const supabase = createAdminClient();

        let insertError = null;
        const { error: errWithIp } = await supabase.from("contact_messages").insert({
            name: cleanName,
            email: cleanEmail,
            subject: cleanSubject,
            message: cleanMessage,
            user_agent: userAgent,
            ip_address: ipAddress,
            timestamp: Date.now(),
        });

        if (errWithIp) {
            // If ip_address column does not exist yet in contact_messages, fallback without it
            if (errWithIp.message?.includes("ip_address") || errWithIp.code === "42703") {
                const { error: errFallback } = await supabase.from("contact_messages").insert({
                    name: cleanName,
                    email: cleanEmail,
                    subject: cleanSubject,
                    message: cleanMessage,
                    user_agent: userAgent,
                    timestamp: Date.now(),
                });
                insertError = errFallback;
            } else {
                insertError = errWithIp;
            }
        }

        if (insertError) {
            console.error("Supabase contact_messages insert error:", insertError);
            throw insertError;
        }

        // 7. Notifications
        // --- Option A: Resend Email Notification (Direct to Proton Mail / Inbox) ---
        try {
            const safeMailtoEmail = encodeURIComponent(cleanEmail);
            const emailHtml = `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 28px; background-color: #ffffff; border-radius: 18px; border: 1px solid #e5e7eb;">
                <div style="border-bottom: 2px solid #8b5cf6; padding-bottom: 16px; margin-bottom: 24px;">
                    <h2 style="color: #111827; margin: 0; font-size: 20px; font-weight: 800;">📨 Web Sitenden Yeni İletişim Mesajı</h2>
                    <p style="color: #6b7280; font-size: 13px; margin: 4px 0 0 0;">keremkuyucu.com.tr üzerinden yeni bir ziyaretçi formu doldurdu</p>
                </div>

                <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
                    <tr>
                        <td style="padding: 8px 0; color: #6b7280; font-size: 13px; width: 110px;"><strong>Gönderen:</strong></td>
                        <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: bold;">${escapeHtml(cleanName)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #6b7280; font-size: 13px;"><strong>E-posta:</strong></td>
                        <td style="padding: 8px 0; color: #8b5cf6; font-size: 14px; font-weight: bold;">
                            <a href="mailto:${safeMailtoEmail}" style="color: #8b5cf6; text-decoration: none;">${escapeHtml(cleanEmail)}</a>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #6b7280; font-size: 13px;"><strong>Konu:</strong></td>
                        <td style="padding: 8px 0; color: #111827; font-size: 14px; font-weight: 600;">${escapeHtml(cleanSubject)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; color: #6b7280; font-size: 13px;"><strong>IP Adresi:</strong></td>
                        <td style="padding: 8px 0; color: #4b5563; font-size: 13px; font-family: monospace;">${escapeHtml(ipAddress)}</td>
                    </tr>
                </table>

                <div style="background-color: #f9fafb; border-radius: 14px; padding: 20px; border-left: 4px solid #8b5cf6; margin-bottom: 24px;">
                    <p style="color: #6b7280; font-size: 11px; text-transform: uppercase; font-weight: bold; margin: 0 0 8px 0; letter-spacing: 0.5px;">Mesaj:</p>
                    <p style="color: #1f2937; font-size: 14px; line-height: 1.6; margin: 0; white-space: pre-wrap;">${escapeHtml(cleanMessage)}</p>
                </div>

                <div style="text-align: center; margin: 28px 0;">
                    <a href="mailto:${safeMailtoEmail}?subject=Re:%20${encodeURIComponent(cleanSubject)}" style="display: inline-block; background-color: #8b5cf6; color: #ffffff; text-decoration: none; padding: 13px 32px; border-radius: 12px; font-weight: bold; font-size: 14px; box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);">
                        ✉️ ${escapeHtml(cleanName)} Kişisine Yanıt Ver
                    </a>
                </div>

                <div style="border-top: 1px solid #f3f4f6; padding-top: 16px; text-align: center; color: #9ca3af; font-size: 11px;">
                    <span>Cihaz: ${escapeHtml(userAgent.slice(0, 100))}</span> • <span>Tarih: ${new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</span>
                </div>
            </div>
            `;

            const safeHeaderSubject = sanitizeHeaderValue(cleanSubject);
            const safeHeaderName = sanitizeHeaderValue(cleanName);

            const emailRes = await sendEmail({
                replyTo: sanitizeHeaderValue(cleanEmail),
                subject: `📨 Yeni İletişim Mesajı: ${safeHeaderSubject} (${safeHeaderName})`,
                html: emailHtml,
            });

            if (!emailRes.success) {
                console.error("Resend notification failed:", emailRes.error);
            }
        } catch (resendErr) {
            console.error("Resend notification error:", resendErr);
        }

        return NextResponse.json({ success: true, message: "Mesajınız başarıyla gönderildi!" });
    } catch (error) {
        console.error("Contact form error:", error);
        return NextResponse.json(
            { error: "Bir hata oluştu. Lütfen tekrar deneyin." },
            { status: 500 }
        );
    }
}
