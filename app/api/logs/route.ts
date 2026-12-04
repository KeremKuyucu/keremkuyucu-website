import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limiter';

const RATE_LIMIT_MAX_REQUESTS = 60;
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const MAX_BODY_BYTES = 16 * 1024; // 16 KB
const MAX_METADATA_BYTES = 4 * 1024; // 4 KB
const MAX_METADATA_KEYS = 30;
const MAX_EXTRA_ROOT_KEYS = 15;
const MAX_METADATA_DEPTH = 3;
const MAX_METADATA_ARRAY_LENGTH = 25;
const MAX_METADATA_KEY_LENGTH = 64;
const MAX_METADATA_STRING_LENGTH = 500;
const MAX_ROOT_SCALAR_STRING_LENGTH = 256;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getCorsHeaders(origin: string | null): Record<string, string> {
  let allowedOrigin = 'https://keremkuyucu.com.tr'; // Default origin
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'keremkuyucu.com.tr' ||
          parsed.hostname.endsWith('.keremkuyucu.com.tr'))
      ) {
        allowedOrigin = origin;
      }
    } catch {
      // Ignore URL parsing errors
    }
  }
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

type ParsedBodyResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: 400 | 413; error: string };

async function readJsonBodyWithLimit(
  request: Request,
  maxBytes: number
): Promise<ParsedBodyResult> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return { ok: false, status: 413, error: 'Payload too large' };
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
            return { ok: false, status: 413, error: 'Payload too large' };
          }
          chunks.push(value);
        }
      }
    } catch {
      return { ok: false, status: 400, error: 'Invalid request body' };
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
      return { ok: false, status: 400, error: 'Invalid request body' };
    }
    if (Buffer.byteLength(rawText, 'utf8') > maxBytes) {
      return { ok: false, status: 413, error: 'Payload too large' };
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON body' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, status: 400, error: 'JSON body must be an object' };
  }

  return { ok: true, data: parsed };
}

function sanitizeJsonValue(value: unknown, depth: number): JsonValue | undefined {
  if (value === null) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string') return value.slice(0, MAX_METADATA_STRING_LENGTH);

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

function safeDecodeUriComponent(raw: string | null): string | null {
  if (!raw) return null;
  try {
    return decodeURIComponent(raw).slice(0, 100);
  } catch {
    return raw.slice(0, 100);
  }
}

function extractRequiredString(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function extractRequiredId(value: unknown, maxLen: number): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed.slice(0, maxLen) : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value).slice(0, maxLen);
  }
  return null;
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  const ipAddress = getClientIp(request);
  const rateResult = checkRateLimit(
    `logs_api_${ipAddress}`,
    RATE_LIMIT_MAX_REQUESTS,
    RATE_LIMIT_WINDOW_MS
  );

  const responseHeaders: Record<string, string> = {
    ...corsHeaders,
    'X-RateLimit-Limit': rateResult.limit.toString(),
    'X-RateLimit-Remaining': rateResult.remaining.toString(),
    'X-RateLimit-Reset': rateResult.resetAt.toString(),
  };

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      {
        status: 429,
        headers: {
          ...responseHeaders,
          'Retry-After': rateResult.retryAfter.toString(),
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
      app_version,
      is_debug,
      metadata,
      ...additionalData
    } = bodyResult.data;

    const cleanUid = extractRequiredId(uid, 200);
    const cleanEvent = extractRequiredString(event, 150);
    const cleanPlatform = extractRequiredString(platform, 50);
    const cleanApp =
      extractRequiredString(app, 100) ?? extractRequiredString(app_name, 100);

    // Validate required fields
    if (!cleanUid || !cleanEvent || !cleanPlatform || !cleanApp) {
      return NextResponse.json(
        { error: 'Missing required fields (uid, event, platform, app)' },
        { status: 400, headers: responseHeaders }
      );
    }

    const userAgent = (request.headers.get('user-agent') || 'unknown').slice(0, 500);

    // Extract Geo headers provided by Vercel or Cloudflare
    const geoCountryRaw =
      request.headers.get('x-vercel-ip-country') ||
      request.headers.get('cf-ipcountry') ||
      null;
    const geoCountry = geoCountryRaw ? geoCountryRaw.trim().slice(0, 16) : null;
    const geoCity = safeDecodeUriComponent(request.headers.get('x-vercel-ip-city'));
    const geoRegionRaw = request.headers.get('x-vercel-ip-country-region');
    const geoRegion = geoRegionRaw ? geoRegionRaw.trim().slice(0, 50) : null;

    // Collect bounded metadata (metadata object, bounded scalar additionalData, app_version, is_debug, geo)
    const extraMetadata: { [key: string]: JsonValue } = {};

    if (isPlainObject(metadata)) {
      const sanitized = sanitizeJsonValue(metadata, 0);
      if (isPlainObject(sanitized)) {
        Object.assign(extraMetadata, sanitized);
      }
    }

    // Accept only bounded primitive scalars from additionalData (e.g. Flutter TelemetryService)
    let extraRootCount = 0;
    for (const [key, value] of Object.entries(additionalData)) {
      if (
        extraRootCount >= MAX_EXTRA_ROOT_KEYS ||
        Object.keys(extraMetadata).length >= MAX_METADATA_KEYS
      ) {
        break;
      }
      if (
        !key ||
        key.length > MAX_METADATA_KEY_LENGTH ||
        FORBIDDEN_KEYS.has(key)
      ) {
        continue;
      }
      if (typeof value === 'string') {
        extraMetadata[key] = value.slice(0, MAX_ROOT_SCALAR_STRING_LENGTH);
        extraRootCount += 1;
      } else if (typeof value === 'number' && Number.isFinite(value)) {
        extraMetadata[key] = value;
        extraRootCount += 1;
      } else if (typeof value === 'boolean') {
        extraMetadata[key] = value;
        extraRootCount += 1;
      }
    }

    if (geoCountry && !extraMetadata.country) {
      extraMetadata.country = geoCountry;
    }
    if (geoCity && !extraMetadata.city) {
      extraMetadata.city = geoCity;
    }
    if (geoRegion && !extraMetadata.region) {
      extraMetadata.region = geoRegion;
    }

    if (
      typeof app_version === 'string' ||
      (typeof app_version === 'number' && Number.isFinite(app_version))
    ) {
      extraMetadata.app_version = String(app_version).slice(0, 50);
    }

    if (is_debug !== undefined && is_debug !== null) {
      extraMetadata.is_debug = Boolean(is_debug);
    }

    const hasExtraMetadata = Object.keys(extraMetadata).length > 0;
    if (
      hasExtraMetadata &&
      Buffer.byteLength(JSON.stringify(extraMetadata), 'utf8') > MAX_METADATA_BYTES
    ) {
      return NextResponse.json(
        { error: 'Metadata payload too large' },
        { status: 413, headers: responseHeaders }
      );
    }

    const insertPayload = {
      uid: cleanUid,
      event: cleanEvent,
      platform: cleanPlatform,
      app_name: cleanApp,
      ip_address: ipAddress.slice(0, 150),
      user_agent: userAgent,
      metadata: hasExtraMetadata ? extraMetadata : null,
    };

    const supabase = createAdminClient();

    let { error: dbError } = await supabase
      .from('app_logs')
      .insert([insertPayload]);

    if (dbError) {
      // Schema cache yenilenene kadar olası metadata eksikliği durumunda fallback
      const isMetadataColumnMissing =
        dbError.code === 'PGRST204' ||
        dbError.code === '42703' ||
        (dbError.message && dbError.message.toLowerCase().includes('metadata'));

      if (isMetadataColumnMissing) {
        console.warn(
          'app_logs tablosunda metadata sütun hatası, fallback devrede:',
          dbError.message
        );
        const baseRecord = {
          uid: insertPayload.uid,
          event: insertPayload.event,
          platform: insertPayload.platform,
          app_name: insertPayload.app_name,
          ip_address: insertPayload.ip_address,
          user_agent: insertPayload.user_agent,
        };
        const { error: fallbackError } = await supabase
          .from('app_logs')
          .insert([baseRecord]);
        dbError = fallbackError;
      }
    }

    if (dbError) {
      console.error('Supabase insert error:', dbError);
      return NextResponse.json(
        { error: 'Failed to insert log' },
        { status: 500, headers: responseHeaders }
      );
    }

    return NextResponse.json(
      { success: true },
      { status: 201, headers: responseHeaders }
    );
  } catch (e) {
    console.error('API Log error:', e);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500, headers: responseHeaders }
    );
  }
}

// Optionally, handle OPTIONS request for CORS if the flutter app makes preflight requests
export async function OPTIONS(request: Request) {
  const origin = request.headers.get('origin');
  return new NextResponse(null, {
    status: 200,
    headers: getCorsHeaders(origin),
  });
}

/*
================================================================================
 📖 TELEMETRY & APP LOGS API DOKÜMANTASYONU (AGENT & DEVELOPER REHBERİ)
================================================================================

Bu endpoint, mobil/web uygulamalarından (Flutter TelemetryService vb.) veya arka plan servislerinden gelen
analitik, telemetri ve olay (event) loglarını toplar.

📍 ENDPOINT BİLGİSİ:
  - URL: https://keremkuyucu.com.tr/api/logs
  - Metot     : POST
  - Başlıklar : Content-Type: application/json
  - CORS      : keremkuyucu.com.tr ve alt alan adları desteklenir.

--------------------------------------------------------------------------------
📥 REQUEST BODY (JSON ŞEMASI):
--------------------------------------------------------------------------------
Aşağıdaki 4 alan zorunludur:

{
  "uid": "string",          // [ZORUNLU] Cihaz veya kullanıcıya özel benzersiz ID (UUID / User ID)
  "event": "string",        // [ZORUNLU] Olay adı (Örn: "app_opened", "level_completed", "score_updated")
  "platform": "string",     // [ZORUNLU] Çalıştığı platform ("android", "ios", "web", "windows", "macos", "linux")
  "app": "string",          // [ZORUNLU] Uygulama adı veya tanımlayıcısı (Örn: "geogame", "portfolio") ("app_name" de kabul edilir)
  "app_version": "string",  // [OPSİYONEL] Uygulama sürümü (Örn: "1.6.17+23") -> metadata'ya eklenir
  "is_debug": boolean,      // [OPSİYONEL] Debug modu (true/false) -> metadata'ya eklenir
  ...additionalData         // [OPSİYONEL] Diğer dinamik event alanları (metadata objesine toplanır)
}

* Not: IP Adresi (ip_address) ve Tarayıcı/Cihaz bilgisi (user_agent) istek başlıklarından (headers)
  sunucu tarafından otomatik olarak ayrıştırılıp veritabanına eklenir.

--------------------------------------------------------------------------------
📤 YANIT (RESPONSE) FORMATLARI:
--------------------------------------------------------------------------------
- 201 Created:
    { "success": true }

- 400 Bad Request (Eksik parametre):
    { "error": "Missing required fields (uid, event, platform, app)" }

- 500 Internal Server Error (Sunucu veya veritabanı hatası):
    { "error": "Internal Server Error" }
*/
