"use client";
import { toast } from "sonner";
import { exportToCsv, exportToJson } from "@/lib/export-utils";
import { useConfirm } from "./ConfirmDialog";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { getAuthHeaders } from "@/lib/auth-headers";
import {
    Bug as FaBug,
    AlertTriangle as FaExclamationTriangle,
    RefreshCw as FaSync,
    Search as FaSearch,
    Trash2 as FaTrash,
    Copy as FaCopy,
    Check as FaCheck,
    X as FaTimes,
    Smartphone as FaAndroid,
    Smartphone as FaApple,
    Globe as FaGlobe,
    Monitor as FaWindows,
    Terminal as FaLinux,
    Clock as FaClock,
    User as FaUser,
    FileCode2 as FaFileCode,
    ChevronLeft as FaChevronLeft,
    ChevronRight as FaChevronRight,
    Terminal as FaTerminal,
    Flame as FaFire,
    Code2 as FaCode,
    Database as FaDatabase,
} from "lucide-react";

import {
    type AppErrorLog,
    type UserProfileInfo,
    type ErrorLogsManagerProps,
} from "./error-logs/shared";

export type { AppErrorLog, UserProfileInfo };

export default function ErrorLogsManager({ authToken }: ErrorLogsManagerProps) {
    const confirmAction = useConfirm();
    const [logs, setLogs] = useState<AppErrorLog[]>([]);
    const [knownApps, setKnownApps] = useState<string[]>([]);
    const [usersMap, setUsersMap] = useState<Record<string, UserProfileInfo>>({});
    const [totalInDb, setTotalInDb] = useState<number>(0);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
    const [tableMissing, setTableMissing] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    // Filters
    const [selectedApp, setSelectedApp] = useState<string>("all");
    const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState<string>("");
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>("");
    const [fetchLimit, setFetchLimit] = useState<string>("300");

    // Modal & Selection
    const [selectedLog, setSelectedLog] = useState<AppErrorLog | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [copiedField, setCopiedField] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState<boolean>(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState<number>(1);
    const pageSize = 25;

    const abortControllerRef = useRef<AbortController | null>(null);

    // Debounce search query (300ms) so typing does not fire a fetch per keystroke
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Fetch data with AbortController to cancel stale requests
    const fetchErrorLogs = useCallback(async (isSilent = false) => {
        if (!authToken) return;

        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;

        if (!isSilent) setIsLoading(true);
        else setIsRefreshing(true);
        setError(null);

        try {
            const params = new URLSearchParams();
            if (fetchLimit) params.set("limit", fetchLimit);
            if (selectedApp && selectedApp !== "all") params.set("app", selectedApp);
            if (debouncedSearchQuery.trim()) params.set("search", debouncedSearchQuery.trim());

            const res = await fetch(`/api/admin/error-logs?${params.toString()}`, {
                headers: getAuthHeaders(authToken),
                signal: controller.signal,
            });

            if (!res.ok) {
                let serverMsg = "";
                try {
                    const errBody = await res.json();
                    if (errBody && typeof errBody.error === "string") {
                        serverMsg = errBody.error;
                    }
                } catch {
                    // Ignore non-JSON error responses
                }

                if (res.status === 401) {
                    throw new Error("Oturum süresi doldu veya yetkisiz erişim (401). Lütfen tekrar giriş yapın.");
                }
                throw new Error(serverMsg || `Hata logları yüklenemedi (HTTP ${res.status})`);
            }

            const data = await res.json();
            if (controller.signal.aborted) return;

            if (data.tableMissing) {
                setTableMissing(true);
                setLogs([]);
                setTotalInDb(0);
                setSelectedIds(new Set());
            } else {
                const fetchedLogs: AppErrorLog[] = Array.isArray(data.logs) ? data.logs : [];
                const apiApps: string[] = Array.isArray(data.apps)
                    ? data.apps.filter((a: unknown): a is string => typeof a === "string" && a.trim().length > 0)
                    : [];

                setTableMissing(false);
                setLogs(fetchedLogs);
                setTotalInDb(typeof data.total_count === "number" ? data.total_count : fetchedLogs.length);
                if (data.users) setUsersMap(data.users);

                // Preserve known apps across filter selections so dropdown never collapses
                setKnownApps((prev) => {
                    const merged = new Set<string>(prev);
                    for (const app of apiApps) merged.add(app);
                    for (const log of fetchedLogs) {
                        if (log.app_name) merged.add(log.app_name);
                    }
                    return Array.from(merged).sort((a, b) => a.localeCompare(b));
                });

                // Prune any selected IDs no longer in the loaded set
                const validIds = new Set(fetchedLogs.map((l) => l.id));
                setSelectedIds((prev) => {
                    if (prev.size === 0) return prev;
                    const next = new Set<string>();
                    prev.forEach((id) => {
                        if (validIds.has(id)) next.add(id);
                    });
                    return next.size === prev.size ? prev : next;
                });
            }
        } catch (err) {
            if (
                (err instanceof DOMException && err.name === "AbortError") ||
                (err instanceof Error && err.name === "AbortError")
            ) {
                return;
            }
            console.error("Fetch error logs error:", err);
            setError(
                err instanceof Error && err.message
                    ? err.message
                    : "Hata logları yüklenirken bir ağ hatası oluştu."
            );
        } finally {
            if (abortControllerRef.current === controller) {
                setIsLoading(false);
                setIsRefreshing(false);
            }
        }
    }, [authToken, fetchLimit, selectedApp, debouncedSearchQuery]);

    useEffect(() => {
        fetchErrorLogs();
        return () => {
            abortControllerRef.current?.abort();
        };
    }, [fetchErrorLogs]);

    // Unique apps and platforms (preserving known apps even when filtered)
    const uniqueApps = useMemo(() => {
        const merged = new Set<string>(knownApps);
        for (const log of logs) {
            if (log.app_name) merged.add(log.app_name);
        }
        if (selectedApp !== "all") {
            merged.add(selectedApp);
        }
        return Array.from(merged).sort((a, b) => a.localeCompare(b));
    }, [knownApps, logs, selectedApp]);

    const uniquePlatforms = useMemo(() => {
        return Array.from(new Set(logs.map((l) => l.platform).filter(Boolean)));
    }, [logs]);

    // Filtered logs
    const filteredLogs = useMemo(() => {
        return logs.filter((log) => {
            if (selectedPlatform !== "all" && log.platform !== selectedPlatform) {
                return false;
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const mMatch = (log.message || "").toLowerCase().includes(q);
                const eMatch = (log.event || "").toLowerCase().includes(q);
                const uMatch = (log.uid || "").toLowerCase().includes(q);
                const ipMatch = (log.ip_address || "").toLowerCase().includes(q);
                const appMatch = (log.app_name || "").toLowerCase().includes(q);
                const userName = usersMap[log.uid]?.name?.toLowerCase() || "";
                if (!mMatch && !eMatch && !uMatch && !ipMatch && !appMatch && !userName.includes(q)) {
                    return false;
                }
            }
            return true;
        });
    }, [logs, selectedPlatform, searchQuery, usersMap]);

    // Pagination calculations
    const totalPages = Math.ceil(filteredLogs.length / pageSize) || 1;
    const paginatedLogs = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredLogs.slice(start, start + pageSize);
    }, [filteredLogs, currentPage, pageSize]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    // Top error clusters / patterns
    const topErrorPatterns = useMemo(() => {
        const counts: Record<string, { count: number; event: string; sampleMessage: string; app: string }> = {};
        for (const log of logs) {
            const key = `${log.app_name}:${log.event}`;
            if (!counts[key]) {
                counts[key] = {
                    count: 0,
                    event: log.event,
                    sampleMessage: log.message,
                    app: log.app_name,
                };
            }
            counts[key].count += 1;
        }
        return Object.values(counts)
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [logs]);

    // Stats
    const stats = useMemo(() => {
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        let todayCount = 0;
        const uids = new Set<string>();

        for (const l of logs) {
            const t = l.created_at ? new Date(l.created_at).getTime() : 0;
            if (t > 0 && now - t <= oneDayMs) todayCount++;
            if (l.uid) uids.add(l.uid);
        }

        // Top failing app
        const appCounts: Record<string, number> = {};
        for (const l of logs) {
            appCounts[l.app_name] = (appCounts[l.app_name] || 0) + 1;
        }
        let topApp = "-";
        let topAppCount = 0;
        for (const [app, cnt] of Object.entries(appCounts)) {
            if (cnt > topAppCount) {
                topApp = app;
                topAppCount = cnt;
            }
        }

        return {
            total: logs.length,
            today: todayCount,
            uniqueUsers: uids.size,
            topApp: topApp !== "-" ? `${topApp} (${topAppCount})` : "-",
        };
    }, [logs]);

    // Single delete
    const handleDeleteSingle = async (id: string) => {
        if (!await confirmAction("Bu hata kaydını silmek istediğinize emin misiniz?")) return;
        setIsDeleting(true);
        setError(null);
        try {
            const res = await fetch("/api/admin/error-logs", {
                method: "DELETE",
                headers: getAuthHeaders(authToken, { "Content-Type": "application/json" }),
                body: JSON.stringify({ id }),
            });
            if (!res.ok) {
                throw new Error(`Hata kaydı silinemedi (HTTP ${res.status})`);
            }
            setLogs((prev) => prev.filter((l) => l.id !== id));
            setTotalInDb((prev) => Math.max(0, prev - 1));
            setSelectedIds((prev) => {
                if (!prev.has(id)) return prev;
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
            setSelectedLog((prev) => (prev?.id === id ? null : prev));
        } catch (e) {
            console.error("Silme hatası:", e);
            setError(e instanceof Error ? e.message : "Hata kaydı silinirken bir hata oluştu.");
        } finally {
            setIsDeleting(false);
        }
    };

    // Bulk delete
    const handleDeleteSelected = async () => {
        if (selectedIds.size === 0) return;
        const idsToDelete = new Set(selectedIds);
        const deletedCount = idsToDelete.size;
        if (!await confirmAction(`Seçilen ${deletedCount} adet hata kaydını silmek istediğinize emin misiniz?`)) return;

        setIsDeleting(true);
        setError(null);
        try {
            const res = await fetch("/api/admin/error-logs", {
                method: "DELETE",
                headers: getAuthHeaders(authToken, { "Content-Type": "application/json" }),
                body: JSON.stringify({ ids: Array.from(idsToDelete) }),
            });
            if (!res.ok) {
                throw new Error(`Seçilen kayıtlar silinemedi (HTTP ${res.status})`);
            }
            setLogs((prev) => prev.filter((l) => !idsToDelete.has(l.id)));
            setTotalInDb((prev) => Math.max(0, prev - deletedCount));
            setSelectedIds((prev) => {
                const next = new Set(prev);
                idsToDelete.forEach((id) => next.delete(id));
                return next;
            });
            setSelectedLog((prev) => (prev && idsToDelete.has(prev.id) ? null : prev));
        } catch (e) {
            console.error("Toplu silme hatası:", e);
            setError(e instanceof Error ? e.message : "Seçilen kayıtlar silinirken bir hata oluştu.");
        } finally {
            setIsDeleting(false);
        }
    };

    // Clear all
    const handleClearAll = async () => {
        const appLabel = selectedApp === "all" ? "tüm uygulamalara ait" : `'${selectedApp}' uygulamasına ait`;
        if (!await confirmAction(`DİKKAT: ${appLabel} TÜM hata kayıtları kalıcı olarak silinecek. Emin misiniz?`)) return;

        setIsDeleting(true);
        setError(null);
        try {
            const res = await fetch("/api/admin/error-logs", {
                method: "DELETE",
                headers: getAuthHeaders(authToken, { "Content-Type": "application/json" }),
                body: JSON.stringify({ clear_all: true, app: selectedApp }),
            });
            if (!res.ok) {
                throw new Error(`Kayıtlar temizlenemedi (HTTP ${res.status})`);
            }
            if (selectedApp === "all") {
                setLogs([]);
                setTotalInDb(0);
                setSelectedIds(new Set());
                setSelectedLog(null);
            } else {
                const removedIds = new Set(
                    logs.filter((l) => l.app_name === selectedApp).map((l) => l.id)
                );
                setLogs((prev) => prev.filter((l) => l.app_name !== selectedApp));
                setTotalInDb(0);
                setSelectedIds((prev) => {
                    const next = new Set(prev);
                    removedIds.forEach((id) => next.delete(id));
                    return next;
                });
                setSelectedLog((prev) => (prev && prev.app_name === selectedApp ? null : prev));
            }
        } catch (e) {
            console.error("Tümünü silme hatası:", e);
            setError(e instanceof Error ? e.message : "Kayıtlar temizlenirken bir hata oluştu.");
        } finally {
            setIsDeleting(false);
        }
    };

    // Copy to clipboard helper
    const copyToClipboard = (text: string, fieldKey: string) => {
        navigator.clipboard.writeText(text);
        setCopiedField(fieldKey);
        setTimeout(() => setCopiedField(null), 2000);
    };

    // Selection helpers
    const isAllPageSelected =
        paginatedLogs.length > 0 && paginatedLogs.every((l) => selectedIds.has(l.id));

    const toggleSelectAll = () => {
        if (isAllPageSelected) {
            setSelectedIds((prev) => {
                const next = new Set(prev);
                paginatedLogs.forEach((l) => next.delete(l.id));
                return next;
            });
        } else {
            setSelectedIds((prev) => {
                const next = new Set(prev);
                paginatedLogs.forEach((l) => next.add(l.id));
                return next;
            });
        }
    };

    const toggleSelectOne = (id: string) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    // Format relative & absolute time
    const formatTimestamp = (ts: string) => {
        const date = new Date(ts);
        if (isNaN(date.getTime())) return { formatted: ts, relative: "" };

        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffSec = Math.floor(diffMs / 1000);
        const diffMin = Math.floor(diffSec / 60);
        const diffHours = Math.floor(diffMin / 60);
        const diffDays = Math.floor(diffHours / 24);

        let relative = "";
        if (diffSec < 0) {
            relative = "Gelecek tarih (Hatalı)";
        } else if (diffSec < 60) {
            relative = "Az önce";
        } else if (diffMin < 60) {
            relative = `${diffMin} dk önce`;
        } else if (diffHours < 24) {
            relative = `${diffHours} sa önce`;
        } else if (diffDays === 1) {
            relative = "Dün";
        } else if (diffDays < 7) {
            relative = `${diffDays} gün önce`;
        } else {
            relative = `${Math.floor(diffDays / 7)} hf önce`;
        }

        const formatted = date.toLocaleString("tr-TR", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        });

        return { formatted, relative };
    };

    // Platform icon
    const getPlatformIcon = (platform: string) => {
        const p = (platform || "").toLowerCase();
        if (p.includes("android")) return <FaAndroid size="1em" className="text-emerald-500" />;
        if (p.includes("ios") || p.includes("apple") || p.includes("macos")) return <FaApple size="1em" className="text-md-on-surface-variant" />;
        if (p.includes("windows")) return <FaWindows size="1em" className="text-sky-500" />;
        if (p.includes("linux")) return <FaLinux size="1em" className="text-amber-500" />;
        return <FaGlobe size="1em" className="text-md-primary" />;
    };

    // App color badge
    const getAppBadge = (app: string) => {
        const a = (app || "").toLowerCase();
        if (a === "geogame") {
            return "bg-md-tertiary-container/60 text-md-tertiary border-md-tertiary/30";
        }
        if (a === "okey-defteri") {
            return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
        }
        if (a === "website") {
            return "bg-blue-500/10 text-blue-400 border-blue-500/30";
        }
        return "bg-md-surface-container-high text-zinc-300 border-md-outline-variant/50";
    };

    const sqlCreateTableScript = `-- Supabase SQL Editor'da çalıştırınız:
create table if not exists public.app_error_logs (
    id uuid not null default gen_random_uuid(),
    uid text not null,
    app_name text not null,
    platform text not null,
    event text not null,
    message text not null,
    stack_trace text null,
    metadata jsonb null,
    ip_address text null,
    user_agent text null,
    created_at timestamp with time zone not null default now(),
    constraint app_error_logs_pkey primary key (id)
);

create index if not exists idx_app_error_logs_created_at on public.app_error_logs (created_at desc);
create index if not exists idx_app_error_logs_app_name on public.app_error_logs (app_name);
create index if not exists idx_app_error_logs_uid on public.app_error_logs (uid);`;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-md-on-surface flex items-center gap-2.5">
                        <span className="p-2 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20">
                            <FaBug size="1em" className="text-xl" />
                        </span>
                        Hata Analizi & Logları
                    </h2>
                    <p className="text-sm text-md-on-surface-variant mt-1">
                        Mobil ve web uygulamalarından gelen istisna (exception) ve çökme (crash) raporları
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {logs.length > 0 && (
                        <>
                            <button
                                type="button"
                                onClick={() => {
                                    exportToCsv(
                                        `hata-loglari-${new Date().toISOString().slice(0, 10)}.csv`,
                                        logs as unknown as Record<string, unknown>[],
                                        [
                                            { key: "created_at", label: "Tarih" },
                                            { key: "app_name", label: "Uygulama" },
                                            { key: "platform", label: "Platform" },
                                            { key: "event", label: "Olay" },
                                            { key: "message", label: "Mesaj" },
                                            { key: "ip_address", label: "IP" },
                                        ]
                                    );
                                    toast.success(`${logs.length} hata kaydı CSV olarak indirildi.`);
                                }}
                                className="px-3 py-2 rounded-full bg-md-surface-container-high hover:bg-md-secondary-container text-md-on-surface hover:text-md-on-secondary-container text-xs font-bold transition-colors cursor-pointer"
                                title="CSV olarak dışa aktar"
                            >
                                CSV
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    exportToJson(
                                        `hata-loglari-${new Date().toISOString().slice(0, 10)}.json`,
                                        logs
                                    );
                                    toast.success(`${logs.length} hata kaydı JSON olarak indirildi.`);
                                }}
                                className="px-3 py-2 rounded-full bg-md-surface-container-high hover:bg-md-secondary-container text-md-on-surface hover:text-md-on-secondary-container text-xs font-bold transition-colors cursor-pointer"
                                title="JSON olarak dışa aktar"
                            >
                                JSON
                            </button>
                        </>
                    )}
                    <button
                        onClick={() => fetchErrorLogs(true)}
                        disabled={isLoading || isRefreshing}
                        className="px-3.5 py-2 rounded-xl bg-md-surface-container-high text-md-on-surface border border-md-outline-variant/40 dark:border-white/10 hover:bg-md-surface-container-highest flex items-center gap-2 text-sm font-medium transition shadow-sm"
                    >
                        <FaSync size="1em" className={isRefreshing ? "animate-spin text-red-500" : ""} />
                        Yenile
                    </button>

                    {selectedIds.size > 0 && (
                        <button
                            onClick={handleDeleteSelected}
                            disabled={isDeleting}
                            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 text-sm font-medium transition shadow-sm shadow-red-500/20"
                        >
                            <FaTrash size="1em" />
                            Seçilenleri Sil ({selectedIds.size})
                        </button>
                    )}

                    {logs.length > 0 && selectedIds.size === 0 && (
                        <button
                            onClick={handleClearAll}
                            disabled={isDeleting}
                            className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-2 text-sm font-medium transition"
                        >
                            <FaTrash size="1em" />
                            Tümünü Temizle
                        </button>
                    )}
                </div>
            </div>

            {/* Error Alert Banner */}
            {error && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start sm:items-center gap-2.5 text-sm">
                        <FaExclamationTriangle size="1em" className="text-red-500 shrink-0 mt-0.5 sm:mt-0" />
                        <span>{error}</span>
                    </div>
                    <button
                        onClick={() => fetchErrorLogs(false)}
                        disabled={isLoading || isRefreshing}
                        className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 transition shrink-0 self-start sm:self-auto"
                    >
                        <FaSync size="1em" className={isLoading || isRefreshing ? "animate-spin" : ""} />
                        Tekrar Dene
                    </button>
                </div>
            )}

            {/* Table Missing Alert */}
            {tableMissing && (
                <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 font-bold text-amber-400 text-base">
                            <FaDatabase size="1em" />
                            <span>Supabase Tablosu Bulunamadı (`app_error_logs`)</span>
                        </div>
                        <button
                            onClick={() => copyToClipboard(sqlCreateTableScript, "sql")}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5 transition"
                        >
                            {copiedField === "sql" ? <FaCheck size="1em" /> : <FaCopy size="1em" />}
                            SQL&apos;i Kopyala
                        </button>
                    </div>
                    <p className="text-xs text-amber-200/80 leading-relaxed">
                        Hata kayıtlarını Supabase üzerinde tutabilmek için <strong>app_error_logs</strong> tablosunun oluşturulması gerekmektedir.
                        Aşağıdaki SQL betiğini Supabase SQL Editor&apos;e yapıştırıp çalıştırarak tablonuzu tek tıkla oluşturabilirsiniz:
                    </p>
                    <pre className="p-3 bg-black/40 rounded-xl font-mono text-[11px] overflow-x-auto text-amber-300/90 border border-amber-500/20">
                        {sqlCreateTableScript}
                    </pre>
                </div>
            )}

            {/* Statistics Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-md-surface-container border border-md-outline-variant/30 dark:border-white/5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-md-on-surface-variant">Toplam Hata</span>
                        <div className="p-2 rounded-xl bg-red-500/10 text-red-500">
                            <FaExclamationTriangle size="1em" />
                        </div>
                    </div>
                    <div className="mt-3">
                        <span className="text-2xl font-black text-md-on-surface">
                            {totalInDb.toLocaleString()}
                        </span>
                        <span className="text-xs text-md-on-surface-variant block mt-0.5">kayıtlı rapor</span>
                    </div>
                </div>

                <div className="p-5 rounded-2xl bg-md-surface-container border border-md-outline-variant/30 dark:border-white/5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-md-on-surface-variant">Son 24 Saat</span>
                        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                            <FaClock size="1em" />
                        </div>
                    </div>
                    <div className="mt-3">
                        <span className="text-2xl font-black text-md-on-surface">
                            {stats.today.toLocaleString()}
                        </span>
                        <span className="text-xs text-md-on-surface-variant block mt-0.5">bugün gerçekleşen</span>
                    </div>
                </div>

                <div className="p-5 rounded-2xl bg-md-surface-container border border-md-outline-variant/30 dark:border-white/5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-md-on-surface-variant">Etkilenen Kullanıcı</span>
                        <div className="p-2 rounded-xl bg-md-primary/10 text-md-primary">
                            <FaUser size="1em" />
                        </div>
                    </div>
                    <div className="mt-3">
                        <span className="text-2xl font-black text-md-on-surface">
                            {stats.uniqueUsers.toLocaleString()}
                        </span>
                        <span className="text-xs text-md-on-surface-variant block mt-0.5">farklı UID</span>
                    </div>
                </div>

                <div className="p-5 rounded-2xl bg-md-surface-container border border-md-outline-variant/30 dark:border-white/5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-md-on-surface-variant">En Çok Hata Veren</span>
                        <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
                            <FaFire size="1em" />
                        </div>
                    </div>
                    <div className="mt-3">
                        <span className="text-lg font-bold text-md-on-surface truncate block">
                            {stats.topApp}
                        </span>
                        <span className="text-xs text-md-on-surface-variant block mt-0.5">uygulama dağılımı</span>
                    </div>
                </div>
            </div>

            {/* Top Error Patterns / Sık Karşılaşılan Hatalar */}
            {topErrorPatterns.length > 0 && (
                <div className="p-5 rounded-2xl bg-md-surface-container border border-md-outline-variant/30 dark:border-white/5 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="font-bold text-sm text-md-on-surface flex items-center gap-2">
                            <FaFire size="1em" className="text-red-500" />
                            En Sık Karşılaşılan Hata Tipleri
                        </h3>
                        <span className="text-xs text-md-on-surface-variant">İlk 5 Hata Şablonu</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                        {topErrorPatterns.map((pat, idx) => {
                            const percent = logs.length > 0 ? Math.round((pat.count / logs.length) * 100) : 0;
                            return (
                                <button
                                    key={idx}
                                    onClick={() => {
                                        setSearchQuery(pat.event);
                                        setCurrentPage(1);
                                    }}
                                    className="p-3 rounded-xl bg-md-surface-container-low border border-md-outline-variant/30 dark:border-white/5 hover:border-red-500/40 text-left transition space-y-2 group"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getAppBadge(pat.app)}`}>
                                            {pat.app}
                                        </span>
                                        <span className="text-xs font-bold text-red-500 flex items-center gap-1">
                                            {pat.count} kez ({percent}%)
                                        </span>
                                    </div>
                                    <div className="font-mono text-xs font-bold text-md-on-surface truncate">
                                        {pat.event}
                                    </div>
                                    <p className="text-[11px] text-md-on-surface-variant line-clamp-1">
                                        {pat.sampleMessage}
                                    </p>
                                    <div className="w-full bg-md-surface-container-highest h-1 rounded-full overflow-hidden">
                                        <div
                                            className="bg-red-500 h-full rounded-full transition-all"
                                            style={{ width: `${percent}%` }}
                                        />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Filter Bar */}
            <div className="p-4 rounded-2xl bg-md-surface-container border border-md-outline-variant/30 dark:border-white/5 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Search */}
                <div className="relative flex-1">
                    <FaSearch size="1em" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-md-on-surface-variant text-sm" />
                    <input
                        type="text"
                        placeholder="Hata mesajı, event, uygulama, UID veya IP ara..."
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="w-full pl-10 pr-4 py-2 rounded-xl bg-md-surface-container-high border border-md-outline-variant/40 dark:border-white/5 text-md-on-surface placeholder-md-on-surface-variant/60 text-sm focus:outline-none focus:border-red-500 transition"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => {
                                setSearchQuery("");
                                setCurrentPage(1);
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-md-on-surface-variant hover:text-md-on-surface text-xs"
                        >
                            <FaTimes size="1em" />
                        </button>
                    )}
                </div>

                {/* Filter dropdowns */}
                <div className="flex items-center gap-2 overflow-x-auto">
                    {/* App Filter */}
                    <select
                        value={selectedApp}
                        onChange={(e) => {
                            setSelectedApp(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="px-3 py-2 rounded-xl bg-md-surface-container-high border border-md-outline-variant/40 dark:border-white/5 text-md-on-surface text-xs font-semibold focus:outline-none focus:border-red-500"
                    >
                        <option value="all">Tüm Uygulamalar</option>
                        {uniqueApps.map((a) => (
                            <option key={a} value={a}>
                                {a}
                            </option>
                        ))}
                    </select>

                    {/* Platform Filter */}
                    <select
                        value={selectedPlatform}
                        onChange={(e) => {
                            setSelectedPlatform(e.target.value);
                            setCurrentPage(1);
                        }}
                        className="px-3 py-2 rounded-xl bg-md-surface-container-high border border-md-outline-variant/40 dark:border-white/5 text-md-on-surface text-xs font-semibold focus:outline-none focus:border-red-500"
                    >
                        <option value="all">Tüm Platformlar</option>
                        {uniquePlatforms.map((p) => (
                            <option key={p} value={p}>
                                {p}
                            </option>
                        ))}
                    </select>

                    {/* Limit Selector */}
                    <select
                        value={fetchLimit}
                        onChange={(e) => setFetchLimit(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-md-surface-container-high border border-md-outline-variant/40 dark:border-white/5 text-md-on-surface text-xs font-semibold focus:outline-none focus:border-red-500"
                    >
                        <option value="100">100 Kayıt</option>
                        <option value="300">300 Kayıt</option>
                        <option value="1000">1.000 Kayıt</option>
                        <option value="all">Tümü (5.000)</option>
                    </select>
                </div>
            </div>

            {/* Error Logs Table */}
            <div className="rounded-2xl bg-md-surface-container border border-md-outline-variant/30 dark:border-white/5 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-md-surface-container-high text-md-on-surface-variant border-b border-md-outline-variant/30 dark:border-white/5 font-semibold">
                            <tr>
                                <th className="p-3.5 pl-4 w-10">
                                    <input
                                        type="checkbox"
                                        checked={isAllPageSelected}
                                        onChange={toggleSelectAll}
                                        className="rounded border-md-outline-variant text-red-600 focus:ring-red-500"
                                    />
                                </th>
                                <th className="p-3.5 whitespace-nowrap">Zaman</th>
                                <th className="p-3.5 whitespace-nowrap">Uygulama</th>
                                <th className="p-3.5 whitespace-nowrap">Olay (Event)</th>
                                <th className="p-3.5">Hata Mesajı</th>
                                <th className="p-3.5 whitespace-nowrap">Kullanıcı / UID</th>
                                <th className="p-3.5 whitespace-nowrap">IP / Platform</th>
                                <th className="p-3.5 text-right pr-4 whitespace-nowrap">İşlemler</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={8} className="p-12 text-center text-md-on-surface-variant">
                                        <FaSync size="1em" className="animate-spin text-2xl mx-auto text-red-500 mb-2" />
                                        Hata kayıtları yükleniyor...
                                    </td>
                                </tr>
                            ) : error && paginatedLogs.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="p-12 text-center text-red-500 dark:text-red-400 space-y-3">
                                        <FaExclamationTriangle size="1em" className="text-3xl mx-auto" />
                                        <p className="text-sm font-medium">{error}</p>
                                        <button
                                            onClick={() => fetchErrorLogs(false)}
                                            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                                        >
                                            <FaSync size="1em" />
                                            Tekrar Dene
                                        </button>
                                    </td>
                                </tr>
                            ) : paginatedLogs.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="p-12 text-center text-md-on-surface-variant">
                                        <FaCheck size="1em" className="text-3xl text-emerald-500 mx-auto mb-2" />
                                        Kayıtlı hata bulunamadı. Tebrikler, her şey yolunda görünüyor!
                                    </td>
                                </tr>
                            ) : (
                                paginatedLogs.map((log) => {
                                    const { formatted, relative } = formatTimestamp(log.created_at || "");
                                    const userInfo = usersMap[log.uid];
                                    const isSelected = selectedIds.has(log.id);

                                    return (
                                        <tr
                                            key={log.id}
                                            className={`hover:bg-md-surface-container-low dark:hover:bg-md-surface-container-high transition group ${
                                                isSelected ? "bg-red-500/5 dark:bg-red-500/10" : ""
                                            }`}
                                        >
                                            <td className="p-3.5 pl-4">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => toggleSelectOne(log.id)}
                                                    className="rounded border-md-outline-variant text-red-600 focus:ring-red-500"
                                                />
                                            </td>

                                            {/* Zaman */}
                                            <td className="p-3.5 whitespace-nowrap">
                                                <div className="font-semibold text-gray-900 text-md-on-surface">
                                                    {formatted}
                                                </div>
                                                <div className={`text-[10px] ${relative.includes("Gelecek") ? "text-amber-500 font-bold" : "text-md-on-surface-variant"}`}>
                                                    {relative}
                                                </div>
                                            </td>

                                            {/* Uygulama */}
                                            <td className="p-3.5 whitespace-nowrap">
                                                <span className={`px-2 py-0.5 rounded-lg text-xs font-bold border ${getAppBadge(log.app_name)}`}>
                                                    {log.app_name}
                                                </span>
                                            </td>

                                            {/* Olay */}
                                            <td className="p-3.5 whitespace-nowrap">
                                                <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-red-500/10 text-red-400 border border-red-500/20">
                                                    {log.event}
                                                </span>
                                            </td>

                                            {/* Mesaj */}
                                            <td className="p-3.5 max-w-xs md:max-w-md">
                                                <p
                                                    onClick={() => setSelectedLog(log)}
                                                    className="text-md-on-surface font-mono font-medium line-clamp-2 hover:text-red-400 cursor-pointer transition"
                                                    title={log.message}
                                                >
                                                    {log.message}
                                                </p>
                                                {log.stack_trace && (
                                                    <span className="text-[10px] text-red-400/80 font-mono flex items-center gap-1 mt-0.5">
                                                        <FaCode size="1em" className="text-[9px]" /> Stack trace mevcut
                                                    </span>
                                                )}
                                            </td>

                                            {/* Kullanıcı / UID */}
                                            <td className="p-3.5 whitespace-nowrap">
                                                {userInfo ? (
                                                    <div>
                                                        <span className="font-bold text-md-on-surface block">
                                                            {userInfo.name}
                                                        </span>
                                                        <span className="font-mono text-[10px] text-md-on-surface-variant">
                                                            {log.uid.slice(0, 12)}...
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="font-mono text-md-on-surface-variant">
                                                        {log.uid.slice(0, 16)}...
                                                    </span>
                                                )}
                                            </td>

                                            {/* IP / Platform */}
                                            <td className="p-3.5 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5 font-medium text-md-on-surface">
                                                    {getPlatformIcon(log.platform)}
                                                    <span className="capitalize">{log.platform}</span>
                                                </div>
                                                <span className="text-[10px] font-mono text-md-on-surface-variant">
                                                    {log.ip_address || "Bilinmiyor"}
                                                </span>
                                            </td>

                                            {/* İşlemler */}
                                            <td className="p-3.5 text-right pr-4 whitespace-nowrap">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        onClick={() => setSelectedLog(log)}
                                                        className="px-2.5 py-1 rounded-lg bg-md-surface-container-high text-md-on-surface hover:bg-md-surface-container-highest font-semibold transition"
                                                    >
                                                        Detay
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteSingle(log.id)}
                                                        className="p-1.5 rounded-lg text-md-on-surface-variant hover:text-red-500 hover:bg-red-500/10 transition"
                                                        title="Sil"
                                                    >
                                                        <FaTrash size="1em" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination footer */}
                <div className="p-4 border-t border-md-outline-variant/30 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-md-on-surface-variant">
                    <div>
                        Toplam <strong>{filteredLogs.length}</strong> hata listeleniyor (Sayfa {currentPage} / {totalPages})
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-xl bg-md-surface-container-high hover:bg-md-surface-container-highest disabled:opacity-40 transition"
                        >
                            <FaChevronLeft size="1em" />
                        </button>

                        <span className="px-3 py-1 font-bold text-md-on-surface">
                            {currentPage}
                        </span>

                        <button
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages}
                            className="p-2 rounded-xl bg-md-surface-container-high hover:bg-md-surface-container-highest disabled:opacity-40 transition"
                        >
                            <FaChevronRight size="1em" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Error Detail Modal */}
            {selectedLog && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setSelectedLog(null)}
                >
                    <div
                        className="bg-md-surface-container border border-md-outline-variant/40 dark:border-white/10 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="p-5 md:p-6 border-b border-md-outline-variant/30 dark:border-white/5 flex items-center justify-between bg-gradient-to-r from-red-500/10 to-rose-500/10">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center text-lg shadow-md shadow-red-500/30 shrink-0">
                                    <FaBug size="1em" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-lg text-md-on-surface">Hata Raporu</h3>
                                        <span className="px-2 py-0.5 rounded-lg text-xs font-mono font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                                            {selectedLog.event}
                                        </span>
                                    </div>
                                    <p className="text-xs text-md-on-surface-variant font-mono mt-0.5">
                                        ID: {selectedLog.id}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => setSelectedLog(null)}
                                className="p-2 rounded-xl text-md-on-surface-variant hover:text-md-on-surface-variant hover:text-md-on-surface hover:bg-md-surface-container-high transition"
                            >
                                <FaTimes size="1em" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 md:p-6 overflow-y-auto space-y-5 text-xs">
                            {/* Meta Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="p-3 bg-md-surface-container-low rounded-2xl border border-md-outline-variant/30 dark:border-white/5">
                                    <span className="text-md-on-surface-variant font-semibold block mb-1">Uygulama</span>
                                    <span className="font-bold text-md-on-surface text-sm">
                                        {selectedLog.app_name}
                                    </span>
                                </div>

                                <div className="p-3 bg-md-surface-container-low rounded-2xl border border-md-outline-variant/30 dark:border-white/5">
                                    <span className="text-md-on-surface-variant font-semibold block mb-1">Platform</span>
                                    <span className="font-bold text-md-on-surface text-sm capitalize flex items-center gap-1.5">
                                        {getPlatformIcon(selectedLog.platform)}
                                        {selectedLog.platform}
                                    </span>
                                </div>

                                <div className="p-3 bg-md-surface-container-low rounded-2xl border border-md-outline-variant/30 dark:border-white/5">
                                    <span className="text-md-on-surface-variant font-semibold block mb-1">IP Adresi</span>
                                    <span className="font-bold text-md-on-surface font-mono">
                                        {selectedLog.ip_address || "Bilinmiyor"}
                                    </span>
                                </div>

                                <div className="p-3 bg-md-surface-container-low rounded-2xl border border-md-outline-variant/30 dark:border-white/5">
                                    <span className="text-md-on-surface-variant font-semibold block mb-1">Zaman</span>
                                    <span className="font-bold text-md-on-surface">
                                        {selectedLog.created_at
                                            ? new Date(selectedLog.created_at).toLocaleString("tr-TR")
                                            : "-"}
                                    </span>
                                </div>
                            </div>

                            {/* User Info */}
                            <div className="p-4 bg-md-surface-container-low rounded-2xl border border-md-outline-variant/30 dark:border-white/5 flex items-center justify-between">
                                <div>
                                    <span className="text-md-on-surface-variant font-semibold block text-[11px]">Kullanıcı / Cihaz UID</span>
                                    <span className="font-mono text-md-on-surface font-bold text-sm block mt-0.5">
                                        {selectedLog.uid}
                                    </span>
                                    {usersMap[selectedLog.uid] && (
                                        <span className="text-emerald-500 font-semibold text-xs block mt-0.5">
                                            ✓ Kayıtlı Hesap: {usersMap[selectedLog.uid].name} ({usersMap[selectedLog.uid].email})
                                        </span>
                                    )}
                                </div>
                                <button
                                    onClick={() => copyToClipboard(selectedLog.uid, "uid")}
                                    className="p-2 rounded-xl bg-white bg-md-surface-container-highest text-md-on-surface-variant hover:text-white transition"
                                    title="UID Kopyala"
                                >
                                    {copiedField === "uid" ? <FaCheck size="1em" className="text-emerald-500" /> : <FaCopy size="1em" />}
                                </button>
                            </div>

                            {/* Error Message */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-md-on-surface flex items-center gap-1.5">
                                        <FaExclamationTriangle size="1em" className="text-red-500" />
                                        Hata Mesajı
                                    </span>
                                    <button
                                        onClick={() => copyToClipboard(selectedLog.message, "message")}
                                        className="text-red-400 hover:text-red-300 flex items-center gap-1 font-semibold"
                                    >
                                        {copiedField === "message" ? <FaCheck size="1em" /> : <FaCopy size="1em" />}
                                        Kopyala
                                    </button>
                                </div>
                                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-200 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
                                    {selectedLog.message}
                                </div>
                            </div>

                            {/* Stack Trace */}
                            {selectedLog.stack_trace && (
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-md-on-surface flex items-center gap-1.5">
                                            <FaTerminal size="1em" className="text-md-on-surface-variant" />
                                            Stack Trace
                                        </span>
                                        <button
                                            onClick={() => copyToClipboard(selectedLog.stack_trace!, "stack")}
                                            className="text-md-on-surface-variant hover:text-md-on-surface flex items-center gap-1 font-semibold"
                                        >
                                            {copiedField === "stack" ? <FaCheck size="1em" /> : <FaCopy size="1em" />}
                                            Kopyala
                                        </button>
                                    </div>
                                    <pre className="p-4 rounded-2xl bg-black/60 border border-white/5 text-md-on-surface-variant font-mono text-[11px] leading-relaxed overflow-x-auto max-h-60">
                                        {selectedLog.stack_trace}
                                    </pre>
                                </div>
                            )}

                            {/* Metadata */}
                            {Boolean(selectedLog.metadata) && (
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-md-on-surface flex items-center gap-1.5">
                                            <FaFileCode size="1em" className="text-md-on-surface-variant" />
                                            Metadata
                                        </span>
                                        <button
                                            onClick={() =>
                                                copyToClipboard(
                                                    JSON.stringify(selectedLog.metadata, null, 2),
                                                    "meta"
                                                )
                                            }
                                            className="text-md-on-surface-variant hover:text-md-on-surface flex items-center gap-1 font-semibold"
                                        >
                                            {copiedField === "meta" ? <FaCheck size="1em" /> : <FaCopy size="1em" />}
                                            Kopyala
                                        </button>
                                    </div>
                                    <pre className="p-4 rounded-2xl bg-black/60 border border-white/5 text-indigo-300 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-48">
                                        {JSON.stringify(selectedLog.metadata, null, 2)}
                                    </pre>
                                </div>
                            )}

                            {/* User Agent */}
                            {selectedLog.user_agent && (
                                <div className="space-y-1">
                                    <span className="text-md-on-surface-variant font-semibold block text-[11px]">User Agent</span>
                                    <p className="p-3 bg-md-surface-container-low rounded-xl font-mono text-[11px] text-md-on-surface-variant break-all border border-md-outline-variant/30 dark:border-white/5">
                                        {selectedLog.user_agent}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 border-t border-md-outline-variant/30 dark:border-white/5 flex items-center justify-between bg-md-surface-container-low">
                            <button
                                onClick={() => handleDeleteSingle(selectedLog.id)}
                                className="px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 font-semibold flex items-center gap-2 transition"
                            >
                                <FaTrash size="1em" />
                                Bu Kaydı Sil
                            </button>

                            <button
                                onClick={() => setSelectedLog(null)}
                                className="px-5 py-2 rounded-xl bg-md-surface-container-highest text-md-on-surface hover:bg-md-surface-container-highest dark:hover:bg-md-surface-container-highest font-bold transition"
                            >
                                Kapat
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
