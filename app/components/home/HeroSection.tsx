"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  Award,
  GitCommitHorizontal,
  Globe,
  Mail,
  Monitor,
  Smartphone,
} from "lucide-react";
import { translations, Language } from "@/app/data/translations";
import DiscordStatusBadge from "@/app/components/DiscordStatusBadge";
import { ScallopedBadge } from "@/app/components/layout/M3Shapes";

interface HeroSectionProps {
  lang?: Language;
}

type FocusTrack = "mobile" | "desktop" | "web";

interface FocusDetail {
  id: FocusTrack;
  icon: typeof Smartphone;
  label: string;
  headline: string;
  detail: string;
  stack: string[];
  slug: string;
  projectLabel: string;
}

interface LatestRepoInfo {
  repo: string;
  lastCommit: string;
}

const HeroSection: React.FC<HeroSectionProps> = ({ lang = "en" }) => {
  const [activeTrack, setActiveTrack] = useState<FocusTrack>("mobile");
  const [latestRepo, setLatestRepo] = useState<LatestRepoInfo | null>(null);
  const t = translations[lang].hero;
  const isTr = lang === "tr";

  const tracks: FocusDetail[] = isTr
    ? [
        {
          id: "mobile",
          icon: Smartphone,
          label: "Mobil",
          headline: "Flutter & Dart Uygulamaları",
          detail:
            "Okey Defteri ve GeoGame gibi çevrimdışı destekli, çok platformlu mobil uygulamalar.",
          stack: ["Flutter", "Dart", "Supabase"],
          slug: "okey-defteri",
          projectLabel: "Okey Defteri",
        },
        {
          id: "desktop",
          icon: Monitor,
          label: "Masaüstü",
          headline: "C++20 & Win32 Araçları",
          detail:
            "Düşük seviyeli Windows hook mimarisi, tek binary sistem araçları ve ekran üstü OSD göstergeleri.",
          stack: ["C++20", "Win32 API", "Windows"],
          slug: "copilot-button",
          projectLabel: "Copilot Button",
        },
        {
          id: "web",
          icon: Globe,
          label: "Web",
          headline: "Next.js & Supabase Sistemleri",
          detail:
            "Rol tabanlı yetkilendirme, telemetri, kısa link ve durumsuz dosya paylaşım arayüzleri.",
          stack: ["Next.js", "TypeScript", "PostgreSQL"],
          slug: "eglyillik",
          projectLabel: "EGL Yıllık",
        },
      ]
    : [
        {
          id: "mobile",
          icon: Smartphone,
          label: "Mobile",
          headline: "Flutter & Dart Apps",
          detail:
            "Offline-capable, cross-platform mobile software including Okey Defteri and GeoGame.",
          stack: ["Flutter", "Dart", "Supabase"],
          slug: "okey-defteri",
          projectLabel: "Okey Defteri",
        },
        {
          id: "desktop",
          icon: Monitor,
          label: "Desktop",
          headline: "C++20 & Win32 Utilities",
          detail:
            "Single-binary Windows background tools with low-level hooks and native OSD overlays.",
          stack: ["C++20", "Win32 API", "Windows"],
          slug: "copilot-button",
          projectLabel: "Copilot Button",
        },
        {
          id: "web",
          icon: Globe,
          label: "Web",
          headline: "Next.js & Supabase Apps",
          detail:
            "Role-based web applications, telemetry panels, short links, and stateless sharing tools.",
          stack: ["Next.js", "TypeScript", "PostgreSQL"],
          slug: "eglyillik",
          projectLabel: "EGL Yıllık",
        },
      ];

  const currentTrack =
    tracks.find((item) => item.id === activeTrack) || tracks[0];

  useEffect(() => {
    let active = true;
    const repos = [
      "KeremKuyucu/OkeyDefteri",
      "KeremKuyucu/copilot-button",
      "KeremKuyucu/GeoGame",
    ];
    fetch(`/api/github?repos=${repos.join(",")}&lang=${lang}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Record<string, { lastCommit?: string }> | null) => {
        if (!active || !data) return;
        for (const repo of repos) {
          const entry = data[repo];
          if (entry?.lastCommit) {
            setLatestRepo({
              repo: repo.split("/")[1] || repo,
              lastCommit: entry.lastCommit,
            });
            break;
          }
        }
      })
      .catch(() => {
        // Ignore transient network errors
      });
    return () => {
      active = false;
    };
  }, [lang]);

  const projectHref = isTr
    ? `/tr/projects/${currentTrack.slug}`
    : `/projects/${currentTrack.slug}`;

  return (
    <section id="top" className="px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-4">
      <div className="max-w-[1320px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Expressive Display Surface */}
        <div className="lg:col-span-7 rounded-[32px] bg-md-surface-container p-7 sm:p-10 lg:p-12 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-7">
              <DiscordStatusBadge lang={lang} />
              <span className="inline-flex items-center h-8 px-3.5 rounded-full bg-md-primary-container text-md-on-primary-container text-xs font-medium">
                {isTr ? "BŞEÜ · EEM" : "BŞEÜ · EEE"}
              </span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-[4.25rem] font-bold tracking-[-0.03em] leading-[1.03] text-md-on-surface">
              {t.name}
            </h1>

            <p className="mt-4 text-lg sm:text-xl font-medium text-md-primary">
              {t.role}
            </p>

            <p className="mt-4 text-base sm:text-lg text-md-on-surface-variant leading-relaxed max-w-2xl">
              {t.summary}
            </p>
          </div>

          {/* M3 Expressive Split Button + Tonal Button */}
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-[2px]">
              <a
                href="#projects"
                className="inline-flex items-center gap-2 h-12 pl-6 pr-5 rounded-l-full rounded-r-[8px] hover:rounded-full m3-shape-transition bg-md-primary text-md-on-primary text-sm font-medium"
              >
                <span>{t.primaryCta}</span>
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="https://github.com/KeremKuyucu"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.githubCta}
                title={t.githubCta}
                className="inline-flex items-center gap-1.5 h-12 pl-4 pr-5 rounded-l-[8px] rounded-r-full hover:rounded-full m3-shape-transition bg-md-primary text-md-on-primary text-sm font-medium"
              >
                <span>{t.githubCta}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>

            <a
              href="#contact"
              className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-md-secondary-container text-md-on-secondary-container hover:opacity-90 text-sm font-medium transition-opacity"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>{t.contactCta}</span>
            </a>
          </div>
        </div>

        {/* Right: High-Contrast Pastel Showcase Stage (m3.material.io Expressive card style) */}
        <div className="lg:col-span-5 rounded-[32px] bg-md-showcase text-md-showcase-on p-6 sm:p-7 flex flex-col justify-between gap-5">
          {/* Interactive M3 Expressive Floating Toolbar */}
          <div className="flex items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label={isTr ? "Çalışma alanları" : "Focus areas"}
              className="inline-flex items-center gap-1 p-1.5 rounded-full bg-md-showcase-pill"
            >
              {tracks.map((track) => {
                const Icon = track.icon;
                const selected = track.id === activeTrack;
                return (
                  <button
                    key={track.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTrack(track.id)}
                    className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs sm:text-sm font-medium m3-shape-transition cursor-pointer ${
                      selected
                        ? "bg-md-showcase-pill-active text-md-showcase-pill-active-on shadow-xs"
                        : "text-md-showcase-pill-on hover:bg-md-showcase-card/50"
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    <span>{track.label}</span>
                  </button>
                );
              })}
            </div>

            <ScallopedBadge className="w-11 h-11 text-md-showcase-pill-active">
              <Award className="w-5 h-5 text-md-showcase-pill-active-on" aria-hidden="true" />
            </ScallopedBadge>
          </div>

          {/* Active Track Preview Surface */}
          <div className="rounded-[24px] bg-md-showcase-card p-5 flex-1 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-md-showcase-pill-active">
                {currentTrack.label}
              </p>
              <h2 className="mt-1.5 text-xl font-bold text-md-showcase-on leading-snug">
                {currentTrack.headline}
              </h2>
              <p className="mt-2 text-sm text-md-showcase-on/75 leading-relaxed">
                {currentTrack.detail}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {currentTrack.stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2.5 py-1 rounded-full bg-md-showcase text-md-showcase-on text-xs font-medium"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <Link
                href={projectHref}
                className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full bg-md-showcase-pill-active text-md-showcase-pill-active-on text-xs font-medium hover:opacity-90 transition-opacity"
              >
                <span>{currentTrack.projectLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Bottom Mini-Row: TÜBİTAK + Live GitHub Commit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-[20px] bg-md-showcase-pill/75 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-md-showcase-pill-on/75">
                {isTr ? "Derece" : "Recognition"}
              </p>
              <p className="mt-0.5 text-sm font-bold text-md-showcase-pill-on">
                {isTr ? "TÜBİTAK Bölge 3.'lüğü" : "TÜBİTAK Regional 3rd"}
              </p>
            </div>

            <div className="rounded-[20px] bg-md-showcase-pill/75 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-md-showcase-pill-on/75 flex items-center gap-1">
                <GitCommitHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isTr ? "Son GitHub Aktivitesi" : "Latest GitHub"}</span>
              </p>
              <p className="mt-0.5 text-sm font-bold text-md-showcase-pill-on truncate">
                {latestRepo
                  ? `${latestRepo.repo} · ${latestRepo.lastCommit}`
                  : "github.com/KeremKuyucu"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
