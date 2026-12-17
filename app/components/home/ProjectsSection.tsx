"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ExternalLink,
  GitFork,
  Lock,
  Star,
} from "lucide-react";
import { SiGoogleplay } from "react-icons/si";
import { getCategoryInfo, getProjectsByCategory } from "@/app/data/projects";
import { Project, ProjectPlatform } from "@/app/types";
import { translations, Language } from "@/app/data/translations";

interface ProjectsSectionProps {
  lang?: Language;
}

interface GithubRepoMeta {
  lastCommit: string;
  isArchived: boolean;
  stars: number;
  forks: number;
  language: string | null;
  isPrivate: boolean;
  watchers: number;
}

type PlatformFilter = "all" | ProjectPlatform;

const fallbackImage = "/imgs/errorimage.webp";

const extractRepoName = (githubLink: string): string | null => {
  const match = githubLink.match(/github\.com\/([^/]+\/[^/]+)/);
  return match ? match[1] : null;
};

interface ExpressiveProjectCardProps {
  project: Project;
  categorySlug: string;
  ghData?: GithubRepoMeta;
  lang: Language;
  layout: "large" | "medium" | "wide";
}

const ExpressiveProjectCard: React.FC<ExpressiveProjectCardProps> = ({
  project,
  categorySlug,
  ghData,
  lang,
  layout,
}) => {
  const [imageError, setImageError] = useState(false);
  const t = translations[lang].projects;
  const detailHref =
    lang === "tr" ? `/tr/projects/${categorySlug}` : `/projects/${categorySlug}`;
  const isPrivate = ghData?.isPrivate ?? project.isPrivate;

  const isWide = layout === "wide";
  const stageAspect =
    layout === "large"
      ? "aspect-[16/10]"
      : layout === "wide"
      ? "aspect-[16/10] lg:aspect-auto lg:h-full"
      : "aspect-[16/11]";

  const secondaryAction = project.viewLink
    ? { href: project.viewLink, label: t.live }
    : project.githubLink && !isPrivate
    ? { href: project.githubLink, label: t.github }
    : null;

  const extraGithub =
    project.viewLink && project.githubLink && !isPrivate
      ? project.githubLink
      : null;

  return (
    <article
      className={`group h-full rounded-[28px] bg-md-surface-container hover:bg-md-surface-container-highest transition-colors duration-200 overflow-hidden flex ${
        isWide ? "flex-col lg:grid lg:grid-cols-12" : "flex-col"
      }`}
    >
      {/* High-contrast full-bleed pastel showcase top (exact m3.material.io anatomy) */}
      <Link
        href={detailHref}
        className={`relative block bg-md-showcase rounded-[24px] overflow-hidden p-4 sm:p-5 ${
          isWide ? "lg:col-span-6" : ""
        }`}
      >
        <span className="absolute top-3.5 right-3.5 z-10 px-3 py-1 rounded-full text-[11px] font-bold bg-md-showcase-pill text-md-showcase-pill-on">
          {t.filters[project.platform]}
        </span>

        <div
          className={`w-full ${stageAspect} rounded-[16px] overflow-hidden bg-md-showcase-card shadow-sm`}
        >
          <img
            src={imageError ? fallbackImage : project.imageUrl}
            alt={project.altText}
            loading="lazy"
            className="w-full h-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            onError={() => setImageError(true)}
          />
        </div>
      </Link>

      {/* Borderless dark/tonal card body */}
      <div
        className={`p-6 flex-1 flex flex-col ${
          isWide ? "lg:col-span-6 lg:p-8 justify-center" : ""
        }`}
      >
        <Link href={detailHref} className="inline-block">
          <h3 className="text-xl font-bold text-md-on-surface group-hover:text-md-primary transition-colors leading-snug">
            {project.title}
          </h3>
        </Link>

        {project.description && (
          <p className="mt-2 text-sm text-md-on-surface-variant leading-relaxed">
            {project.description}
          </p>
        )}

        {isWide && project.features.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {project.features.slice(0, 3).map((feat) => (
              <li
                key={feat}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-md-surface-container-high text-xs font-medium text-md-on-surface"
              >
                <Check className="w-3.5 h-3.5 text-md-primary" aria-hidden="true" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        )}

        {project.techStack && project.techStack.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-1 rounded-full text-xs font-medium bg-md-surface-container-high text-md-on-surface-variant"
              >
                {tech}
              </span>
            ))}
          </div>
        )}

        {ghData && (ghData.stars > 0 || ghData.forks > 0 || ghData.lastCommit) && (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-md-on-surface-variant">
            {ghData.stars > 0 && (
              <span className="inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5" aria-hidden="true" />
                {ghData.stars}
              </span>
            )}
            {ghData.forks > 0 && (
              <span className="inline-flex items-center gap-1">
                <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
                {ghData.forks}
              </span>
            )}
            {ghData.lastCommit && (
              <span>
                {t.lastCommit}: {ghData.lastCommit}
              </span>
            )}
          </div>
        )}

        {/* M3 Expressive Split Button Action Row */}
        <div className="mt-auto pt-5 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-[2px]">
            <Link
              href={detailHref}
              className={`inline-flex items-center gap-1.5 h-10 pl-4 pr-3.5 m3-shape-transition bg-md-primary-container text-md-on-primary-container hover:opacity-92 text-xs sm:text-sm font-medium ${
                secondaryAction
                  ? "rounded-l-full rounded-r-[6px] hover:rounded-full"
                  : "rounded-full pr-4"
              }`}
            >
              <span>{t.details}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>

            {secondaryAction && (
              <a
                href={secondaryAction.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-10 pl-3.5 pr-4 rounded-l-[6px] rounded-r-full hover:rounded-full m3-shape-transition bg-md-primary-container text-md-on-primary-container hover:opacity-92 text-xs sm:text-sm font-medium"
              >
                <span>{secondaryAction.label}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {project.playStoreLink && (
              <a
                href={project.playStoreLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-md-secondary-container text-md-on-secondary-container hover:opacity-90 text-xs font-medium transition-opacity"
              >
                <SiGoogleplay className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Google Play</span>
              </a>
            )}

            {extraGithub && (
              <a
                href={extraGithub}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center h-9 px-3.5 rounded-full bg-md-surface-container-high hover:bg-md-secondary-container text-md-on-surface text-xs font-medium transition-colors"
              >
                {t.github}
              </a>
            )}

            {isPrivate && (
              <span className="inline-flex items-center gap-1 h-9 px-3 rounded-full bg-md-surface-container-high text-xs font-medium text-md-on-surface-variant">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>{t.privateRepo}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

const ProjectsSection: React.FC<ProjectsSectionProps> = ({ lang = "en" }) => {
  const [filter, setFilter] = useState<PlatformFilter>("all");
  const [githubData, setGithubData] = useState<Record<string, GithubRepoMeta>>({});

  const t = translations[lang].projects;
  const projectsByCategory = useMemo(() => getProjectsByCategory(lang), [lang]);
  const categoryInfo = useMemo(() => getCategoryInfo(lang), [lang]);

  const allProjects = useMemo(
    () =>
      Object.entries(projectsByCategory).flatMap(([categoryKey, items]) =>
        items.map((project) => ({
          project,
          categorySlug: categoryInfo[categoryKey]?.slug || categoryKey.toLowerCase(),
        }))
      ),
    [projectsByCategory, categoryInfo]
  );

  useEffect(() => {
    const repoNames = allProjects
      .map(({ project }) =>
        project.githubLink ? extractRepoName(project.githubLink) : null
      )
      .filter((name): name is string => name !== null);

    if (repoNames.length === 0) return;

    let active = true;
    fetch(`/api/github?repos=${repoNames.join(",")}&lang=${lang}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setGithubData(data);
      })
      .catch(() => {
        // Keep static card info
      });

    return () => {
      active = false;
    };
  }, [allProjects, lang]);

  const displayedProjects =
    filter === "all"
      ? allProjects
      : allProjects.filter(({ project }) => project.platform === filter);

  const filterOptions: PlatformFilter[] = ["all", "mobile", "desktop", "web"];

  const getBentoConfig = (
    index: number,
    total: number
  ): { spanClass: string; layout: "large" | "medium" | "wide" } => {
    if (filter === "all" && total >= 6) {
      if (index < 2) return { spanClass: "md:col-span-3", layout: "large" };
      if (index < 5) return { spanClass: "md:col-span-2", layout: "medium" };
      return { spanClass: "md:col-span-6", layout: "wide" };
    }
    if (total === 1) return { spanClass: "md:col-span-6", layout: "wide" };
    if (total === 2) return { spanClass: "md:col-span-3", layout: "large" };
    return { spanClass: "md:col-span-2", layout: "medium" };
  };

  return (
    <section id="projects" className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="max-w-[1320px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-md-on-surface">
              {t.sectionTitle}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-md-on-surface-variant">
              {t.sectionSubtitle}
            </p>
          </div>

          {/* M3 Expressive Shape-Shifting Connected Button Group (Day | Week | Month style) */}
          <div
            role="group"
            aria-label={t.sectionTitle}
            className="inline-flex items-center gap-[3px] self-start md:self-auto"
          >
            {filterOptions.map((option, idx) => {
              const selected = filter === option;
              const isFirst = idx === 0;
              const isLast = idx === filterOptions.length - 1;
              const shapeClass = selected
                ? "rounded-full"
                : isFirst
                ? "rounded-l-full rounded-r-[10px]"
                : isLast
                ? "rounded-l-[10px] rounded-r-full"
                : "rounded-[10px]";

              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 h-10 px-4 sm:px-5 text-sm font-medium m3-shape-transition cursor-pointer ${shapeClass} ${
                    selected
                      ? "bg-md-showcase-pill-active text-md-showcase-pill-active-on"
                      : "bg-md-showcase-pill text-md-showcase-pill-on hover:opacity-90"
                  }`}
                >
                  {selected && <Check className="w-4 h-4" aria-hidden="true" />}
                  <span>{t.filters[option]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2 + 3 + Wide Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {displayedProjects.map(({ project, categorySlug }, index) => {
            const repoName = project.githubLink
              ? extractRepoName(project.githubLink)
              : null;
            const { spanClass, layout } = getBentoConfig(
              index,
              displayedProjects.length
            );

            return (
              <div key={`${categorySlug}-${project.title}`} className={spanClass}>
                <ExpressiveProjectCard
                  project={project}
                  categorySlug={categorySlug}
                  ghData={repoName ? githubData[repoName] : undefined}
                  lang={lang}
                  layout={layout}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;
