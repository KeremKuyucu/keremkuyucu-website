"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock,
  ExternalLink,
  GitFork,
  Lock,
  Maximize2,
  Star,
  X,
} from "lucide-react";
import Navbar from "@/app/components/layout/Navbar";
import FooterComponent from "@/app/components/layout/Footer";
import { Project, CategoryInfo } from "@/app/types";
import { translations, Language } from "@/app/data/translations";

const fallbackImage = "/imgs/errorimage.webp";

interface ProjectDetailClientProps {
  categoryKey: string;
  categoryInfo: CategoryInfo;
  projects: Project[];
  lang?: Language;
}

interface GithubData {
  [key: string]: {
    lastCommit: string;
    isArchived: boolean;
    stars: number;
    forks: number;
    language: string | null;
    isPrivate: boolean;
    watchers: number;
  };
}

interface LightboxImage {
  src: string;
  alt: string;
  title: string;
}

const extractRepoName = (githubLink: string): string | null => {
  const match = githubLink.match(/github\.com\/([^/]+\/[^/]+)/);
  return match ? match[1] : null;
};

const ProjectDetailClient: React.FC<ProjectDetailClientProps> = ({
  categoryKey,
  categoryInfo: info,
  projects,
  lang = "en",
}) => {
  const [githubData, setGithubData] = useState<GithubData>({});
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);
  const t = translations[lang].projects;

  useEffect(() => {
    if (!lightbox) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightbox]);

  useEffect(() => {
    const repoNames = projects
      .map((p) => (p.githubLink ? extractRepoName(p.githubLink) : null))
      .filter((name): name is string => name !== null);
    if (repoNames.length === 0) return;

    let active = true;
    fetch(`/api/github?repos=${repoNames.join(",")}&lang=${lang}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setGithubData(data);
      })
      .catch(() => {
        // Keep static fallback
      });

    return () => {
      active = false;
    };
  }, [projects, lang]);

  const getGhData = (githubLink?: string) => {
    if (!githubLink) return null;
    const repo = extractRepoName(githubLink);
    return repo ? githubData[repo] || null : null;
  };

  const backHref = lang === "tr" ? "/tr#projects" : "/#projects";

  return (
    <div className="min-h-screen flex flex-col bg-md-surface text-md-on-surface">
      <Navbar />

      <main className="flex-1 py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-md-surface-container-low border border-md-outline-variant/80 text-sm font-medium text-md-on-surface-variant hover:text-md-on-surface hover:bg-md-surface-container transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.backToHome}</span>
          </Link>

          <header className="max-w-3xl mb-10">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-md-on-surface">
              {info.name}
            </h1>
            <p className="mt-2.5 text-base sm:text-lg text-md-on-surface-variant leading-relaxed">
              {info.description}
            </p>
          </header>

          <div className="space-y-8">
            {projects.map((project, index) => {
              const ghData = getGhData(project.githubLink);
              const isPrivate = ghData?.isPrivate ?? project.isPrivate;
              const resolvedSrc = imageErrors[index] ? fallbackImage : project.imageUrl;

              return (
                <article
                  key={`${categoryKey}-${project.title}`}
                  className="rounded-[28px] bg-md-surface-container-low border border-md-outline-variant/80 overflow-hidden"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {/* Screenshot Column */}
                    <div className="lg:col-span-6 p-4 sm:p-6 bg-md-surface-container border-b lg:border-b-0 lg:border-r border-md-outline-variant/60 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            src: resolvedSrc,
                            alt: project.altText,
                            title: project.title,
                          })
                        }
                        aria-label={`${project.title} — ${t.zoom}`}
                        className="group relative w-full cursor-zoom-in rounded-[16px] overflow-hidden border border-md-outline-variant/60 bg-md-surface-container-lowest focus:outline-none focus-visible:ring-2 focus-visible:ring-md-primary"
                      >
                        <img
                          src={resolvedSrc}
                          alt={project.altText}
                          className="w-full h-auto max-h-[420px] object-contain"
                          onError={() =>
                            setImageErrors((prev) => ({ ...prev, [index]: true }))
                          }
                        />
                        <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-md-surface/90 border border-md-outline-variant text-xs font-medium text-md-on-surface">
                          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.zoom}</span>
                        </span>
                      </button>
                    </div>

                    {/* Content Column */}
                    <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-2xl font-bold text-md-on-surface">
                          {project.title}
                        </h2>
                        <span className="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium bg-md-surface-container-high text-md-on-surface-variant">
                          {t.filters[project.platform]}
                        </span>
                      </div>

                      {project.description && (
                        <p className="mt-3 text-sm sm:text-base text-md-on-surface leading-relaxed">
                          {project.description}
                        </p>
                      )}

                      {project.longDescription && (
                        <p className="mt-3 text-sm text-md-on-surface-variant leading-relaxed">
                          {project.longDescription}
                        </p>
                      )}

                      {project.techStack && project.techStack.length > 0 && (
                        <div className="mt-5 flex flex-wrap gap-1.5">
                          {project.techStack.map((tech) => (
                            <span
                              key={tech}
                              className="px-3 py-1 rounded-lg text-xs font-medium bg-md-surface-container-high text-md-on-surface-variant"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}

                      {project.features.length > 0 && (
                        <div className="mt-6">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-md-on-surface-variant mb-2.5">
                            {t.featuresTitle}
                          </h3>
                          <ul className="space-y-1.5">
                            {project.features.map((feature) => (
                              <li
                                key={feature}
                                className="flex items-start gap-2 text-sm text-md-on-surface"
                              >
                                <Check
                                  className="w-4 h-4 text-md-primary shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{feature}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {ghData &&
                        (ghData.stars > 0 ||
                          ghData.forks > 0 ||
                          ghData.lastCommit) && (
                          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-md-on-surface-variant">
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
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                {t.lastCommit}: {ghData.lastCommit}
                              </span>
                            )}
                          </div>
                        )}

                      <div className="mt-auto pt-6 flex flex-wrap items-center gap-2.5">
                        {project.viewLink && (
                          <a
                            href={project.viewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-md-primary text-md-on-primary text-sm font-medium hover:opacity-92 transition-opacity"
                          >
                            <span>{t.viewProject}</span>
                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          </a>
                        )}

                        {project.githubLink && !isPrivate && (
                          <a
                            href={project.githubLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-md-secondary-container text-md-on-secondary-container text-sm font-medium hover:opacity-90 transition-opacity"
                          >
                            <span>{t.github}</span>
                            <ExternalLink className="w-4 h-4" aria-hidden="true" />
                          </a>
                        )}

                        {isPrivate && (
                          <span className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-md-outline-variant text-sm text-md-on-surface-variant">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.privateRepo}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </main>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/80 cursor-zoom-out"
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label={t.close}
            className="fixed top-5 right-5 z-50 inline-flex items-center justify-center w-10 h-10 rounded-full bg-md-surface-container-high text-md-on-surface border border-md-outline-variant hover:bg-md-surface-container-highest transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full flex flex-col items-center cursor-default"
          >
            <img
              src={lightbox.src}
              alt={lightbox.alt}
              className="max-h-[82vh] w-auto max-w-full object-contain rounded-[20px] bg-md-surface-container-lowest border border-md-outline-variant"
            />
            <p className="mt-3 text-sm font-medium text-white">
              {lightbox.title}
            </p>
          </div>
        </div>
      )}

      <FooterComponent />
    </div>
  );
};

export default ProjectDetailClient;
