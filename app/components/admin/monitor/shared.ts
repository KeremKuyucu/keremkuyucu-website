export type MonitorTargetType = "supabase" | "website" | "tcp" | "udp";

export interface MonitorProject {
    id: string;
    name: string;
    supabase_url: string;
    supabase_key?: string | null;
    type: MonitorTargetType;
    enabled: boolean;
    last_tested_at?: string | null;
    last_ping_ms?: number | null;
    last_status?: "ok" | "error" | "timeout" | null;
    last_error?: string | null;
    created_at?: string;
    updated_at?: string;
}

export interface TestResult {
    status: "idle" | "testing" | "ok" | "error" | "timeout";
    duration?: number;
    error?: string;
    timestamp?: number;
}

export interface MonitorManagerProps {
    authToken: string;
}

export function formatTestDate(dateStr?: string | null): string {
    if (!dateStr) return "Henüz test edilmedi";
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return "Bilinmeyen tarih";

        return d.toLocaleString("tr-TR", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        });
    } catch {
        return dateStr;
    }
}
