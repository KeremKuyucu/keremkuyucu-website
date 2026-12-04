import { NextResponse } from "next/server";
import { validateSession } from "@/lib/server-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_TIMEOUT_MS = 12_000;
const ACTION_TIMEOUT_MS = 20_000;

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
    if (Array.isArray(record.detail) && record.detail.length > 0) {
        const messages = record.detail
            .map((item) => {
                if (typeof item === "string") return item;
                if (item && typeof item === "object" && "msg" in item) {
                    return String((item as { msg: unknown }).msg);
                }
                return null;
            })
            .filter(Boolean);
        if (messages.length > 0) {
            return messages.join("; ");
        }
    }
    return fallback;
}

interface UpstreamResult<T = Record<string, unknown>> {
    ok: boolean;
    status: number;
    data: T | null;
    error?: string;
}

async function fetchMediaServer<T = Record<string, unknown>>(
    config: MediaServerConfig,
    path: string,
    options: {
        method?: "GET" | "POST" | "DELETE";
        body?: unknown;
        timeoutMs?: number;
    } = {}
): Promise<UpstreamResult<T>> {
    const controller = new AbortController();
    const timeout = setTimeout(
        () => controller.abort(),
        options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    );

    try {
        const headers: Record<string, string> = {
            Authorization: `Bearer ${config.apiKey}`,
            Accept: "application/json",
        };
        if (options.body !== undefined) {
            headers["Content-Type"] = "application/json";
        }

        const res = await fetch(`${config.apiUrl}${path}`, {
            method: options.method ?? "GET",
            headers,
            body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
            signal: controller.signal,
            cache: "no-store",
        });

        const data = (await res.json().catch(() => null)) as T | null;

        if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
                return {
                    ok: false,
                    status: 502,
                    data,
                    error: "Medya sunucusu kimlik doğrulaması reddedildi (MEDIA_API_KEY kontrol edin).",
                };
            }
            if (res.status === 507) {
                return {
                    ok: false,
                    status: 507,
                    data,
                    error: extractUpstreamError(
                        data,
                        "100 GB medya kotası dolu. Yeni indirme için kütüphaneden dosya silin."
                    ),
                };
            }
            return {
                ok: false,
                status: res.status >= 400 && res.status < 600 ? res.status : 502,
                data,
                error: extractUpstreamError(
                    data,
                    `Medya sunucusu hatası (HTTP ${res.status}).`
                ),
            };
        }

        return { ok: true, status: res.status, data };
    } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
            return {
                ok: false,
                status: 504,
                data: null,
                error: "Medya sunucusu yanıt vermedi (zaman aşımı).",
            };
        }
        return {
            ok: false,
            status: 502,
            data: null,
            error: "Medya sunucusuna bağlanılamadı.",
        };
    } finally {
        clearTimeout(timeout);
    }
}

// -----------------------------------------------------------------------------
// GET: Fetch status, jobs, and library from media-worker in parallel
// -----------------------------------------------------------------------------
export async function GET(request: Request) {
    if (!(await validateSession(request))) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const config = getMediaServerConfig();
    if (!config) {
        return unconfiguredResponse();
    }

    const [statusRes, jobsRes, libraryRes] = await Promise.all([
        fetchMediaServer<Record<string, unknown>>(config, "/status"),
        fetchMediaServer<{ ok?: boolean; jobs?: unknown[] }>(config, "/jobs"),
        fetchMediaServer<{ ok?: boolean; quota?: unknown; items?: unknown[] }>(
            config,
            "/library"
        ),
    ]);

    const firstFailure = [statusRes, jobsRes, libraryRes].find((r) => !r.ok);
    if (firstFailure) {
        return NextResponse.json(
            {
                configured: true,
                error: firstFailure.error || "Medya sunucusu verileri alınamadı.",
            },
            { status: firstFailure.status }
        );
    }

    return NextResponse.json({
        configured: true,
        status: statusRes.data ?? null,
        jobs: Array.isArray(jobsRes.data?.jobs) ? jobsRes.data.jobs : [],
        library: {
            quota: libraryRes.data?.quota ?? null,
            items: Array.isArray(libraryRes.data?.items)
                ? libraryRes.data.items
                : [],
        },
    });
}

// -----------------------------------------------------------------------------
// POST: Create a download job OR trigger Jellyfin library refresh
// -----------------------------------------------------------------------------
export async function POST(request: Request) {
    if (!(await validateSession(request))) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const config = getMediaServerConfig();
    if (!config) {
        return unconfiguredResponse();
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

    if (action === "refresh_jellyfin") {
        const upstream = await fetchMediaServer<{
            ok?: boolean;
            refreshed?: boolean;
            message?: string;
        }>(config, "/jellyfin/refresh", {
            method: "POST",
            timeoutMs: ACTION_TIMEOUT_MS,
        });

        if (!upstream.ok) {
            return NextResponse.json(
                { error: upstream.error || "Jellyfin yenileme başarısız oldu." },
                { status: upstream.status }
            );
        }

        return NextResponse.json({
            ok: true,
            refreshed: Boolean(upstream.data?.refreshed ?? true),
            message:
                upstream.data?.message ||
                "Jellyfin kütüphane taraması tetiklendi.",
        });
    }

    if (action === "create_job") {
        const url = typeof body.url === "string" ? body.url.trim() : "";
        const title = typeof body.title === "string" ? body.title.trim() : "";
        const mediaType =
            body.mediaType === "series"
                ? "series"
                : body.mediaType === "movie"
                ? "movie"
                : null;

        if (!url || !/^https?:\/\//i.test(url)) {
            return NextResponse.json(
                { error: "Geçerli bir http/https video URL adresi girin." },
                { status: 400 }
            );
        }

        if (!title) {
            return NextResponse.json(
                { error: "Başlık alanı zorunludur." },
                { status: 400 }
            );
        }

        if (!mediaType) {
            return NextResponse.json(
                { error: "Medya türü 'movie' veya 'series' olmalıdır." },
                { status: 400 }
            );
        }

        const payload: Record<string, unknown> = {
            url,
            title,
            mediaType,
        };

        if (body.year !== undefined && body.year !== null && body.year !== "") {
            const parsedYear = Number(body.year);
            if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
                return NextResponse.json(
                    { error: "Yıl 1900 ile 2100 arasında bir tam sayı olmalıdır." },
                    { status: 400 }
                );
            }
            payload.year = parsedYear;
        }

        if (body.season !== undefined && body.season !== null && body.season !== "") {
            const parsedSeason = Number(body.season);
            if (!Number.isInteger(parsedSeason) || parsedSeason < 1 || parsedSeason > 999) {
                return NextResponse.json(
                    { error: "Sezon numarası geçerli bir pozitif tam sayı olmalıdır." },
                    { status: 400 }
                );
            }
            payload.season = parsedSeason;
        }

        if (body.episode !== undefined && body.episode !== null && body.episode !== "") {
            const parsedEpisode = Number(body.episode);
            if (!Number.isInteger(parsedEpisode) || parsedEpisode < 1 || parsedEpisode > 9999) {
                return NextResponse.json(
                    { error: "Bölüm numarası geçerli bir pozitif tam sayı olmalıdır." },
                    { status: 400 }
                );
            }
            payload.episode = parsedEpisode;
        }

        if (typeof body.quality === "string" && body.quality.trim()) {
            payload.quality = body.quality.trim();
        }

        if (body.headers && typeof body.headers === "object" && !Array.isArray(body.headers)) {
            const cleanHeaders: Record<string, string> = {};
            for (const [key, value] of Object.entries(body.headers as Record<string, unknown>)) {
                if (typeof value === "string" && value.trim()) {
                    cleanHeaders[key] = value.trim();
                }
            }
            if (Object.keys(cleanHeaders).length > 0) {
                payload.headers = cleanHeaders;
            }
        }

        const upstream = await fetchMediaServer<{ ok?: boolean; job?: unknown }>(
            config,
            "/jobs",
            {
                method: "POST",
                body: payload,
                timeoutMs: ACTION_TIMEOUT_MS,
            }
        );

        if (!upstream.ok) {
            return NextResponse.json(
                { error: upstream.error || "İndirme işi oluşturulamadı." },
                { status: upstream.status }
            );
        }

        return NextResponse.json({
            ok: true,
            job: upstream.data?.job ?? upstream.data,
        });
    }

    if (action === "init_upload") {
        const filename =
            typeof body.filename === "string" ? body.filename.trim() : "";
        const title = typeof body.title === "string" ? body.title.trim() : "";
        const totalBytes = Number(body.totalBytes);
        const mediaType =
            body.mediaType === "series"
                ? "series"
                : body.mediaType === "movie"
                ? "movie"
                : null;

        if (!filename) {
            return NextResponse.json(
                { error: "Dosya adı zorunludur." },
                { status: 400 }
            );
        }

        if (!Number.isInteger(totalBytes) || totalBytes <= 0) {
            return NextResponse.json(
                { error: "Geçerli bir dosya boyutu (totalBytes) zorunludur." },
                { status: 400 }
            );
        }

        if (!title) {
            return NextResponse.json(
                { error: "Başlık alanı zorunludur." },
                { status: 400 }
            );
        }

        if (!mediaType) {
            return NextResponse.json(
                { error: "Medya türü 'movie' veya 'series' olmalıdır." },
                { status: 400 }
            );
        }

        const payload: Record<string, unknown> = {
            filename,
            totalBytes,
            title,
            mediaType,
        };

        if (body.year !== undefined && body.year !== null && body.year !== "") {
            const parsedYear = Number(body.year);
            if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
                return NextResponse.json(
                    { error: "Yıl 1900 ile 2100 arasında bir tam sayı olmalıdır." },
                    { status: 400 }
                );
            }
            payload.year = parsedYear;
        }

        if (body.season !== undefined && body.season !== null && body.season !== "") {
            const parsedSeason = Number(body.season);
            if (!Number.isInteger(parsedSeason) || parsedSeason < 1 || parsedSeason > 999) {
                return NextResponse.json(
                    { error: "Sezon numarası geçerli bir pozitif tam sayı olmalıdır." },
                    { status: 400 }
                );
            }
            payload.season = parsedSeason;
        }

        if (body.episode !== undefined && body.episode !== null && body.episode !== "") {
            const parsedEpisode = Number(body.episode);
            if (!Number.isInteger(parsedEpisode) || parsedEpisode < 1 || parsedEpisode > 9999) {
                return NextResponse.json(
                    { error: "Bölüm numarası geçerli bir pozitif tam sayı olmalıdır." },
                    { status: 400 }
                );
            }
            payload.episode = parsedEpisode;
        }

        const upstream = await fetchMediaServer<{
            ok?: boolean;
            uploadId?: string;
            uploadToken?: string;
            chunkSize?: number;
            expiresAt?: string | number;
            targetRelativePath?: string;
        }>(config, "/uploads/init", {
            method: "POST",
            body: payload,
            timeoutMs: ACTION_TIMEOUT_MS,
        });

        if (!upstream.ok) {
            return NextResponse.json(
                { error: upstream.error || "Yükleme oturumu başlatılamadı." },
                { status: upstream.status }
            );
        }

        return NextResponse.json({
            ok: true,
            uploadBaseUrl: config.apiUrl,
            uploadId: upstream.data?.uploadId,
            uploadToken: upstream.data?.uploadToken,
            chunkSize: upstream.data?.chunkSize,
            expiresAt: upstream.data?.expiresAt,
            targetRelativePath: upstream.data?.targetRelativePath,
        });
    }

    return NextResponse.json(
        { error: "Geçersiz işlem türü." },
        { status: 400 }
    );
}

// -----------------------------------------------------------------------------
// DELETE: Remove a library file from the media server to free quota space
// -----------------------------------------------------------------------------
export async function DELETE(request: Request) {
    if (!(await validateSession(request))) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const config = getMediaServerConfig();
    if (!config) {
        return unconfiguredResponse();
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

    const relativePath =
        typeof body.relativePath === "string" ? body.relativePath.trim() : "";

    if (
        !relativePath ||
        relativePath.includes("\0") ||
        relativePath.startsWith("/") ||
        relativePath.startsWith("\\") ||
        relativePath.split(/[\\/]/).includes("..")
    ) {
        return NextResponse.json(
            { error: "Geçerli bir dosya yolu zorunludur." },
            { status: 400 }
        );
    }

    const upstream = await fetchMediaServer<{
        ok?: boolean;
        deleted?: unknown;
        quota?: unknown;
    }>(config, "/library/file", {
        method: "DELETE",
        body: { relativePath },
        timeoutMs: ACTION_TIMEOUT_MS,
    });

    if (!upstream.ok) {
        return NextResponse.json(
            { error: upstream.error || "Dosya silinemedi." },
            { status: upstream.status }
        );
    }

    return NextResponse.json({
        ok: true,
        deleted: upstream.data?.deleted ?? relativePath,
        quota: upstream.data?.quota ?? null,
    });
}
