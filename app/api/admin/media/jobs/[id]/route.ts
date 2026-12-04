import { NextResponse } from "next/server";
import { validateSession } from "@/lib/server-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACTION_TIMEOUT_MS = 15_000;
const SAFE_JOB_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

interface MediaServerConfig {
    apiUrl: string;
    apiKey: string;
}

function getMediaServerConfig(): MediaServerConfig | null {
    const rawUrl = process.env.MEDIA_API_URL?.trim();
    const apiKey = process.env.MEDIA_API_KEY?.trim();

    if (!rawUrl || !apiKey) {
        return null;
    }

    const apiUrl = rawUrl.replace(/\/+$/, "");
    if (!/^https?:\/\//i.test(apiUrl)) {
        return null;
    }

    return { apiUrl, apiKey };
}

function unconfiguredResponse() {
    return NextResponse.json(
        {
            error: "Medya sunucusu yapılandırılmamış (MEDIA_API_URL / MEDIA_API_KEY eksik).",
            configured: false,
        },
        { status: 503 }
    );
}

function extractUpstreamError(payload: unknown, fallback: string): string {
    if (!payload || typeof payload !== "object") {
        return fallback;
    }
    const record = payload as Record<string, unknown>;
    if (typeof record.error === "string" && record.error.trim()) {
        return record.error.trim();
    }
    if (typeof record.message === "string" && record.message.trim()) {
        return record.message.trim();
    }
    if (typeof record.detail === "string" && record.detail.trim()) {
        return record.detail.trim();
    }
    return fallback;
}

async function forwardJobRequest(
    config: MediaServerConfig,
    path: string,
    method: "POST" | "DELETE"
) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), ACTION_TIMEOUT_MS);

    try {
        const res = await fetch(`${config.apiUrl}${path}`, {
            method,
            headers: {
                Authorization: `Bearer ${config.apiKey}`,
                Accept: "application/json",
            },
            signal: controller.signal,
            cache: "no-store",
        });

        const data = await res.json().catch(() => null);

        if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
                return NextResponse.json(
                    {
                        error: "Medya sunucusu kimlik doğrulaması reddedildi (MEDIA_API_KEY kontrol edin).",
                    },
                    { status: 502 }
                );
            }
            if (res.status === 507) {
                return NextResponse.json(
                    {
                        error: extractUpstreamError(
                            data,
                            "100 GB medya kotası dolu. Yeni indirme için kütüphaneden dosya silin."
                        ),
                    },
                    { status: 507 }
                );
            }
            return NextResponse.json(
                {
                    error: extractUpstreamError(
                        data,
                        `Medya sunucusu hatası (HTTP ${res.status}).`
                    ),
                },
                { status: res.status >= 400 && res.status < 600 ? res.status : 502 }
            );
        }

        return NextResponse.json(data ?? { ok: true });
    } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
            return NextResponse.json(
                { error: "Medya sunucusu yanıt vermedi (zaman aşımı)." },
                { status: 504 }
            );
        }
        return NextResponse.json(
            { error: "Medya sunucusuna bağlanılamadı." },
            { status: 502 }
        );
    } finally {
        clearTimeout(timeout);
    }
}

// -----------------------------------------------------------------------------
// POST: Cancel or retry a specific download job
// -----------------------------------------------------------------------------
export async function POST(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    if (!(await validateSession(request))) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const config = getMediaServerConfig();
    if (!config) {
        return unconfiguredResponse();
    }

    const { id } = await context.params;
    const jobId = (id || "").trim();
    if (!SAFE_JOB_ID_PATTERN.test(jobId)) {
        return NextResponse.json(
            { error: "Geçersiz iş kimliği." },
            { status: 400 }
        );
    }

    let body: Record<string, unknown>;
    try {
        const parsed = await request.json();
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return NextResponse.json(
                { error: "Geçersiz istek gövdesi." },
                { status: 400 }
            );
        }
        body = parsed as Record<string, unknown>;
    } catch {
        return NextResponse.json(
            { error: "Geçersiz JSON verisi." },
            { status: 400 }
        );
    }

    const action = typeof body.action === "string" ? body.action.trim() : "";
    if (action !== "cancel" && action !== "retry") {
        return NextResponse.json(
            { error: "İşlem 'cancel' veya 'retry' olmalıdır." },
            { status: 400 }
        );
    }

    return forwardJobRequest(
        config,
        `/jobs/${encodeURIComponent(jobId)}/${action}`,
        "POST"
    );
}

// -----------------------------------------------------------------------------
// DELETE: Remove a download job record
// -----------------------------------------------------------------------------
export async function DELETE(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    if (!(await validateSession(request))) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const config = getMediaServerConfig();
    if (!config) {
        return unconfiguredResponse();
    }

    const { id } = await context.params;
    const jobId = (id || "").trim();
    if (!SAFE_JOB_ID_PATTERN.test(jobId)) {
        return NextResponse.json(
            { error: "Geçersiz iş kimliği." },
            { status: 400 }
        );
    }

    return forwardJobRequest(
        config,
        `/jobs/${encodeURIComponent(jobId)}`,
        "DELETE"
    );
}
