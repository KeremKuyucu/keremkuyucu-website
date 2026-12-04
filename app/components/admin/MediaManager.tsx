"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { getAuthHeaders } from "@/lib/auth-headers";
import {
    FaFilm,
    FaTv,
    FaHdd,
    FaCloudDownloadAlt,
    FaCloudUploadAlt,
    FaFileVideo,
    FaSync,
    FaPlus,
    FaTrash,
    FaRedo,
    FaStop,
    FaSearch,
    FaCheckCircle,
    FaTimesCircle,
    FaExclamationTriangle,
    FaClock,
    FaFolderOpen,
    FaChevronUp,
    FaServer,
    FaPlayCircle,
    FaTimes,
    FaLink,
} from "react-icons/fa";

export type MediaType = "movie" | "series";

export type JobStatus =
    | "queued"
    | "downloading"
    | "processing"
    | "completed"
    | "error"
    | "failed"
    | "cancelled";

export interface MediaQuota {
    quotaBytes: number;
    usedMediaBytes: number;
    remainingQuotaBytes: number;
    quotaPercent: number;
}

export interface MediaStatus extends MediaQuota {
    ok?: boolean;
    activeDownloads: number;
    queuedDownloads: number;
    diskTotalBytes: number;
    diskFreeBytes: number;
    jellyfinConfigured: boolean;
}

export interface MediaJob {
    id: string;
    url: string;
    title: string;
    mediaType: MediaType;
    year?: number | null;
    season?: number | null;
    episode?: number | null;
    status: JobStatus | string;
    progress?: number | null;
    speedBps?: number | null;
    etaSeconds?: number | null;
    downloadedBytes?: number | null;
    totalBytes?: number | null;
    outputPath?: string | null;
    relativePath?: string | null;
    fileSizeBytes?: number | null;
    error?: string | null;
    createdAt?: string | number | null;
    updatedAt?: string | number | null;
    completedAt?: string | number | null;
}

export interface LibraryItem {
    relativePath: string;
    name: string;
    mediaType: MediaType | string;
    seriesName?: string | null;
    sizeBytes: number;
    modifiedAt?: string | number | null;
}

interface MediaManagerProps {
    authToken: string;
}

const ACTIVE_JOB_STATUSES = new Set(["queued", "downloading", "processing"]);
const POLL_INTERVAL_MS = 3000;
const ALLOWED_UPLOAD_EXTENSIONS = new Set([".mp4", ".mkv", ".webm", ".mov", ".m4v", ".avi"]);
const DEFAULT_UPLOAD_CHUNK_BYTES = 40 * 1024 * 1024;
const MAX_CHUNK_RETRIES = 2;

interface ParsedUploadMeta {
    cleanTitle: string;
    mediaType: MediaType;
    season: number | null;
    episode: number | null;
    year: number | null;
}

function getFileExtension(filename: string): string {
    const idx = filename.lastIndexOf(".");
    if (idx <= 0) return ".mp4";
    const ext = filename.slice(idx).toLowerCase();
    return ALLOWED_UPLOAD_EXTENSIONS.has(ext) ? ext : ".mp4";
}

function sanitizePreviewSegment(value: string): string {
    return value
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function parseMediaMetadataFromFilename(filename: string): ParsedUploadMeta {
    const withoutExt = filename.replace(/\.(mp4|mkv|webm|mov|m4v|avi)$/i, "");
    let working = withoutExt.replace(/[._]+/g, " ").replace(/\s+/g, " ").trim();

    let mediaType: MediaType = "movie";
    let season: number | null = null;
    let episode: number | null = null;
    let year: number | null = null;

    const seriesPatterns: Array<{
        regex: RegExp;
        extract: (m: RegExpMatchArray) => { s: number; e: number };
    }> = [
        {
            regex: /\bS(\d{1,2})\s*[-.]?\s*E(\d{1,3})\b/i,
            extract: (m) => ({ s: Number(m[1]), e: Number(m[2]) }),
        },
        {
            regex: /\b(\d{1,2})x(\d{1,3})\b/i,
            extract: (m) => ({ s: Number(m[1]), e: Number(m[2]) }),
        },
        {
            regex: /(\d{1,2})\.?\s*Sezon\s*[-–—]?\s*(\d{1,3})\.?\s*B[oö]l[uü]m/i,
            extract: (m) => ({ s: Number(m[1]), e: Number(m[2]) }),
        },
        {
            regex: /Sezon\s*(\d{1,2})\s*[-–—]?\s*B[oö]l[uü]m\s*(\d{1,3})/i,
            extract: (m) => ({ s: Number(m[1]), e: Number(m[2]) }),
        },
        {
            regex: /Season\s*(\d{1,2})\s*[-–—]?\s*Episode\s*(\d{1,3})/i,
            extract: (m) => ({ s: Number(m[1]), e: Number(m[2]) }),
        },
        {
            regex: /(\d{1,3})\.?\s*B[oö]l[uü]m/i,
            extract: (m) => ({ s: 1, e: Number(m[1]) }),
        },
        {
            regex: /B[oö]l[uü]m\s*(\d{1,3})/i,
            extract: (m) => ({ s: 1, e: Number(m[1]) }),
        },
    ];

    for (const pattern of seriesPatterns) {
        const match = working.match(pattern.regex);
        if (match && match.index !== undefined) {
            const parsed = pattern.extract(match);
            if (parsed.s >= 1 && parsed.e >= 1) {
                mediaType = "series";
                season = parsed.s;
                episode = parsed.e;
                working = working.slice(0, match.index).trim();
                break;
            }
        }
    }

    // Extract release year (prefer parenthesized/bracketed, else trailing 4-digit year)
    const bracketYearMatch = working.match(/[\[(]((?:19|20)\d{2})[\])]/);
    if (bracketYearMatch && bracketYearMatch.index !== undefined) {
        year = Number(bracketYearMatch[1]);
        working = `${working.slice(0, bracketYearMatch.index)} ${working.slice(
            bracketYearMatch.index + bracketYearMatch[0].length
        )}`.trim();
    } else if (mediaType === "movie") {
        const bareYearMatches = [...working.matchAll(/\b((?:19|20)\d{2})\b/g)];
        if (bareYearMatches.length > 0) {
            const lastMatch = bareYearMatches[bareYearMatches.length - 1];
            const idx = lastMatch.index ?? 0;
            const before = working.slice(0, idx).trim();
            if (before.length > 0) {
                year = Number(lastMatch[1]);
                working = before;
            }
        }
    }

    // Strip common release/encoding noise tags
    const noiseRegex =
        /\b(2160p|1080p|720p|480p|4k|uhd|hdr10?|web[-\s]?dl|webrip|bluray|bdrip|dvdrip|hdrip|remux|x264|x265|h\.?264|h\.?265|hevc|av1|aac|ac3|dts|ddp5\.?1|10bit|dual|tr|dublaj|altyaz[ıi]l[ıi]|turkce)\b/gi;
    const cleaned = working
        .replace(noiseRegex, " ")
        .replace(/[\[\](){}]+/g, " ")
        .replace(/[-–—\s]+$/g, "")
        .replace(/^[-–—\s]+/g, "")
        .replace(/\s+/g, " ")
        .trim();

    return {
        cleanTitle: cleaned || withoutExt.trim(),
        mediaType,
        season,
        episode,
        year,
    };
}

function buildPreviewJellyfinPath(params: {
    filename: string;
    title: string;
    mediaType: MediaType;
    year: string;
    season: string;
    episode: string;
}): string {
    const ext = getFileExtension(params.filename);
    const safeTitle = sanitizePreviewSegment(params.title) || "Başlıksız";
    if (params.mediaType === "series") {
        const sNum = Math.max(1, Number.parseInt(params.season || "1", 10) || 1);
        const eNum = Math.max(1, Number.parseInt(params.episode || "1", 10) || 1);
        const ss = String(sNum).padStart(2, "0");
        const ee = String(eNum).padStart(2, "0");
        return `Diziler/${safeTitle}/Season ${ss}/${safeTitle} S${ss}E${ee}${ext}`;
    }
    const yNum = Number.parseInt(params.year || "", 10);
    const folderAndBase =
        Number.isInteger(yNum) && yNum >= 1900 && yNum <= 2100
            ? `${safeTitle} (${yNum})`
            : safeTitle;
    return `Filmler/${folderAndBase}/${folderAndBase}${ext}`;
}

interface ChunkUploadError {
    status?: number;
    aborted?: boolean;
    retryable: boolean;
    message: string;
}

interface ActiveUploadSession {
    uploadBaseUrl: string;
    uploadId: string;
    uploadToken: string;
}

function formatBytes(bytes?: number | null): string {
    if (bytes === undefined || bytes === null || !Number.isFinite(bytes) || bytes < 0) {
        return "0 B";
    }
    if (bytes === 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    let value = bytes;
    let unitIndex = 0;
    while (value >= 1024 && unitIndex < units.length - 1) {
        value /= 1024;
        unitIndex += 1;
    }
    const decimals = unitIndex >= 3 ? 2 : unitIndex === 2 ? 1 : 0;
    return `${value.toFixed(decimals)} ${units[unitIndex]}`;
}

function formatSpeed(bps?: number | null): string {
    if (!bps || !Number.isFinite(bps) || bps <= 0) return "—";
    return `${formatBytes(bps)}/s`;
}

function formatEta(seconds?: number | null): string {
    if (seconds === undefined || seconds === null || !Number.isFinite(seconds) || seconds < 0) {
        return "—";
    }
    const total = Math.round(seconds);
    if (total < 60) return `${total}sn`;
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    if (mins < 60) return secs > 0 ? `${mins}dk ${secs}sn` : `${mins}dk`;
    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins > 0 ? `${hours}sa ${remMins}dk` : `${hours}sa`;
}

function formatDate(input?: string | number | null): string {
    if (input === undefined || input === null || input === "") return "—";
    try {
        let d: Date;
        if (typeof input === "number") {
            d = new Date(input < 1e12 ? input * 1000 : input);
        } else {
            d = new Date(input);
        }
        if (isNaN(d.getTime())) return String(input);
        return d.toLocaleString("tr-TR", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return String(input);
    }
}

function formatEpisodeTag(job: MediaJob): string | null {
    if (job.mediaType === "series") {
        const s = job.season ? `S${String(job.season).padStart(2, "0")}` : "";
        const e = job.episode ? `E${String(job.episode).padStart(2, "0")}` : "";
        const combined = `${s}${e}`;
        return combined || null;
    }
    if (job.year) {
        return String(job.year);
    }
    return null;
}

function isQuotaErrorText(text?: string | null): boolean {
    if (!text) return false;
    return /kota|quota|507|100\s*gb|yetersiz\s*alan|disk\s*dolu/i.test(text);
}

function isErrorJobStatus(status?: string | null): boolean {
    return status === "error" || status === "failed";
}

function getStatusBadgeMeta(status: string): {
    label: string;
    className: string;
    pulse?: boolean;
} {
    switch (status) {
        case "queued":
            return {
                label: "Sırada",
                className:
                    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
            };
        case "downloading":
            return {
                label: "İndiriliyor",
                className:
                    "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20",
                pulse: true,
            };
        case "processing":
            return {
                label: "İşleniyor",
                className:
                    "bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20",
                pulse: true,
            };
        case "completed":
            return {
                label: "Tamamlandı",
                className:
                    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
            };
        case "error":
        case "failed":
            return {
                label: "Hata",
                className:
                    "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20",
            };
        case "cancelled":
            return {
                label: "İptal Edildi",
                className:
                    "bg-gray-200/80 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 border border-gray-300/60 dark:border-zinc-700",
            };
        default:
            return {
                label: status,
                className:
                    "bg-gray-200/80 dark:bg-zinc-800 text-gray-600 dark:text-gray-400 border border-gray-300/60 dark:border-zinc-700",
            };
    }
}

export default function MediaManager({ authToken }: MediaManagerProps) {
    const [configured, setConfigured] = useState<boolean>(true);
    const [status, setStatus] = useState<MediaStatus | null>(null);
    const [jobs, setJobs] = useState<MediaJob[]>([]);
    const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
    const [isRefreshingJellyfin, setIsRefreshingJellyfin] = useState<boolean>(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    const [notification, setNotification] = useState<{
        type: "success" | "error";
        message: string;
    } | null>(null);
    const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pollInFlightRef = useRef<boolean>(false);

    // Collapsible new download form state
    const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
    const [formUrl, setFormUrl] = useState<string>("");
    const [formMediaType, setFormMediaType] = useState<MediaType>("series");
    const [formTitle, setFormTitle] = useState<string>("");
    const [formYear, setFormYear] = useState<string>("");
    const [formSeason, setFormSeason] = useState<string>("1");
    const [formEpisode, setFormEpisode] = useState<string>("1");
    const [formReferer, setFormReferer] = useState<string>("");
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmittingJob, setIsSubmittingJob] = useState<boolean>(false);

    // Collapsible direct chunked PC upload state
    const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
    const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploadMediaType, setUploadMediaType] = useState<MediaType>("series");
    const [uploadTitle, setUploadTitle] = useState<string>("");
    const [uploadYear, setUploadYear] = useState<string>("");
    const [uploadSeason, setUploadSeason] = useState<string>("1");
    const [uploadEpisode, setUploadEpisode] = useState<string>("1");
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState<boolean>(false);
    const [uploadStage, setUploadStage] = useState<string>("");
    const [uploadProgress, setUploadProgress] = useState<number>(0);
    const [uploadedBytes, setUploadedBytes] = useState<number>(0);
    const [uploadSpeedBps, setUploadSpeedBps] = useState<number>(0);
    const [uploadEtaSeconds, setUploadEtaSeconds] = useState<number | null>(null);
    const [uploadChunkInfo, setUploadChunkInfo] = useState<{ current: number; total: number } | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const uploadXhrRef = useRef<XMLHttpRequest | null>(null);
    const uploadCancelledRef = useRef<boolean>(false);
    const activeUploadSessionRef = useRef<ActiveUploadSession | null>(null);

    // Per-job action loading state
    const [busyJobIds, setBusyJobIds] = useState<Record<string, boolean>>({});

    // Library filtering & 2-step delete confirmation state
    const [libraryFilter, setLibraryFilter] = useState<"all" | "series" | "movie">("all");
    const [librarySearch, setLibrarySearch] = useState<string>("");
    const [confirmDeletePath, setConfirmDeletePath] = useState<string | null>(null);
    const [deletingPath, setDeletingPath] = useState<string | null>(null);

    const showNotice = useCallback((type: "success" | "error", message: string) => {
        setNotification({ type, message });
        if (noticeTimerRef.current) {
            clearTimeout(noticeTimerRef.current);
        }
        noticeTimerRef.current = setTimeout(() => {
            setNotification(null);
        }, 5000);
    }, []);

    useEffect(() => {
        return () => {
            if (noticeTimerRef.current) {
                clearTimeout(noticeTimerRef.current);
            }
            if (uploadXhrRef.current) {
                uploadCancelledRef.current = true;
                uploadXhrRef.current.abort();
                uploadXhrRef.current = null;
            }
            if (activeUploadSessionRef.current) {
                const { uploadBaseUrl, uploadId, uploadToken } = activeUploadSessionRef.current;
                activeUploadSessionRef.current = null;
                fetch(`${uploadBaseUrl}/uploads/${encodeURIComponent(uploadId)}`, {
                    method: "DELETE",
                    headers: { "X-Upload-Token": uploadToken },
                    keepalive: true,
                }).catch(() => null);
            }
        };
    }, []);

    const fetchMediaState = useCallback(
        async (isSilent = false) => {
            if (isSilent && pollInFlightRef.current) return;
            pollInFlightRef.current = true;
            if (!isSilent) {
                setIsLoading(true);
            }
            setIsRefreshing(true);

            try {
                const res = await fetch("/api/admin/media", {
                    headers: getAuthHeaders(authToken),
                    cache: "no-store",
                });
                const data = await res.json().catch(() => null);

                if (res.status === 503 && data?.configured === false) {
                    setConfigured(false);
                    setFetchError(data.error || "Medya sunucusu yapılandırılmamış.");
                    return;
                }

                if (!res.ok) {
                    setConfigured(true);
                    setFetchError(
                        data?.error || `Medya sunucusu verileri alınamadı (HTTP ${res.status}).`
                    );
                    return;
                }

                setConfigured(true);
                setFetchError(null);

                const nextStatus = (data?.status ?? null) as MediaStatus | null;
                const rawJobs = Array.isArray(data?.jobs)
                    ? data.jobs
                    : Array.isArray(data?.jobs?.jobs)
                    ? data.jobs.jobs
                    : [];
                const rawLibraryItems = Array.isArray(data?.library?.items)
                    ? data.library.items
                    : Array.isArray(data?.library)
                    ? data.library
                    : [];

                setStatus(nextStatus);
                setJobs(rawJobs as MediaJob[]);
                setLibraryItems(rawLibraryItems as LibraryItem[]);
            } catch {
                setFetchError("Sunucu ile bağlantı kurulamadı.");
            } finally {
                pollInFlightRef.current = false;
                setIsLoading(false);
                setIsRefreshing(false);
            }
        },
        [authToken]
    );

    useEffect(() => {
        fetchMediaState(false);
    }, [fetchMediaState]);

    const hasActiveJobs = useMemo(
        () => jobs.some((job) => ACTIVE_JOB_STATUSES.has(String(job.status))),
        [jobs]
    );

    // Auto-poll every 3 seconds while any job is queued/downloading/processing
    useEffect(() => {
        if (!configured || !hasActiveJobs) return;
        const intervalId = setInterval(() => {
            fetchMediaState(true);
        }, POLL_INTERVAL_MS);
        return () => clearInterval(intervalId);
    }, [configured, hasActiveJobs, fetchMediaState]);

    const handleRefreshJellyfin = async () => {
        setIsRefreshingJellyfin(true);
        try {
            const res = await fetch("/api/admin/media", {
                method: "POST",
                headers: getAuthHeaders(authToken, { "Content-Type": "application/json" }),
                body: JSON.stringify({ action: "refresh_jellyfin" }),
            });
            const data = await res.json().catch(() => null);
            if (res.ok && data?.ok) {
                showNotice(
                    "success",
                    data.message || "Jellyfin kütüphane taraması başlatıldı."
                );
            } else {
                showNotice(
                    "error",
                    data?.error || "Jellyfin kütüphanesi yenilenemedi."
                );
            }
        } catch {
            showNotice("error", "Jellyfin yenileme isteği gönderilemedi.");
        } finally {
            setIsRefreshingJellyfin(false);
        }
    };

    const handleCreateJob = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);

        const cleanUrl = formUrl.trim();
        const cleanTitle = formTitle.trim();
        const cleanReferer = formReferer.trim();

        if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
            setFormError("Geçerli bir http:// veya https:// video bağlantısı girin.");
            return;
        }
        if (!cleanTitle) {
            setFormError("Film veya dizi başlığı zorunludur.");
            return;
        }

        const payload: Record<string, unknown> = {
            action: "create_job",
            url: cleanUrl,
            title: cleanTitle,
            mediaType: formMediaType,
        };

        if (formMediaType === "movie" && formYear.trim()) {
            const parsedYear = Number(formYear.trim());
            if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
                setFormError("Yıl 1900-2100 arasında geçerli bir sayı olmalıdır.");
                return;
            }
            payload.year = parsedYear;
        }

        if (formMediaType === "series") {
            if (formSeason.trim()) {
                const parsedSeason = Number(formSeason.trim());
                if (!Number.isInteger(parsedSeason) || parsedSeason < 1) {
                    setFormError("Sezon numarası 1 veya daha büyük bir tam sayı olmalıdır.");
                    return;
                }
                payload.season = parsedSeason;
            }
            if (formEpisode.trim()) {
                const parsedEpisode = Number(formEpisode.trim());
                if (!Number.isInteger(parsedEpisode) || parsedEpisode < 1) {
                    setFormError("Bölüm numarası 1 veya daha büyük bir tam sayı olmalıdır.");
                    return;
                }
                payload.episode = parsedEpisode;
            }
        }

        if (cleanReferer) {
            payload.headers = { referer: cleanReferer };
        }

        setIsSubmittingJob(true);
        try {
            const res = await fetch("/api/admin/media", {
                method: "POST",
                headers: getAuthHeaders(authToken, { "Content-Type": "application/json" }),
                body: JSON.stringify(payload),
            });
            const data = await res.json().catch(() => null);

            if (!res.ok) {
                const message =
                    res.status === 507
                        ? data?.error ||
                          "100 GB medya kotası dolu! Yeni indirme için kütüphaneden dosya silin."
                        : data?.error || `İndirme başlatılamadı (HTTP ${res.status}).`;
                setFormError(message);
                showNotice("error", message);
                return;
            }

            showNotice("success", `"${cleanTitle}" indirme kuyruğuna eklendi.`);
            setFormUrl("");
            setFormTitle("");
            setFormYear("");
            setFormReferer("");
            if (formMediaType === "series" && formEpisode.trim()) {
                const nextEp = Number(formEpisode.trim());
                if (Number.isInteger(nextEp) && nextEp >= 1) {
                    setFormEpisode(String(nextEp + 1));
                }
            }
            setIsFormOpen(false);
            fetchMediaState(true);
        } catch {
            const msg = "İndirme isteği gönderilirken ağ hatası oluştu.";
            setFormError(msg);
            showNotice("error", msg);
        } finally {
            setIsSubmittingJob(false);
        }
    };

    const handleJobAction = async (jobId: string, action: "cancel" | "retry" | "delete") => {
        setBusyJobIds((prev) => ({ ...prev, [jobId]: true }));
        try {
            const res = await fetch(`/api/admin/media/jobs/${encodeURIComponent(jobId)}`, {
                method: action === "delete" ? "DELETE" : "POST",
                headers: getAuthHeaders(
                    authToken,
                    action === "delete" ? {} : { "Content-Type": "application/json" }
                ),
                body: action === "delete" ? undefined : JSON.stringify({ action }),
            });
            const data = await res.json().catch(() => null);

            if (!res.ok) {
                showNotice(
                    "error",
                    data?.error ||
                        (action === "cancel"
                            ? "İndirme iptal edilemedi."
                            : action === "retry"
                            ? "Tekrar deneme başlatılamadı."
                            : "Kayıt silinemedi.")
                );
                return;
            }

            if (action === "cancel") {
                showNotice("success", "İndirme iptal edildi.");
            } else if (action === "retry") {
                showNotice("success", "İndirme yeniden kuyruğa alındı.");
            } else {
                showNotice("success", "İş kaydı silindi.");
            }
            fetchMediaState(true);
        } catch {
            showNotice("error", "İşlem sırasında bağlantı hatası oluştu.");
        } finally {
            setBusyJobIds((prev) => ({ ...prev, [jobId]: false }));
        }
    };

    const handleDeleteLibraryItem = async (item: LibraryItem) => {
        setDeletingPath(item.relativePath);
        try {
            const res = await fetch("/api/admin/media", {
                method: "DELETE",
                headers: getAuthHeaders(authToken, { "Content-Type": "application/json" }),
                body: JSON.stringify({ relativePath: item.relativePath }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                showNotice("error", data?.error || "Dosya silinemedi.");
                return;
            }

            setLibraryItems((prev) =>
                prev.filter((existing) => existing.relativePath !== item.relativePath)
            );
            if (data?.quota && typeof data.quota === "object") {
                const updatedQuota = data.quota as Partial<MediaQuota>;
                setStatus((prev) =>
                    prev
                        ? {
                              ...prev,
                              quotaBytes: updatedQuota.quotaBytes ?? prev.quotaBytes,
                              usedMediaBytes:
                                  updatedQuota.usedMediaBytes ?? prev.usedMediaBytes,
                              remainingQuotaBytes:
                                  updatedQuota.remainingQuotaBytes ??
                                  prev.remainingQuotaBytes,
                              quotaPercent:
                                  updatedQuota.quotaPercent ?? prev.quotaPercent,
                          }
                        : prev
                );
            }
            setConfirmDeletePath(null);
            showNotice(
                "success",
                `"${item.name}" silindi (${formatBytes(item.sizeBytes)} alan açıldı).`
            );
            fetchMediaState(true);
        } catch {
            showNotice("error", "Dosya silinirken bağlantı hatası oluştu.");
        } finally {
            setDeletingPath(null);
        }
    };

    const handleSelectUploadFile = useCallback((file: File | null) => {
        setUploadError(null);
        if (!file) {
            setUploadFile(null);
            return;
        }
        const dotIdx = file.name.lastIndexOf(".");
        const ext = dotIdx > 0 ? file.name.slice(dotIdx).toLowerCase() : "";
        if (ext && !ALLOWED_UPLOAD_EXTENSIONS.has(ext) && !file.type.startsWith("video/")) {
            setUploadError(
                "Desteklenen video formatları: .mp4, .mkv, .webm, .mov, .m4v, .avi"
            );
            return;
        }
        if (file.size <= 0) {
            setUploadError("Seçilen dosya boş görünüyor.");
            return;
        }

        setUploadFile(file);
        const parsed = parseMediaMetadataFromFilename(file.name);
        setUploadTitle(parsed.cleanTitle);
        setUploadMediaType(parsed.mediaType);
        setUploadYear(parsed.year ? String(parsed.year) : "");
        setUploadSeason(parsed.season ? String(parsed.season) : "1");
        setUploadEpisode(parsed.episode ? String(parsed.episode) : "1");
    }, []);

    const uploadSingleChunk = useCallback(
        (
            session: ActiveUploadSession,
            chunk: Blob,
            offset: number,
            totalBytes: number,
            startedAtMs: number
        ): Promise<{ receivedBytes: number }> => {
            return new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                uploadXhrRef.current = xhr;

                const url = `${session.uploadBaseUrl}/uploads/${encodeURIComponent(
                    session.uploadId
                )}/chunk?offset=${offset}`;

                xhr.open("PUT", url, true);
                xhr.setRequestHeader("X-Upload-Token", session.uploadToken);
                xhr.setRequestHeader("Content-Type", "application/octet-stream");

                xhr.upload.onprogress = (event) => {
                    const loadedInChunk = event.lengthComputable
                        ? Math.min(chunk.size, event.loaded)
                        : Math.min(chunk.size, event.loaded);
                    const currentTotalUploaded = Math.min(totalBytes, offset + loadedInChunk);
                    const elapsedSec = Math.max(0.25, (Date.now() - startedAtMs) / 1000);
                    const speed = currentTotalUploaded / elapsedSec;
                    const remaining = Math.max(0, totalBytes - currentTotalUploaded);
                    const pct = totalBytes > 0 ? (currentTotalUploaded / totalBytes) * 100 : 0;

                    setUploadedBytes(currentTotalUploaded);
                    setUploadProgress(Math.min(99.9, pct));
                    setUploadSpeedBps(speed);
                    setUploadEtaSeconds(speed > 0 ? remaining / speed : null);
                };

                xhr.onload = () => {
                    uploadXhrRef.current = null;
                    let data: Record<string, unknown> | null = null;
                    try {
                        data = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : null;
                    } catch {
                        data = null;
                    }

                    if (xhr.status >= 200 && xhr.status < 300) {
                        const received =
                            typeof data?.receivedBytes === "number"
                                ? data.receivedBytes
                                : offset + chunk.size;
                        resolve({ receivedBytes: received });
                        return;
                    }

                    const rawMsg =
                        (typeof data?.error === "string" && data.error) ||
                        (typeof data?.detail === "string" && data.detail) ||
                        (typeof data?.message === "string" && data.message) ||
                        "";

                    if (xhr.status === 507) {
                        const err: ChunkUploadError = {
                            status: 507,
                            retryable: false,
                            message:
                                rawMsg ||
                                "100 GB medya kotası aşıldı! Yeni yükleme için kütüphaneden dosya silin.",
                        };
                        reject(err);
                        return;
                    }

                    const err: ChunkUploadError = {
                        status: xhr.status,
                        retryable: xhr.status >= 500,
                        message: rawMsg || `Parça yükleme hatası (HTTP ${xhr.status}).`,
                    };
                    reject(err);
                };

                xhr.onerror = () => {
                    uploadXhrRef.current = null;
                    const err: ChunkUploadError = {
                        status: 0,
                        retryable: true,
                        message: "Medya sunucusuna bağlantı kesildi (CORS veya ağ hatası).",
                    };
                    reject(err);
                };

                xhr.ontimeout = () => {
                    uploadXhrRef.current = null;
                    const err: ChunkUploadError = {
                        status: 0,
                        retryable: true,
                        message: "Parça yükleme zaman aşımına uğradı.",
                    };
                    reject(err);
                };

                xhr.onabort = () => {
                    uploadXhrRef.current = null;
                    const err: ChunkUploadError = {
                        aborted: true,
                        retryable: false,
                        message: "Yükleme iptal edildi.",
                    };
                    reject(err);
                };

                xhr.send(chunk);
            });
        },
        []
    );

    const cancelRemoteUploadSession = useCallback(async (session: ActiveUploadSession | null) => {
        if (!session) return;
        try {
            await fetch(
                `${session.uploadBaseUrl}/uploads/${encodeURIComponent(session.uploadId)}`,
                {
                    method: "DELETE",
                    headers: { "X-Upload-Token": session.uploadToken },
                }
            );
        } catch {
            // Best-effort cleanup
        }
    }, []);

    const handleCancelUpload = useCallback(async () => {
        uploadCancelledRef.current = true;
        if (uploadXhrRef.current) {
            uploadXhrRef.current.abort();
            uploadXhrRef.current = null;
        }
        const session = activeUploadSessionRef.current;
        activeUploadSessionRef.current = null;
        await cancelRemoteUploadSession(session);
        setIsUploading(false);
        setUploadStage("");
        setUploadSpeedBps(0);
        setUploadEtaSeconds(null);
        setUploadChunkInfo(null);
        showNotice("error", "Yükleme iptal edildi ve geçici dosyalar temizlendi.");
    }, [cancelRemoteUploadSession, showNotice]);

    const handleStartUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        setUploadError(null);

        if (!uploadFile) {
            setUploadError("Lütfen yüklenecek bir video dosyası seçin.");
            return;
        }

        const cleanTitle = uploadTitle.trim();
        if (!cleanTitle) {
            setUploadError("Film veya dizi başlığı zorunludur.");
            return;
        }

        const initPayload: Record<string, unknown> = {
            action: "init_upload",
            filename: uploadFile.name,
            totalBytes: uploadFile.size,
            title: cleanTitle,
            mediaType: uploadMediaType,
        };

        if (uploadMediaType === "movie" && uploadYear.trim()) {
            const parsedYear = Number(uploadYear.trim());
            if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
                setUploadError("Yıl 1900-2100 arasında geçerli bir sayı olmalıdır.");
                return;
            }
            initPayload.year = parsedYear;
        }

        if (uploadMediaType === "series") {
            if (uploadSeason.trim()) {
                const parsedSeason = Number(uploadSeason.trim());
                if (!Number.isInteger(parsedSeason) || parsedSeason < 1) {
                    setUploadError("Sezon numarası 1 veya daha büyük bir tam sayı olmalıdır.");
                    return;
                }
                initPayload.season = parsedSeason;
            }
            if (uploadEpisode.trim()) {
                const parsedEpisode = Number(uploadEpisode.trim());
                if (!Number.isInteger(parsedEpisode) || parsedEpisode < 1) {
                    setUploadError("Bölüm numarası 1 veya daha büyük bir tam sayı olmalıdır.");
                    return;
                }
                initPayload.episode = parsedEpisode;
            }
        }

        uploadCancelledRef.current = false;
        setIsUploading(true);
        setUploadProgress(0);
        setUploadedBytes(0);
        setUploadSpeedBps(0);
        setUploadEtaSeconds(null);
        setUploadChunkInfo(null);
        setUploadStage("Yükleme oturumu başlatılıyor...");

        let session: ActiveUploadSession | null = null;
        try {
            // 1. Initialize short-lived upload session via Next.js admin proxy (never exposes MEDIA_API_KEY)
            const initRes = await fetch("/api/admin/media", {
                method: "POST",
                headers: getAuthHeaders(authToken, { "Content-Type": "application/json" }),
                body: JSON.stringify(initPayload),
            });
            const initData = await initRes.json().catch(() => null);

            if (!initRes.ok || !initData?.uploadId || !initData?.uploadToken || !initData?.uploadBaseUrl) {
                const message =
                    initRes.status === 507
                        ? initData?.error ||
                          "Bu dosya 100 GB medya kotasını aşıyor! Kütüphaneden yer açın."
                        : initData?.error || `Yükleme başlatılamadı (HTTP ${initRes.status}).`;
                setUploadError(message);
                showNotice("error", message);
                return;
            }

            session = {
                uploadBaseUrl: String(initData.uploadBaseUrl).replace(/\/+$/, ""),
                uploadId: String(initData.uploadId),
                uploadToken: String(initData.uploadToken),
            };
            activeUploadSessionRef.current = session;

            const chunkSize =
                typeof initData.chunkSize === "number" && initData.chunkSize > 0
                    ? initData.chunkSize
                    : DEFAULT_UPLOAD_CHUNK_BYTES;
            const totalBytes = uploadFile.size;
            const totalChunks = Math.max(1, Math.ceil(totalBytes / chunkSize));
            const startedAtMs = Date.now();

            // 2. Upload chunks sequentially directly to media-worker using scoped X-Upload-Token
            let offset = 0;
            let chunkIndex = 0;
            while (offset < totalBytes) {
                if (uploadCancelledRef.current) {
                    return;
                }

                chunkIndex += 1;
                const end = Math.min(totalBytes, offset + chunkSize);
                const chunk = uploadFile.slice(offset, end);
                setUploadChunkInfo({ current: chunkIndex, total: totalChunks });
                setUploadStage(`Parça ${chunkIndex} / ${totalChunks} yükleniyor...`);

                let uploadedOffset = offset;
                let attempt = 0;
                while (true) {
                    if (uploadCancelledRef.current) {
                        return;
                    }
                    try {
                        const result = await uploadSingleChunk(
                            session,
                            chunk,
                            offset,
                            totalBytes,
                            startedAtMs
                        );
                        uploadedOffset = result.receivedBytes;
                        break;
                    } catch (err) {
                        const chunkErr = err as ChunkUploadError;
                        if (chunkErr?.aborted || uploadCancelledRef.current) {
                            return;
                        }
                        if (chunkErr?.retryable && attempt < MAX_CHUNK_RETRIES) {
                            attempt += 1;
                            setUploadStage(
                                `Ağ kesintisi — Parça ${chunkIndex}/${totalChunks} yeniden deneniyor (${attempt}/${MAX_CHUNK_RETRIES})...`
                            );
                            await new Promise((resolve) =>
                                setTimeout(resolve, 1000 * attempt)
                            );
                            continue;
                        }
                        throw new Error(chunkErr?.message || "Parça yüklenirken hata oluştu.");
                    }
                }

                offset = Math.max(end, uploadedOffset);
                setUploadedBytes(Math.min(totalBytes, offset));
                setUploadProgress(Math.min(99.9, (offset / totalBytes) * 100));
            }

            if (uploadCancelledRef.current) {
                return;
            }

            // 3. Finalize upload & trigger Jellyfin library refresh
            setUploadStage("Dosya doğrulanıyor ve Jellyfin yenileniyor...");
            const completeRes = await fetch(
                `${session.uploadBaseUrl}/uploads/${encodeURIComponent(session.uploadId)}/complete`,
                {
                    method: "POST",
                    headers: {
                        "X-Upload-Token": session.uploadToken,
                        Accept: "application/json",
                    },
                }
            );
            const completeData = await completeRes.json().catch(() => null);
            if (!completeRes.ok) {
                const errMsg =
                    completeData?.error ||
                    completeData?.detail ||
                    completeData?.message ||
                    `Yükleme tamamlanamadı (HTTP ${completeRes.status}).`;
                throw new Error(String(errMsg));
            }

            activeUploadSessionRef.current = null;
            setUploadProgress(100);
            setUploadedBytes(totalBytes);
            showNotice("success", "Sunucuya yüklendi ve Jellyfin yenilendi");

            setUploadFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
            if (uploadMediaType === "series" && uploadEpisode.trim()) {
                const nextEp = Number(uploadEpisode.trim());
                if (Number.isInteger(nextEp) && nextEp >= 1) {
                    setUploadEpisode(String(nextEp + 1));
                }
            }
            setIsUploadOpen(false);
            fetchMediaState(true);
        } catch (err) {
            if (!uploadCancelledRef.current) {
                const message =
                    err instanceof Error ? err.message : "Dosya yükleme sırasında hata oluştu.";
                setUploadError(message);
                showNotice("error", message);
                if (activeUploadSessionRef.current) {
                    const failedSession = activeUploadSessionRef.current;
                    activeUploadSessionRef.current = null;
                    await cancelRemoteUploadSession(failedSession);
                }
            }
        } finally {
            uploadXhrRef.current = null;
            setIsUploading(false);
            setUploadStage("");
            setUploadSpeedBps(0);
            setUploadEtaSeconds(null);
            setUploadChunkInfo(null);
        }
    };

    const uploadPreviewPath = useMemo(() => {
        if (!uploadFile) return null;
        return buildPreviewJellyfinPath({
            filename: uploadFile.name,
            title: uploadTitle,
            mediaType: uploadMediaType,
            year: uploadYear,
            season: uploadSeason,
            episode: uploadEpisode,
        });
    }, [uploadFile, uploadTitle, uploadMediaType, uploadYear, uploadSeason, uploadEpisode]);

    const uploadExceedsQuota = useMemo(() => {
        if (!uploadFile || !status) return false;
        return uploadFile.size > status.remainingQuotaBytes;
    }, [uploadFile, status]);

    const quotaPercent = useMemo(() => {
        if (!status) return 0;
        if (typeof status.quotaPercent === "number" && Number.isFinite(status.quotaPercent)) {
            return Math.min(100, Math.max(0, status.quotaPercent));
        }
        if (status.quotaBytes > 0) {
            return Math.min(100, Math.max(0, (status.usedMediaBytes / status.quotaBytes) * 100));
        }
        return 0;
    }, [status]);

    const quotaBarColor =
        quotaPercent >= 95
            ? "bg-red-500"
            : quotaPercent >= 80
            ? "bg-amber-500"
            : "bg-gradient-to-r from-violet-600 to-fuchsia-600";

    const quotaTextColor =
        quotaPercent >= 95
            ? "text-red-600 dark:text-red-400"
            : quotaPercent >= 80
            ? "text-amber-600 dark:text-amber-400"
            : "text-violet-600 dark:text-violet-400";

    const seriesCount = useMemo(
        () => libraryItems.filter((item) => item.mediaType === "series").length,
        [libraryItems]
    );
    const movieCount = useMemo(
        () => libraryItems.filter((item) => item.mediaType === "movie").length,
        [libraryItems]
    );

    const filteredLibrary = useMemo(() => {
        const q = librarySearch.trim().toLowerCase();
        return libraryItems.filter((item) => {
            const matchesType =
                libraryFilter === "all" ||
                (libraryFilter === "series" && item.mediaType === "series") ||
                (libraryFilter === "movie" && item.mediaType === "movie");
            const matchesQuery =
                !q ||
                item.name.toLowerCase().includes(q) ||
                item.relativePath.toLowerCase().includes(q) ||
                (item.seriesName && item.seriesName.toLowerCase().includes(q));
            return matchesType && matchesQuery;
        });
    }, [libraryItems, libraryFilter, librarySearch]);

    // --- Unconfigured Graceful Setup State ---
    if (!configured && !isLoading) {
        return (
            <div className="bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl p-8 rounded-3xl border border-amber-500/30 shadow-sm flex flex-col items-center text-center gap-5 max-w-2xl mx-auto">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center text-2xl">
                    <FaServer />
                </div>
                <div className="space-y-2">
                    <h2 className="text-xl font-extrabold text-gray-900 dark:text-white">
                        Medya Sunucusu Henüz Yapılandırılmamış
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
                        Jellyfin medya indirme ve 100 GB kota yönetimini etkinleştirmek için Vercel
                        (veya yerel <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-zinc-800">.env.local</code>)
                        ortam değişkenlerine aşağıdaki anahtarları ekleyin:
                    </p>
                </div>
                <div className="w-full text-left bg-gray-100/90 dark:bg-zinc-950/90 border border-gray-200 dark:border-zinc-800 rounded-2xl p-4 font-mono text-xs text-gray-700 dark:text-gray-300 space-y-1.5 overflow-x-auto">
                    <div>MEDIA_API_URL=https://media-api.keremkuyucu.com.tr</div>
                    <div>MEDIA_API_KEY=&lt;media-worker-bearer-token&gt;</div>
                </div>
                <button
                    type="button"
                    onClick={() => fetchMediaState(false)}
                    disabled={isRefreshing}
                    className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-violet-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                    <FaSync className={isRefreshing ? "animate-spin" : ""} />
                    <span>Bağlantıyı Tekrar Kontrol Et</span>
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            {/* Floating Toast Notification */}
            {notification && (
                <div
                    className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl backdrop-blur-xl border flex items-center gap-3 transition-all max-w-md ${
                        notification.type === "success"
                            ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                            : "bg-red-500/15 border-red-500/30 text-red-700 dark:text-red-300"
                    }`}
                >
                    {notification.type === "success" ? (
                        <FaCheckCircle className="text-xl shrink-0" />
                    ) : (
                        <FaTimesCircle className="text-xl shrink-0" />
                    )}
                    <span className="text-sm font-semibold">{notification.message}</span>
                </div>
            )}

            {/* Top Error Banner (when configured but unreachable) */}
            {fetchError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 px-4 py-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-sm font-semibold">
                        <FaExclamationTriangle className="shrink-0 text-base" />
                        <span>{fetchError}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => fetchMediaState(false)}
                        className="px-3.5 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-xs font-bold transition-colors self-start sm:self-auto cursor-pointer"
                    >
                        Tekrar Dene
                    </button>
                </div>
            )}

            {/* 100 GB Quota Card & Quick Controls */}
            <div className="bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl p-5 sm:p-6 rounded-3xl border border-gray-200/70 dark:border-zinc-800/80 shadow-sm space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600/15 to-fuchsia-600/15 text-violet-600 dark:text-violet-400 flex items-center justify-center text-xl shrink-0 border border-violet-500/20">
                            <FaHdd />
                        </div>
                        <div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <h2 className="text-lg font-extrabold text-gray-900 dark:text-white tracking-tight">
                                    Medya Sunucusu & 100 GB Kota
                                </h2>
                                {status && (
                                    <span
                                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1.5 ${
                                            status.jellyfinConfigured
                                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                                : "bg-gray-200/80 dark:bg-zinc-800 text-gray-500 border border-transparent"
                                        }`}
                                    >
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${
                                                status.jellyfinConfigured
                                                    ? "bg-emerald-500"
                                                    : "bg-gray-400"
                                            }`}
                                        />
                                        {status.jellyfinConfigured
                                            ? "Jellyfin Bağlı"
                                            : "Jellyfin Pasif"}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                Oracle Cloud medya indirme kuyruğu, Jellyfin kütüphanesi ve depolama kontrolü.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={() => fetchMediaState(false)}
                            disabled={isRefreshing}
                            className="px-3.5 py-2.5 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs sm:text-sm font-bold transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                            title="Verileri Yenile"
                        >
                            <FaSync className={isRefreshing ? "animate-spin" : ""} />
                            <span>Yenile</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleRefreshJellyfin}
                            disabled={isRefreshingJellyfin || !status}
                            className="px-4 py-2.5 bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/20 rounded-xl text-xs sm:text-sm font-bold transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                        >
                            <FaPlayCircle className={isRefreshingJellyfin ? "animate-spin" : ""} />
                            <span>
                                {isRefreshingJellyfin
                                    ? "Taranıyor..."
                                    : "Jellyfin Kütüphanesini Yenile"}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setIsUploadOpen((prev) => !prev);
                                setIsFormOpen(false);
                                setUploadError(null);
                            }}
                            className="px-4 py-2.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer"
                        >
                            {isUploadOpen ? <FaChevronUp /> : <FaCloudUploadAlt />}
                            <span>Bilgisayardan Yükle</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setIsFormOpen((prev) => !prev);
                                if (!isUploading) {
                                    setIsUploadOpen(false);
                                }
                                setFormError(null);
                            }}
                            className="px-4 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-violet-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer"
                        >
                            {isFormOpen ? <FaChevronUp /> : <FaPlus />}
                            <span>Yeni İndirme Gönder</span>
                        </button>
                    </div>
                </div>

                {/* Visual 100 GB Progress Bar */}
                {isLoading && !status ? (
                    <div className="space-y-2 animate-pulse">
                        <div className="h-4 w-48 bg-gray-200 dark:bg-zinc-800 rounded" />
                        <div className="h-3.5 w-full bg-gray-200 dark:bg-zinc-800 rounded-full" />
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-sm">
                            <div className="flex items-baseline gap-2">
                                <span className="font-extrabold text-gray-900 dark:text-white text-base">
                                    {formatBytes(status?.usedMediaBytes ?? 0)}
                                </span>
                                <span className="text-gray-400 font-semibold">
                                    / {formatBytes(status?.quotaBytes ?? 100 * 1024 * 1024 * 1024)}
                                </span>
                            </div>
                            <div className="flex items-center gap-3 text-xs font-bold">
                                <span className="text-gray-500 dark:text-gray-400">
                                    Kalan: {formatBytes(status?.remainingQuotaBytes ?? 0)}
                                </span>
                                <span className={quotaTextColor}>
                                    %{quotaPercent.toFixed(1)}
                                </span>
                            </div>
                        </div>

                        <div className="w-full h-3.5 bg-gray-200/80 dark:bg-zinc-800 rounded-full overflow-hidden p-0.5">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${quotaBarColor}`}
                                style={{ width: `${Math.max(quotaPercent > 0 ? 1.5 : 0, quotaPercent)}%` }}
                            />
                        </div>

                        {quotaPercent >= 95 ? (
                            <div className="flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
                                <FaExclamationTriangle className="shrink-0" />
                                <span>
                                    100 GB kota sınırına ulaşıldı! Yeni indirme göndermeden önce kütüphaneden dosya silin.
                                </span>
                            </div>
                        ) : quotaPercent >= 80 ? (
                            <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
                                <FaExclamationTriangle className="shrink-0" />
                                <span>
                                    Kota %80&apos;in üzerinde. Yakında eski içerikleri temizlemeniz gerekebilir.
                                </span>
                            </div>
                        ) : null}

                        {/* Compact Metrics Row */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                            <div className="bg-gray-100/70 dark:bg-zinc-800/50 rounded-2xl px-4 py-3 border border-gray-200/50 dark:border-zinc-800">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                    Aktif İndirme
                                </p>
                                <p className="text-xl font-extrabold text-cyan-600 dark:text-cyan-400 mt-0.5">
                                    {status?.activeDownloads ?? 0}
                                </p>
                            </div>
                            <div className="bg-gray-100/70 dark:bg-zinc-800/50 rounded-2xl px-4 py-3 border border-gray-200/50 dark:border-zinc-800">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                    Kuyrukta
                                </p>
                                <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                                    {status?.queuedDownloads ?? 0}
                                </p>
                            </div>
                            <div className="bg-gray-100/70 dark:bg-zinc-800/50 rounded-2xl px-4 py-3 border border-gray-200/50 dark:border-zinc-800">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                    Kütüphane Dosyası
                                </p>
                                <p className="text-xl font-extrabold text-gray-900 dark:text-white mt-0.5">
                                    {libraryItems.length}
                                </p>
                            </div>
                            <div className="bg-gray-100/70 dark:bg-zinc-800/50 rounded-2xl px-4 py-3 border border-gray-200/50 dark:border-zinc-800">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                                    Sunucu Disk Boş
                                </p>
                                <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                                    {formatBytes(status?.diskFreeBytes ?? 0)}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Collapsible Direct PC Chunked Upload Card */}
            {isUploadOpen && (
                <form
                    onSubmit={handleStartUpload}
                    className="bg-white/70 dark:bg-zinc-900/70 backdrop-blur-xl p-5 sm:p-6 rounded-3xl border border-cyan-500/30 shadow-sm space-y-4"
                >
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <FaCloudUploadAlt className="text-cyan-500 text-lg" />
                            <div>
                                <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                                    Bilgisayardan Yükle (Doğrudan Parçalı Yükleme)
                                </h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Büyük MP4/MKV dosyaları 40 MB parçalar halinde doğrudan medya sunucusuna aktarılır.
                                </p>
                            </div>
                        </div>
                        {!isUploading && (
                            <button
                                type="button"
                                onClick={() => setIsUploadOpen(false)}
                                className="p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                title="Kapat"
                            >
                                <FaTimes />
                            </button>
                        )}
                    </div>

                    {/* Drag & Drop File Picker */}
                    <div
                        onDragOver={(e) => {
                            e.preventDefault();
                            if (!isUploading) setIsDraggingFile(true);
                        }}
                        onDragLeave={() => setIsDraggingFile(false)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setIsDraggingFile(false);
                            if (isUploading) return;
                            const dropped = e.dataTransfer.files?.[0] ?? null;
                            if (dropped) {
                                handleSelectUploadFile(dropped);
                            }
                        }}
                        onClick={() => {
                            if (!isUploading) {
                                fileInputRef.current?.click();
                            }
                        }}
                        className={`rounded-2xl border-2 border-dashed p-5 sm:p-6 transition-all text-center ${
                            isUploading
                                ? "border-cyan-500/30 bg-cyan-500/5 cursor-default"
                                : isDraggingFile
                                ? "border-cyan-500 bg-cyan-500/10 cursor-pointer"
                                : "border-gray-300 dark:border-zinc-700 hover:border-cyan-500/60 bg-gray-50/60 dark:bg-zinc-950/40 cursor-pointer"
                        }`}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="video/*,.mp4,.mkv,.webm,.mov,.m4v,.avi"
                            disabled={isUploading}
                            onChange={(e) => {
                                const file = e.target.files?.[0] ?? null;
                                handleSelectUploadFile(file);
                            }}
                            className="hidden"
                        />

                        {uploadFile ? (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-11 h-11 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center text-lg shrink-0">
                                        <FaFileVideo />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                                            {uploadFile.name}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Boyut:{" "}
                                            <span className="font-bold text-gray-700 dark:text-gray-200">
                                                {formatBytes(uploadFile.size)}
                                            </span>
                                            {status && (
                                                <>
                                                    {" "}
                                                    • Kalan kota:{" "}
                                                    <span
                                                        className={
                                                            uploadExceedsQuota
                                                                ? "font-bold text-red-600 dark:text-red-400"
                                                                : "font-bold text-emerald-600 dark:text-emerald-400"
                                                        }
                                                    >
                                                        {formatBytes(status.remainingQuotaBytes)}
                                                    </span>
                                                </>
                                            )}
                                        </p>
                                    </div>
                                </div>
                                {!isUploading && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setUploadFile(null);
                                            setUploadError(null);
                                            if (fileInputRef.current) {
                                                fileInputRef.current.value = "";
                                            }
                                        }}
                                        className="px-3 py-1.5 rounded-xl bg-gray-200/80 dark:bg-zinc-800 hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 text-xs font-bold text-gray-600 dark:text-gray-300 transition-colors shrink-0 cursor-pointer"
                                    >
                                        Değiştir
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center text-xl mx-auto">
                                    <FaCloudUploadAlt />
                                </div>
                                <p className="text-sm font-bold text-gray-800 dark:text-gray-200">
                                    Video dosyasını sürükleyip bırakın veya seçmek için tıklayın
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    MP4, MKV, WEBM, MOV, M4V, AVI • Dosya adından Dizi/Film, Sezon/Bölüm veya Yıl otomatik algılanır
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Quota Overflow Pre-warning */}
                    {uploadExceedsQuota && uploadFile && status && (
                        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2">
                            <FaExclamationTriangle className="shrink-0" />
                            <span>
                                Seçilen dosya ({formatBytes(uploadFile.size)}) kalan 100 GB medya kotasını (
                                {formatBytes(status.remainingQuotaBytes)}) aşıyor. Lütfen önce kütüphaneden yer açın.
                            </span>
                        </div>
                    )}

                    {/* Media Type Segmented Toggle */}
                    <div className="inline-flex bg-gray-100 dark:bg-zinc-800 p-1 rounded-xl">
                        <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => setUploadMediaType("series")}
                            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${
                                uploadMediaType === "series"
                                    ? "bg-white dark:bg-zinc-700 text-violet-600 dark:text-violet-300 shadow-sm"
                                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                            }`}
                        >
                            <FaTv /> Dizi
                        </button>
                        <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => setUploadMediaType("movie")}
                            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${
                                uploadMediaType === "movie"
                                    ? "bg-white dark:bg-zinc-700 text-fuchsia-600 dark:text-fuchsia-300 shadow-sm"
                                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                            }`}
                        >
                            <FaFilm /> Film
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                {uploadMediaType === "series" ? "Dizi Adı" : "Film Adı"}
                            </label>
                            <input
                                type="text"
                                required
                                disabled={isUploading}
                                placeholder={
                                    uploadMediaType === "series"
                                        ? "Örn: Breaking Bad"
                                        : "Örn: Dune Part Two"
                                }
                                value={uploadTitle}
                                onChange={(e) => setUploadTitle(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-cyan-500 focus:outline-none text-sm placeholder-gray-400 disabled:opacity-60"
                            />
                        </div>

                        {uploadMediaType === "series" ? (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                        Sezon
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={999}
                                        disabled={isUploading}
                                        placeholder="1"
                                        value={uploadSeason}
                                        onChange={(e) => setUploadSeason(e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-cyan-500 focus:outline-none text-sm placeholder-gray-400 disabled:opacity-60"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                        Bölüm
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={9999}
                                        disabled={isUploading}
                                        placeholder="1"
                                        value={uploadEpisode}
                                        onChange={(e) => setUploadEpisode(e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-cyan-500 focus:outline-none text-sm placeholder-gray-400 disabled:opacity-60"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                    Yıl (Opsiyonel)
                                </label>
                                <input
                                    type="number"
                                    min={1900}
                                    max={2100}
                                    disabled={isUploading}
                                    placeholder="2024"
                                    value={uploadYear}
                                    onChange={(e) => setUploadYear(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-cyan-500 focus:outline-none text-sm placeholder-gray-400 disabled:opacity-60"
                                />
                            </div>
                        )}
                    </div>

                    {/* Live Jellyfin Destination Path Preview */}
                    {uploadPreviewPath && (
                        <div className="px-3.5 py-2.5 rounded-xl bg-gray-100/80 dark:bg-zinc-950/70 border border-gray-200/70 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
                            <span className="font-bold text-gray-500 dark:text-gray-400 shrink-0">
                                Hedef Jellyfin Yolu:
                            </span>
                            <span
                                className="font-mono text-gray-800 dark:text-cyan-300 truncate"
                                title={uploadPreviewPath}
                            >
                                /srv/media/{uploadPreviewPath}
                            </span>
                        </div>
                    )}

                    {/* Real-time Chunked Upload Progress */}
                    {isUploading && uploadFile && (
                        <div className="p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/25 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs font-bold">
                                <span className="text-cyan-700 dark:text-cyan-300">
                                    {uploadStage || "Yükleniyor..."}
                                </span>
                                <span className="text-gray-900 dark:text-white">
                                    %{uploadProgress.toFixed(1)}
                                </span>
                            </div>

                            <div className="w-full h-2.5 bg-gray-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-200"
                                    style={{ width: `${Math.max(1, uploadProgress)}%` }}
                                />
                            </div>

                            <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-gray-500 dark:text-gray-400 font-semibold">
                                <span>
                                    {formatBytes(uploadedBytes)} / {formatBytes(uploadFile.size)}
                                    {uploadChunkInfo
                                        ? ` • Parça ${uploadChunkInfo.current}/${uploadChunkInfo.total}`
                                        : ""}
                                </span>
                                <span className="flex items-center gap-3">
                                    {uploadSpeedBps > 0 && (
                                        <span className="text-cyan-600 dark:text-cyan-400">
                                            {formatSpeed(uploadSpeedBps)}
                                        </span>
                                    )}
                                    {uploadEtaSeconds !== null && (
                                        <span>Kalan: {formatEta(uploadEtaSeconds)}</span>
                                    )}
                                </span>
                            </div>
                        </div>
                    )}

                    {uploadError && (
                        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2">
                            <FaExclamationTriangle className="shrink-0" />
                            <span>{uploadError}</span>
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                        {isUploading ? (
                            <button
                                type="button"
                                onClick={handleCancelUpload}
                                className="px-4 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-600 dark:text-red-400 border border-red-500/30 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
                            >
                                <FaStop className="text-xs" />
                                <span>İptal Et</span>
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsUploadOpen(false);
                                        setUploadError(null);
                                    }}
                                    className="px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-sm font-bold hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                                >
                                    Vazgeç
                                </button>
                                <button
                                    type="submit"
                                    disabled={!uploadFile || uploadExceedsQuota}
                                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 text-white text-sm font-bold shadow-lg shadow-cyan-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                                >
                                    <FaCloudUploadAlt />
                                    <span>Sunucuya Yükle</span>
                                </button>
                            </>
                        )}
                    </div>
                </form>
            )}

            {/* Collapsible New Download Form */}
            {isFormOpen && (
                <form
                    onSubmit={handleCreateJob}
                    className="bg-white/70 dark:bg-zinc-900/70 backdrop-blur-xl p-5 sm:p-6 rounded-3xl border border-violet-500/30 shadow-sm space-y-4"
                >
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <FaCloudDownloadAlt className="text-violet-500 text-lg" />
                            <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                                Yeni İndirme Gönder
                            </h3>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsFormOpen(false)}
                            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            title="Kapat"
                        >
                            <FaTimes />
                        </button>
                    </div>

                    {/* Media Type Segmented Toggle */}
                    <div className="inline-flex bg-gray-100 dark:bg-zinc-800 p-1 rounded-xl">
                        <button
                            type="button"
                            onClick={() => setFormMediaType("series")}
                            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                                formMediaType === "series"
                                    ? "bg-white dark:bg-zinc-700 text-violet-600 dark:text-violet-300 shadow-sm"
                                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                            }`}
                        >
                            <FaTv /> Dizi
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormMediaType("movie")}
                            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                                formMediaType === "movie"
                                    ? "bg-white dark:bg-zinc-700 text-fuchsia-600 dark:text-fuchsia-300 shadow-sm"
                                    : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                            }`}
                        >
                            <FaFilm /> Film
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2 space-y-1.5">
                            <label className="text-xs font-bold text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
                                <FaLink className="text-gray-400" />
                                Video / Akış URL (.m3u8, .mp4)
                            </label>
                            <input
                                type="url"
                                required
                                placeholder="https://ornek.com/video/master.m3u8"
                                value={formUrl}
                                onChange={(e) => setFormUrl(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-violet-500 focus:outline-none text-sm font-mono placeholder-gray-400"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                {formMediaType === "series" ? "Dizi Adı" : "Film Adı"}
                            </label>
                            <input
                                type="text"
                                required
                                placeholder={
                                    formMediaType === "series"
                                        ? "Örn: Severance"
                                        : "Örn: Dune Part Two"
                                }
                                value={formTitle}
                                onChange={(e) => setFormTitle(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-violet-500 focus:outline-none text-sm placeholder-gray-400"
                            />
                        </div>

                        {formMediaType === "series" ? (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                        Sezon
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={999}
                                        placeholder="1"
                                        value={formSeason}
                                        onChange={(e) => setFormSeason(e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-violet-500 focus:outline-none text-sm placeholder-gray-400"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                        Bölüm
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={9999}
                                        placeholder="1"
                                        value={formEpisode}
                                        onChange={(e) => setFormEpisode(e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-violet-500 focus:outline-none text-sm placeholder-gray-400"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                    Yıl (Opsiyonel)
                                </label>
                                <input
                                    type="number"
                                    min={1900}
                                    max={2100}
                                    placeholder="2024"
                                    value={formYear}
                                    onChange={(e) => setFormYear(e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-violet-500 focus:outline-none text-sm placeholder-gray-400"
                                />
                            </div>
                        )}

                        <div className="md:col-span-2 space-y-1.5">
                            <label className="text-xs font-bold text-gray-600 dark:text-gray-300">
                                Referer Header (Opsiyonel — 403 korumalı kaynaklar için)
                            </label>
                            <input
                                type="url"
                                placeholder="https://kaynak-site.com/"
                                value={formReferer}
                                onChange={(e) => setFormReferer(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-violet-500 focus:outline-none text-sm font-mono placeholder-gray-400"
                            />
                        </div>
                    </div>

                    {formError && (
                        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2">
                            <FaExclamationTriangle className="shrink-0" />
                            <span>{formError}</span>
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                        <button
                            type="button"
                            onClick={() => {
                                setIsFormOpen(false);
                                setFormError(null);
                            }}
                            className="px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-sm font-bold hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                        >
                            Vazgeç
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmittingJob}
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-sm font-bold shadow-lg shadow-violet-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                        >
                            <FaCloudDownloadAlt />
                            <span>{isSubmittingJob ? "Gönderiliyor..." : "İndirmeyi Başlat"}</span>
                        </button>
                    </div>
                </form>
            )}

            {/* Download Queue & History Section */}
            <section className="bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl p-5 sm:p-6 rounded-3xl border border-gray-200/70 dark:border-zinc-800/80 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                            <FaCloudDownloadAlt />
                        </div>
                        <div>
                            <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                                İndirme Kuyruğu ve Geçmişi
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Toplam {jobs.length} kayıt
                            </p>
                        </div>
                    </div>

                    {hasActiveJobs && (
                        <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 text-xs font-bold inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                            Canlı Takip (3sn)
                        </span>
                    )}
                </div>

                {isLoading && jobs.length === 0 ? (
                    <div className="py-10 flex flex-col items-center justify-center gap-2 text-gray-500">
                        <div className="w-8 h-8 border-4 border-violet-500/20 border-t-violet-600 rounded-full animate-spin" />
                        <span className="text-xs font-semibold">Kuyruk yükleniyor...</span>
                    </div>
                ) : jobs.length === 0 ? (
                    <div className="py-10 text-center space-y-2 border border-dashed border-gray-200 dark:border-zinc-800 rounded-2xl">
                        <p className="text-sm font-bold text-gray-700 dark:text-gray-300">
                            Henüz indirme kaydı yok
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Tarayıcı eklentisinden veya yukarıdaki &quot;Yeni İndirme Gönder&quot; formundan iş başlatabilirsiniz.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {jobs.map((job) => {
                            const badge = getStatusBadgeMeta(String(job.status));
                            const isActive = ACTIVE_JOB_STATUSES.has(String(job.status));
                            const isErrored = isErrorJobStatus(String(job.status));
                            const canRetry = isErrored || job.status === "cancelled";
                            const canDelete = !isActive;
                            const isBusy = Boolean(busyJobIds[job.id]);
                            const epTag = formatEpisodeTag(job);
                            const progressPct = Math.min(
                                100,
                                Math.max(0, Number(job.progress ?? 0))
                            );
                            const quotaErr = isQuotaErrorText(job.error);

                            return (
                                <div
                                    key={job.id}
                                    className={`p-4 rounded-2xl border transition-all space-y-3 ${
                                        isErrored
                                            ? "bg-red-500/5 border-red-500/25"
                                            : isActive
                                            ? "bg-cyan-500/5 border-cyan-500/25"
                                            : "bg-gray-50/70 dark:bg-zinc-950/50 border-gray-200/70 dark:border-zinc-800/80"
                                    }`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1 space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span
                                                    className={`text-[11px] px-2 py-0.5 rounded-md font-bold inline-flex items-center gap-1 ${
                                                        job.mediaType === "series"
                                                            ? "bg-violet-500/10 text-violet-600 dark:text-violet-400"
                                                            : "bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400"
                                                    }`}
                                                >
                                                    {job.mediaType === "series" ? (
                                                        <FaTv className="text-[10px]" />
                                                    ) : (
                                                        <FaFilm className="text-[10px]" />
                                                    )}
                                                    {job.mediaType === "series" ? "Dizi" : "Film"}
                                                </span>

                                                <h4 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white truncate">
                                                    {job.title}
                                                </h4>

                                                {epTag && (
                                                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-gray-200/80 dark:bg-zinc-800 text-gray-700 dark:text-gray-300">
                                                        {epTag}
                                                    </span>
                                                )}

                                                <span
                                                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1.5 ${badge.className}`}
                                                >
                                                    {badge.pulse && (
                                                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                                                    )}
                                                    {badge.label}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3 flex-wrap text-xs text-gray-500 dark:text-gray-400">
                                                <span className="inline-flex items-center gap-1">
                                                    <FaClock className="text-[10px]" />
                                                    {formatDate(job.createdAt)}
                                                </span>
                                                {job.fileSizeBytes ? (
                                                    <span className="font-semibold text-gray-600 dark:text-gray-300">
                                                        {formatBytes(job.fileSizeBytes)}
                                                    </span>
                                                ) : null}
                                                {job.relativePath && (
                                                    <span
                                                        className="font-mono text-[11px] truncate max-w-xs sm:max-w-md"
                                                        title={job.relativePath}
                                                    >
                                                        {job.relativePath}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Job Actions */}
                                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                                            {isActive && (
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleJobAction(job.id, "cancel")}
                                                    className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                                                >
                                                    <FaStop className="text-[10px]" />
                                                    <span>İptal</span>
                                                </button>
                                            )}

                                            {canRetry && (
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleJobAction(job.id, "retry")}
                                                    className="px-3 py-1.5 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/20 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                                                >
                                                    <FaRedo className="text-[10px]" />
                                                    <span>Tekrar Dene</span>
                                                </button>
                                            )}

                                            {canDelete && (
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleJobAction(job.id, "delete")}
                                                    className="px-3 py-1.5 rounded-xl bg-gray-200/70 dark:bg-zinc-800 hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 text-gray-600 dark:text-gray-300 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                                                >
                                                    <FaTrash className="text-[10px]" />
                                                    <span>Kaydı Sil</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Progress Bar & Telemetry for Active Jobs */}
                                    {(isActive || (isErrored && progressPct > 0)) && (
                                        <div className="space-y-1.5">
                                            <div className="w-full h-2 bg-gray-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-300 ${
                                                        job.status === "processing"
                                                            ? "bg-violet-500 animate-pulse"
                                                            : isErrored
                                                            ? "bg-red-500"
                                                            : "bg-gradient-to-r from-cyan-500 to-violet-500"
                                                    }`}
                                                    style={{
                                                        width: `${
                                                            job.status === "processing"
                                                                ? Math.max(progressPct, 95)
                                                                : progressPct
                                                        }%`,
                                                    }}
                                                />
                                            </div>
                                            <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-gray-500 dark:text-gray-400 font-semibold">
                                                <span>
                                                    %{progressPct.toFixed(1)}
                                                    {job.downloadedBytes
                                                        ? ` • ${formatBytes(job.downloadedBytes)}${
                                                              job.totalBytes
                                                                  ? ` / ${formatBytes(job.totalBytes)}`
                                                                  : ""
                                                          }`
                                                        : ""}
                                                </span>
                                                <span className="flex items-center gap-3">
                                                    {job.speedBps ? (
                                                        <span className="text-cyan-600 dark:text-cyan-400">
                                                            {formatSpeed(job.speedBps)}
                                                        </span>
                                                    ) : null}
                                                    {job.etaSeconds !== undefined &&
                                                    job.etaSeconds !== null ? (
                                                        <span>Kalan: {formatEta(job.etaSeconds)}</span>
                                                    ) : null}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Error Notice */}
                                    {job.error && (
                                        <div
                                            className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 ${
                                                quotaErr
                                                    ? "bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300"
                                                    : "bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400"
                                            }`}
                                        >
                                            <FaExclamationTriangle className="shrink-0 mt-0.5" />
                                            <div className="space-y-0.5">
                                                {quotaErr && (
                                                    <div className="font-extrabold">
                                                        100 GB Depolama Kotası Dolu
                                                    </div>
                                                )}
                                                <div className="break-words">{job.error}</div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Library (Movies & Series) Section */}
            <section className="bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl p-5 sm:p-6 rounded-3xl border border-gray-200/70 dark:border-zinc-800/80 shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 flex items-center justify-center">
                            <FaFolderOpen />
                        </div>
                        <div>
                            <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                                Kütüphane (Filmler &amp; Diziler)
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                100 GB kota içinde yer açmak için izlenen dosyaları silebilirsiniz.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        {/* Filter Pills */}
                        <div className="flex items-center bg-gray-100 dark:bg-zinc-800/80 p-1 rounded-xl text-xs font-bold">
                            <button
                                type="button"
                                onClick={() => setLibraryFilter("all")}
                                className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                                    libraryFilter === "all"
                                        ? "bg-white dark:bg-zinc-700 shadow-sm text-gray-900 dark:text-white"
                                        : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                                }`}
                            >
                                Tümü ({libraryItems.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setLibraryFilter("series")}
                                className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                    libraryFilter === "series"
                                        ? "bg-white dark:bg-zinc-700 shadow-sm text-violet-600 dark:text-violet-400"
                                        : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                                }`}
                            >
                                <FaTv className="text-[11px]" /> Diziler ({seriesCount})
                            </button>
                            <button
                                type="button"
                                onClick={() => setLibraryFilter("movie")}
                                className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                    libraryFilter === "movie"
                                        ? "bg-white dark:bg-zinc-700 shadow-sm text-fuchsia-600 dark:text-fuchsia-400"
                                        : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                                }`}
                            >
                                <FaFilm className="text-[11px]" /> Filmler ({movieCount})
                            </button>
                        </div>

                        {/* Search Input */}
                        <div className="relative sm:w-64">
                            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                            <input
                                type="text"
                                placeholder="Kütüphanede ara..."
                                value={librarySearch}
                                onChange={(e) => setLibrarySearch(e.target.value)}
                                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 border border-transparent focus:border-violet-500 focus:outline-none text-xs sm:text-sm placeholder-gray-400"
                            />
                        </div>
                    </div>
                </div>

                {isLoading && libraryItems.length === 0 ? (
                    <div className="py-10 flex flex-col items-center justify-center gap-2 text-gray-500">
                        <div className="w-8 h-8 border-4 border-violet-500/20 border-t-violet-600 rounded-full animate-spin" />
                        <span className="text-xs font-semibold">Kütüphane yükleniyor...</span>
                    </div>
                ) : filteredLibrary.length === 0 ? (
                    <div className="py-10 text-center space-y-2 border border-dashed border-gray-200 dark:border-zinc-800 rounded-2xl">
                        <p className="text-sm font-bold text-gray-700 dark:text-gray-300">
                            {librarySearch || libraryFilter !== "all"
                                ? "Filtreyle eşleşen medya bulunamadı"
                                : "Kütüphanede henüz medya dosyası yok"}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {librarySearch || libraryFilter !== "all"
                                ? "Arama terimini veya kategori filtresini değiştirmeyi deneyin."
                                : "Tamamlanan indirmeler burada listelenir."}
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-200/60 dark:divide-zinc-800/80 border border-gray-200/60 dark:border-zinc-800/80 rounded-2xl overflow-hidden">
                        {filteredLibrary.map((item) => {
                            const isConfirming = confirmDeletePath === item.relativePath;
                            const isDeleting = deletingPath === item.relativePath;
                            const isSeries = item.mediaType === "series";
                            const isMovie = item.mediaType === "movie";

                            return (
                                <div
                                    key={item.relativePath}
                                    className="p-4 bg-white/40 dark:bg-zinc-950/30 hover:bg-gray-50/80 dark:hover:bg-zinc-900/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                    <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span
                                                className={`text-[11px] px-2 py-0.5 rounded-md font-bold inline-flex items-center gap-1 shrink-0 ${
                                                    isSeries
                                                        ? "bg-violet-500/10 text-violet-600 dark:text-violet-400"
                                                        : isMovie
                                                        ? "bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400"
                                                        : "bg-gray-200/80 dark:bg-zinc-800 text-gray-600 dark:text-gray-300"
                                                }`}
                                            >
                                                {isSeries ? (
                                                    <FaTv className="text-[10px]" />
                                                ) : isMovie ? (
                                                    <FaFilm className="text-[10px]" />
                                                ) : (
                                                    <FaFolderOpen className="text-[10px]" />
                                                )}
                                                {isSeries ? "Dizi" : isMovie ? "Film" : "Diğer"}
                                            </span>
                                            {item.seriesName && (
                                                <span className="text-xs font-bold text-violet-600 dark:text-violet-400">
                                                    {item.seriesName}
                                                </span>
                                            )}
                                            <span className="text-sm font-bold text-gray-900 dark:text-white truncate">
                                                {item.name}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3 flex-wrap text-xs text-gray-500 dark:text-gray-400">
                                            <span
                                                className="font-mono text-[11px] truncate max-w-xs sm:max-w-lg"
                                                title={item.relativePath}
                                            >
                                                {item.relativePath}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                        <div className="text-left sm:text-right">
                                            <div className="text-sm font-extrabold text-gray-900 dark:text-white">
                                                {formatBytes(item.sizeBytes)}
                                            </div>
                                            <div className="text-[11px] text-gray-400">
                                                {formatDate(item.modifiedAt)}
                                            </div>
                                        </div>

                                        {isConfirming ? (
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    disabled={isDeleting}
                                                    onClick={() => handleDeleteLibraryItem(item)}
                                                    className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                                                >
                                                    {isDeleting ? "Siliniyor..." : "Silmeyi Onayla"}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isDeleting}
                                                    onClick={() => setConfirmDeletePath(null)}
                                                    className="px-2.5 py-1.5 rounded-xl bg-gray-200 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 text-xs font-bold hover:bg-gray-300 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                                                >
                                                    Vazgeç
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setConfirmDeletePath(item.relativePath)
                                                }
                                                className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/20 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                                title="Kütüphaneden Sil"
                                            >
                                                <FaTrash className="text-[10px]" />
                                                <span>Sil</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
