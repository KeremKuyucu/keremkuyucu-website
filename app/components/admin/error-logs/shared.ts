export interface AppErrorLog {
    id: string;
    uid: string;
    app_name: string;
    platform: string;
    event: string;
    message: string;
    stack_trace?: string | null;
    metadata?: unknown;
    ip_address?: string;
    user_agent?: string;
    created_at: string;
}

export interface UserProfileInfo {
    name: string;
    email?: string;
    avatar_url?: string;
}

export interface ErrorLogsManagerProps {
    authToken: string;
    onNavigate?: (moduleId: string) => void;
}
