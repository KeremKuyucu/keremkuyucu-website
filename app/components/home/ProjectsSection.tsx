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

interface ProjectCardItemProps {
  project: Project;
  categorySlug: string;
  ghData?: GithubRepoMeta;
  lang: Language;
}

const ProjectCardItem: React.FC<ProjectCardItemProps> = ({
  project,
  categorySlug,
  ghData,
  lang,
}) => {
  const [imageError, setImageError] = useState(false);
  const t = translations[lang].projects;
  const detailHref =
    lang === "tr" ? `/tr/projects/${categorySlug}` : `/projects/${categorySlug}`;
  const isPrivate = ghData?.isPrivate ?? project.isPrivate;

  return (
    <article className="group flex flex-col h-full rounded-[24px] bg-md-surface-container-low border border-md-outline-variant/80 overflow-hidden hover:bg-md-surface-container transition-colors">
      <Link href={detailHref} className="block p-3 pb-0">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] bg-md-surface-container-high border border-md-outline-variant/50">
          <img
            src={imageError ? fallbackImage : project.imageUrl}
            alt={project.altText}
            loading="lazy"
            className="w-full h-full object-cover object-top"
            onError={() => setImageError(true)}
          />
        </div>
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <Link href={detailHref} className="hover:text-md-primary transition-colors">
            <h3 className="text-lg font-bold text-md-on-surface leading-snug">
              {project.title}
            </h3>
          </Link>

          <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-md-surface-container-high text-md-on-surface-variant">
            {t.filters[project.platform]}
          </span>
        </div>

        {project.description && (
          <p className="mt-2 text-sm text-md-on-surface-variant leading-relaxed">
            {project.description}
          </p>
        )}

        {project.techStack && project.techStack.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-md-surface-container-high text-md-on-surface-variant"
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

        <div className="mt-auto pt-5 flex flex-wrap items-center justify-between gap-2">
          <Link
            href={detailHref}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-md-primary-container text-md-on-primary-container text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <span>{t.details}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          <div className="flex items-center gap-1">
            {project.githubLink && !isPrivate && (
              <a
                href={project.githubLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs sm:text-sm font-medium text-md-on-surface-variant hover:text-md-on-surface hover:bg-md-surface-container-high transition-colors"
              >
                <span>{t.github}</span>
              </a>
            )}
            {project.viewLink && (
              <a
                href={project.viewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs sm:text-sm font-medium text-md-primary hover:bg-md-primary/10 transition-colors"
              >
                <span>{t.live}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
            {isPrivate && (
              <span className="inline-flex items-center gap-1 h-9 px-3 rounded-full text-xs font-medium text-md-on-surface-variant">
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
        // Ignore transient GitHub API errors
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

  return (
    <section id="projects" className="py-10 sm:py-14 border-t border-md-outline-variant/60">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-md-on-surface">
              {t.sectionTitle}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-md-on-surface-variant">
              {t.sectionSubtitle}
            </p>
          </div>

          <div
            role="group"
            aria-label={t.sectionTitle}
            className="flex flex-wrap items-center gap-2"
          >
            {filterOptions.map((option) => {
              const selected = filter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                    selected
                      ? "bg-md-secondary-container text-md-on-secondary-container border-transparent"
                      : "bg-transparent text-md-on-surface-variant border-md-outline-variant hover:bg-md-surface-container"
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{t.filters[option]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {displayedProjects.map(({ project, categorySlug }) => {
            const repoName = project.githubLink
              ? extractRepoName(project.githubLink)
              : null;
            return (
              <ProjectCardItem
                key={`${categorySlug}-${project.title}`}
                project={project}
                categorySlug={categorySlug}
                ghData={repoName ? githubData[repoName] : undefined}
                lang={lang}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;
