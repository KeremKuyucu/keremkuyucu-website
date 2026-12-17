"use client";

import React, { useEffect, useState } from "react";
import type { Language } from "@/app/data/translations";
import type { DiscordPresenceStatus } from "@/app/api/discord-status/route";

interface DiscordStatusBadgeProps {
  lang?: Language;
  className?: string;
}

const STATUS_META: Record<
  DiscordPresenceStatus,
  {
    tr: string;
    en: string;
    dotClass: string;
  }
> = {
  online: {
    tr: "Müsait",
    en: "Available",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
  },
  idle: {
    tr: "Uzakta",
    en: "Away",
    dotClass: "bg-amber-600 dark:bg-amber-400",
  },
  dnd: {
    tr: "Rahatsız Etmeyin",
    en: "Do Not Disturb",
    dotClass: "bg-rose-600 dark:bg-rose-400",
  },
  offline: {
    tr: "Çevrimdışı",
    en: "Offline",
    dotClass: "bg-md-outline",
  },
};

export default function DiscordStatusBadge({
  lang = "en",
  className = "",
}: DiscordStatusBadgeProps) {
  const [status, setStatus] = useState<DiscordPresenceStatus>("offline");

  useEffect(() => {
    let active = true;

    const fetchStatus = async () => {
      try {
        const res = await fetch("/api/discord-status", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { status?: DiscordPresenceStatus };
        if (active && data?.status && data.status in STATUS_META) {
          setStatus(data.status);
        }
      } catch {
        // Keep fallback status
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 60_000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const meta = STATUS_META[status];
  const label = lang === "tr" ? meta.tr : meta.en;

  return (
    <span
      className={`inline-flex items-center gap-2 h-8 px-3 rounded-lg bg-md-surface-container-low border border-md-outline-variant text-xs font-medium text-md-on-surface-variant ${className}`}
      title={lang === "tr" ? `Anlık durum: ${label}` : `Live status: ${label}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
