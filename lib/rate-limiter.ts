import { isIP } from "node:net";

interface RateLimitEntry {
    count: number;
    resetAt: number; // Milliseconds timestamp
}

// In-memory store for rate limiting (per server/serverless instance)
const rateLimitStore = new Map<string, RateLimitEntry>();
const MAX_STORE_ENTRIES = 5_000;
const CLEANUP_INTERVAL_MS = 60_000;

let lastCleanup = Date.now();

function cleanupExpired(now: number, force = false): void {
    if (!force && now - lastCleanup < CLEANUP_INTERVAL_MS) return;
    lastCleanup = now;

    for (const [key, entry] of rateLimitStore.entries()) {
        if (now > entry.resetAt) {
            rateLimitStore.delete(key);
        }
    }
}

function evictIfNeeded(now: number): void {
    if (rateLimitStore.size < MAX_STORE_ENTRIES) return;

    cleanupExpired(now, true);

    while (rateLimitStore.size >= MAX_STORE_ENTRIES) {
        const oldestKey = rateLimitStore.keys().next().value;
        if (oldestKey === undefined) break;
        rateLimitStore.delete(oldestKey);
    }
}

export interface RateLimitResult {
    allowed: boolean;
    limit: number;
    remaining: number;
    resetAt: number; // Unix timestamp in seconds
    retryAfter: number; // Seconds until reset
}

/**
 * Checks and updates rate limit for a given identifier (e.g. IP address).
 * Default: 60 requests per 60,000 ms (1 minute).
 */
export function checkRateLimit(
    identifier: string,
    limit = 60,
    windowMs = 60_000
): RateLimitResult {
    const now = Date.now();
    cleanupExpired(now);

    const entry = rateLimitStore.get(identifier);

    if (!entry || now > entry.resetAt) {
        if (entry) {
            rateLimitStore.delete(identifier);
        } else {
            evictIfNeeded(now);
        }

        const newResetAt = now + windowMs;
        rateLimitStore.set(identifier, {
            count: 1,
            resetAt: newResetAt,
        });

        return {
            allowed: true,
            limit,
            remaining: Math.max(0, limit - 1),
            resetAt: Math.ceil(newResetAt / 1000),
            retryAfter: 0,
        };
    }

    // Window still active
    entry.count += 1;
    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    if (entry.count > limit) {
        return {
            allowed: false,
            limit,
            remaining: 0,
            resetAt: Math.ceil(entry.resetAt / 1000),
            retryAfter,
        };
    }

    return {
        allowed: true,
        limit,
        remaining: Math.max(0, limit - entry.count),
        resetAt: Math.ceil(entry.resetAt / 1000),
        retryAfter: 0,
    };
}

function normalizeIpCandidate(raw: string | null): string | null {
    if (!raw) return null;
    let candidate = raw.trim();
    if (!candidate) return null;

    // Handle bracketed IPv6 with optional port: [::1]:12345
    const bracketedIpv6 = candidate.match(/^\[([^\]]+)\](?::\d+)?$/);
    if (bracketedIpv6) {
        candidate = bracketedIpv6[1];
    } else {
        // Handle IPv4 with optional port: 1.2.3.4:12345
        const ipv4WithPort = candidate.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
        if (ipv4WithPort) {
            candidate = ipv4WithPort[1];
        }
    }

    // Strictly validate IPv4 / IPv6 using Node's net.isIP
    if (isIP(candidate) === 0) {
        return null;
    }

    return candidate.toLowerCase();
}

function extractRightmostForwardedIp(headerValue: string | null): string | null {
    if (!headerValue) return null;
    const parts = headerValue.split(",");
    for (let i = parts.length - 1; i >= 0; i -= 1) {
        const normalized = normalizeIpCandidate(parts[i]);
        if (normalized) return normalized;
    }
    return null;
}

export function isLocalhostIp(ip: string): boolean {
    return ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
}

/**
 * Extracts client IP preferring platform/server-managed headers over spoofable client chains.
 * Only trusts cf-connecting-ip when TRUST_CF_CONNECTING_IP === "true".
 * Falls back to "unknown" when no valid IP header is available.
 */
export function getClientIp(request: Request): string {
    if (process.env.TRUST_CF_CONNECTING_IP === "true") {
        const cfConnectingIp = normalizeIpCandidate(request.headers.get("cf-connecting-ip"));
        if (cfConnectingIp) return cfConnectingIp;
    }

    const vercelForwarded = extractRightmostForwardedIp(
        request.headers.get("x-vercel-forwarded-for")
    );
    if (vercelForwarded) return vercelForwarded;

    const realIp = normalizeIpCandidate(request.headers.get("x-real-ip"));
    if (realIp) return realIp;

    const forwarded = extractRightmostForwardedIp(request.headers.get("x-forwarded-for"));
    if (forwarded) return forwarded;

    return "unknown";
}
