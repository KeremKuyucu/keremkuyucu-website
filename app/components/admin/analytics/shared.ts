export interface LogMetadata {
    country?: string;
    city?: string;
    region?: string;
    path?: string;
    referrer?: string;
    title?: string;
    screen?: string;
    language?: string;
    app_version?: string;
    is_debug?: boolean;
    client_timestamp?: string;
    [key: string]: unknown;
}

export interface AppLog {
    id: string;
    uid: string;
    timestamp: string;
    event: string;
    platform: string;
    app_name?: string;
    metadata?: LogMetadata;
    ip_address?: string;
    user_agent?: string;
    created_at?: string;
}

export interface UserProfileInfo {
    name: string;
    email?: string;
    avatar_url?: string;
}

export interface AnalyticsManagerProps {
    authToken: string;
    onNavigate?: (moduleId: string) => void;
}

export function getCountryFlag(code?: string): string {
    if (!code || code.length !== 2) return "🌐";
    try {
        const upper = code.toUpperCase();
        return String.fromCodePoint(...[...upper].map((c) => 127397 + c.charCodeAt(0)));
    } catch {
        return "🌐";
    }
}

export const COUNTRY_NAMES: Record<string, string> = {
    TR: "Türkiye",
    US: "ABD",
    DE: "Almanya",
    GB: "Birleşik Krallık",
    FR: "Fransa",
    NL: "Hollanda",
    AZ: "Azerbaycan",
    RU: "Rusya",
    IT: "İtalya",
    ES: "İspanya",
    CA: "Kanada",
    BR: "Brezilya",
    IN: "Hindistan",
    UA: "Ukrayna",
    PL: "Polonya",
    SE: "İsveç",
    CH: "İsviçre",
    AT: "Avusturya",
    BE: "Belçika",
    CY: "Kıbrıs",
};
