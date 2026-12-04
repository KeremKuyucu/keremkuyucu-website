import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limiter";

const RATE_LIMIT_MAX_REQUESTS = 30;
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const MAX_BODY_BYTES = 32 * 1024; // 32 KB
const MAX_METADATA_BYTES = 8 * 1024; // 8 KB
const MAX_METADATA_KEYS = 30;
const MAX_EXTRA_ROOT_KEYS = 15;
const MAX_METADATA_DEPTH = 3;
const MAX_METADATA_ARRAY_LENGTH = 25;
const MAX_METADATA_KEY_LENGTH = 64;
const MAX_METADATA_STRING_LENGTH = 500;
const MAX_ROOT_SCALAR_STRING_LENGTH = 256;

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getCorsHeaders(origin: string | null): Record<string, string> {
    let allowedOrigin = "https://keremkuyucu.com.tr";

    if (origin) {
        try {
            const parsed = new URL(origin);
            if (
                parsed.protocol === "https:" &&
                (parsed.hostname === "keremkuyucu.com.tr" ||
                    parsed.hostname.endsWith(".keremkuyucu.com.tr"))
            ) {
                allowedOrigin = origin;
            }
        } catch {
            // Invalid origin, use default
        }
    }

    return {
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        Vary: "Origin",
    };
}

type ParsedBodyResult =
    | { ok: true; data: Record<string, unknown> }
    | { ok: false; status: 400 | 413; error: string };

async function readJsonBodyWithLimit(
    request: Request,
    maxBytes: number
): Promise<ParsedBodyResult> {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
        const declaredLength = Number(contentLengthHeader);
        if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
            return { ok: false, status: 413, error: "Payload too large" };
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
                        return { ok: false, status: 413, error: "Payload too large" };
                    }
                    chunks.push(value);
                }
            }
        } catch {
            return { ok: false, status: 400, error: "Invalid request body" };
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
            return { ok: false, status: 400, error: "Invalid request body" };
        }
        if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
            return { ok: false, status: 413, error: "Payload too large" };
        }
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(rawText);
    } catch {
        return { ok: false, status: 400, error: "Invalid JSON body" };
    }

    if (!isPlainObject(parsed)) {
        return { ok: false, status: 400, error: "JSON body must be an object" };
    }

    return { ok: true, data: parsed };
}

function sanitizeJsonValue(value: unknown, depth: number): JsonValue | undefined {
    if (value === null) return null;
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
    if (typeof value === "string") return value.slice(0, MAX_METADATA_STRING_LENGTH);

    if (depth >= MAX_METADATA_DEPTH) {
        return undefined;
    }

    if (Array.isArray(value)) {
        const result: JsonValue[] = [];
        for (const item of value) {
            if (result.length >= MAX_METADATA_ARRAY_LENGTH) break;
            const sanitized = sanitizeJsonValue(item, depth + 1);
            if (sanitized !== undefined) {
                result.push(sanitized);
            }
        }
        return result;
    }

    if (isPlainObject(value)) {
        const result: { [key: string]: JsonValue } = {};
        let keyCount = 0;
        for (const [key, nestedVal] of Object.entries(value)) {
            if (keyCount >= MAX_METADATA_KEYS) break;
            if (!key || key.length > MAX_METADATA_KEY_LENGTH || FORBIDDEN_KEYS.has(key)) {
                continue;
            }
            const sanitized = sanitizeJsonValue(nestedVal, depth + 1);
            if (sanitized !== undefined) {
                result[key] = sanitized;
                keyCount += 1;
            }
        }
        return result;
    }

    return undefined;
}

function extractRequiredString(value: unknown, maxLen: number): string | null {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed.slice(0, maxLen);
}

function extractRequiredId(value: unknown, maxLen: number): string | null {
    if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed ? trimmed.slice(0, maxLen) : null;
    }
    if (typeof value === "number" && Number.isFinite(value)) {
        return String(value).slice(0, maxLen);
    }
    return null;
}

export async function POST(request: Request) {
    const origin = request.headers.get("origin");
    const corsHeaders = getCorsHeaders(origin);

    const ipAddress = getClientIp(request);
    const rateResult = checkRateLimit(
        `error_logs_api_${ipAddress}`,
        RATE_LIMIT_MAX_REQUESTS,
        RATE_LIMIT_WINDOW_MS
    );

    const responseHeaders: Record<string, string> = {
        ...corsHeaders,
        "X-RateLimit-Limit": rateResult.limit.toString(),
        "X-RateLimit-Remaining": rateResult.remaining.toString(),
        "X-RateLimit-Reset": rateResult.resetAt.toString(),
    };

    if (!rateResult.allowed) {
        return NextResponse.json(
            { error: "Too many requests" },
            {
                status: 429,
                headers: {
                    ...responseHeaders,
                    "Retry-After": rateResult.retryAfter.toString(),
                },
            }
        );
    }

    try {
        const bodyResult = await readJsonBodyWithLimit(request, MAX_BODY_BYTES);
        if (!bodyResult.ok) {
            return NextResponse.json(
                { error: bodyResult.error },
                { status: bodyResult.status, headers: responseHeaders }
            );
        }

        const {
            uid,
            event,
            platform,
            app,
            app_name,
            message,
            stackTrace,
            stack_trace,
            metadata,
            app_version,
            is_debug,
            ...rest
        } = bodyResult.data;

        const cleanUid = extractRequiredId(uid, 200);
        const cleanEvent = extractRequiredString(event, 150);
        const cleanPlatform = extractRequiredString(platform, 50);
        const cleanApp =
            extractRequiredString(app, 100) ?? extractRequiredString(app_name, 100);
        const cleanMessage =
            typeof message === "string" && message.trim().length > 0
                ? message.slice(0, 5000)
                : null;

        // Required fields
        if (!cleanUid || !cleanEvent || !cleanPlatform || !cleanApp || !cleanMessage) {
            return NextResponse.json(
                { error: "Missing required fields (uid, event, platform, app, message)" },
                {
                    status: 400,
                    headers: responseHeaders,
                }
            );
        }

        const safeStackTrace =
            typeof stackTrace === "string" && stackTrace.length > 0
                ? stackTrace.slice(0, 10000)
                : typeof stack_trace === "string" && stack_trace.length > 0
                    ? stack_trace.slice(0, 10000)
                    : null;

        const userAgent = (request.headers.get("user-agent") || "unknown").slice(0, 500);

        const parsedMetadata: { [key: string]: JsonValue } = {};
        if (metadata !== undefined && metadata !== null) {
            if (isPlainObject(metadata)) {
                const sanitized = sanitizeJsonValue(metadata, 0);
                if (isPlainObject(sanitized)) {
                    Object.assign(parsedMetadata, sanitized);
                }
            } else if (typeof metadata === "string") {
                try {
                    const decoded: unknown = JSON.parse(metadata);
                    if (isPlainObject(decoded)) {
                        const sanitized = sanitizeJsonValue(decoded, 0);
                        if (isPlainObject(sanitized)) {
                            Object.assign(parsedMetadata, sanitized);
                        }
                    } else {
                        parsedMetadata.raw = metadata.slice(0, MAX_METADATA_STRING_LENGTH);
                    }
                } catch {
                    parsedMetadata.raw = metadata.slice(0, MAX_METADATA_STRING_LENGTH);
                }
            }
        }

        // Keep bounded scalar root properties for external callers; drop arbitrary nested blobs
        let extraRootCount = 0;
        for (const [key, value] of Object.entries(rest)) {
            if (
                extraRootCount >= MAX_EXTRA_ROOT_KEYS ||
                Object.keys(parsedMetadata).length >= MAX_METADATA_KEYS
            ) {
                break;
            }
            if (
                key === "timestamp" ||
                key === "client_timestamp" ||
                !key ||
                key.length > MAX_METADATA_KEY_LENGTH ||
                FORBIDDEN_KEYS.has(key)
            ) {
                continue;
            }
            if (typeof value === "string") {
                parsedMetadata[key] = value.slice(0, MAX_ROOT_SCALAR_STRING_LENGTH);
                extraRootCount += 1;
            } else if (typeof value === "number" && Number.isFinite(value)) {
                parsedMetadata[key] = value;
                extraRootCount += 1;
            } else if (typeof value === "boolean") {
                parsedMetadata[key] = value;
                extraRootCount += 1;
            }
        }

        if (typeof app_version === "string" || (typeof app_version === "number" && Number.isFinite(app_version))) {
            parsedMetadata.app_version = String(app_version).slice(0, 50);
        }
        if (is_debug !== undefined && is_debug !== null) {
            parsedMetadata.is_debug = Boolean(is_debug);
        }

        // Ensure timestamp is completely removed from metadata even if provided by client
        delete parsedMetadata.timestamp;
        delete parsedMetadata.client_timestamp;

        const hasMetadata = Object.keys(parsedMetadata).length > 0;
        if (
            hasMetadata &&
            Buffer.byteLength(JSON.stringify(parsedMetadata), "utf8") > MAX_METADATA_BYTES
        ) {
            return NextResponse.json(
                { error: "Metadata payload too large" },
                { status: 413, headers: responseHeaders }
            );
        }

        const baseRecord = {
            uid: cleanUid,
            app_name: cleanApp,
            platform: cleanPlatform,
            event: cleanEvent,
            message: cleanMessage,
            stack_trace: safeStackTrace,
            ip_address: ipAddress.slice(0, 150),
            user_agent: userAgent,
        };

        const supabase = createAdminClient();

        let dbError = null;

        if (hasMetadata) {
            const { error: insertWithMetaError } = await supabase
                .from("app_error_logs")
                .insert([{ ...baseRecord, metadata: parsedMetadata }]);

            if (insertWithMetaError) {
                const isMetadataColumnMissing =
                    insertWithMetaError.code === "PGRST204" ||
                    insertWithMetaError.code === "42703" ||
                    (insertWithMetaError.message &&
                        insertWithMetaError.message.toLowerCase().includes("metadata"));

                if (isMetadataColumnMissing) {
                    console.warn(
                        "app_error_logs tablosunda metadata sütunu bulunamadı. Base hata kaydı kaydediliyor:",
                        insertWithMetaError.message
                    );
                    const { error: fallbackError } = await supabase
                        .from("app_error_logs")
                        .insert([baseRecord]);
                    dbError = fallbackError;
                } else {
                    dbError = insertWithMetaError;
                }
            }
        } else {
            const { error: standardInsertError } = await supabase
                .from("app_error_logs")
                .insert([baseRecord]);
            dbError = standardInsertError;
        }

        if (dbError) {
            console.error("Supabase app_error_logs insert error:", dbError);
            return NextResponse.json(
                { error: "Failed to save error log" },
                {
                    status: 500,
                    headers: responseHeaders,
                }
            );
        }

        return NextResponse.json(
            { success: true },
            {
                status: 201,
                headers: responseHeaders,
            }
        );
    } catch (error) {
        console.error("Error Logs API error:", error);

        return NextResponse.json(
            { error: "Internal Server Error" },
            {
                status: 500,
                headers: responseHeaders,
            }
        );
    }
}

export async function OPTIONS(request: Request) {
    const origin = request.headers.get("origin");

    return new NextResponse(null, {
        status: 200,
        headers: getCorsHeaders(origin),
    });
}

/*
================================================================================
 📖 ERROR LOGS API DOKÜMANTASYONU (AGENT & DEVELOPER REHBERİ)
================================================================================

Bu endpoint, mobil/web uygulamalarından (Flutter TelemetryService.sendError vb.) gelen
hata, çökme (crash) ve istisna (exception) raporlarını toplar.

📍 ENDPOINT BİLGİSİ:
  - URL: https://keremkuyucu.com.tr/api/error-logs
  - Metot     : POST
  - Başlıklar : Content-Type: application/json
  - CORS      : keremkuyucu.com.tr ve alt alan adları desteklenir.

--------------------------------------------------------------------------------
📥 REQUEST BODY (JSON ŞEMASI):
--------------------------------------------------------------------------------
{
  "uid": "string",          // [ZORUNLU] Cihaz veya kullanıcı UID'si
  "app": "string",          // [ZORUNLU] Uygulama adı ("geogame" vb.) ("app_name" de geçerlidir)
  "platform": "string",     // [ZORUNLU] Platform adı ("android", "ios", "web", "windows" vb.)
  "event": "string",        // [ZORUNLU] Hata kategorisi / olay adı (Örn: "auth_exception", "api_timeout")
  "message": "string",      // [ZORUNLU] Hata mesajı (max 5000 karakter)
  "stackTrace": "string",   // [OPSİYONEL] Stack trace / çağrı yığını ("stack_trace" de geçerlidir)
  "metadata": object,       // [OPSİYONEL] Ekstra bağlam objesi veya JSON dizesi
  "app_version": "string",  // [OPSİYONEL] Uygulama versiyonu (metadata.app_version olarak kaydedilir)
  "is_debug": boolean       // [OPSİYONEL] Debug modu (metadata.is_debug olarak kaydedilir)
}
*/