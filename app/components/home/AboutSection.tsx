"use client";

import React, { useState } from "react";
import {
  Award,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GraduationCap,
} from "lucide-react";
import { translations, Language } from "@/app/data/translations";
import { skills } from "@/app/data/skills";
import { ScallopedBadge } from "@/app/components/layout/M3Shapes";

interface AboutSectionProps {
  lang?: Language;
}

const AboutSection: React.FC<AboutSectionProps> = ({ lang = "en" }) => {
  const [showAllCertificates, setShowAllCertificates] = useState(false);
  const t = translations[lang].about;

  const visibleCertificates = showAllCertificates
    ? t.certificatesList
    : t.certificatesList.slice(0, 4);

  return (
    <section id="about" className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="max-w-[1320px] mx-auto">
        <div className="mb-6">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-md-on-surface">
            {t.sectionTitle}
          </h2>
        </div>

        {/* Top Bento Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Bio + Education (Borderless M3 Filled Surface) */}
          <div className="lg:col-span-7 rounded-[28px] bg-md-surface-container p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-base sm:text-lg text-md-on-surface leading-relaxed">
                {t.bio}
              </p>
            </div>

            <div className="mt-7">
              <div className="flex items-center gap-2 mb-4">
                <GraduationCap className="w-5 h-5 text-md-primary" aria-hidden="true" />
                <h3 className="text-base font-bold text-md-on-surface">
                  {t.educationTitle}
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {t.educationList.map((edu) => (
                  <div
                    key={edu.school}
                    className="rounded-[20px] bg-md-surface-container-high p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-bold text-md-on-surface text-sm sm:text-base">
                        {edu.school}
                      </h4>
                      <span className="px-2.5 py-0.5 rounded-full bg-md-surface-container text-xs font-medium text-md-on-surface-variant">
                        {edu.period}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-md-on-surface-variant">
                      <span>{edu.department}</span>
                      {edu.current && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-md-primary-container text-md-on-primary-container">
                          {t.currentBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm text-md-on-surface-variant/90 leading-relaxed">
                      {edu.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Recognition Highlight + Icon Tech Stack */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Expressive Recognition Surface */}
            <div className="rounded-[28px] bg-md-primary-container text-md-on-primary-container p-6 sm:p-7 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                  {t.achievementLabel}
                </p>
                <p className="mt-1 text-2xl font-bold leading-snug">
                  {t.achievementValue}
                </p>
              </div>

              <ScallopedBadge className="w-16 h-16 text-md-primary">
                <Award className="w-7 h-7 text-md-on-primary" aria-hidden="true" />
              </ScallopedBadge>
            </div>

            {/* Tech Stack Chips with Brand Icons */}
            <div className="flex-1 rounded-[28px] bg-md-surface-container p-6 sm:p-7">
              <h3 className="text-base font-bold text-md-on-surface mb-4">
                {t.skillsTitle}
              </h3>

              <div className="flex flex-wrap gap-2">
                {skills.map(({ name, icon: Icon }) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-md-surface-container-high hover:bg-md-secondary-container text-md-on-surface hover:text-md-on-secondary-container text-sm font-medium transition-colors"
                  >
                    <Icon className="w-4 h-4 text-md-primary shrink-0" aria-hidden="true" />
                    <span>{name}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bento Card: Deneyap Certificates (4 visible + expandable to 10) */}
        <div className="mt-4 rounded-[28px] bg-md-surface-container p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-bold text-md-on-surface">
                {t.certificatesTitle}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-md-secondary-container text-md-on-secondary-container text-xs font-bold">
                {t.certificatesList.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowAllCertificates((prev) => !prev)}
              aria-expanded={showAllCertificates}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-md-secondary-container text-md-on-secondary-container hover:opacity-90 text-xs sm:text-sm font-medium transition-opacity cursor-pointer"
            >
              <span>
                {showAllCertificates ? t.hideCertificates : t.showCertificates}
              </span>
              {showAllCertificates ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {visibleCertificates.map((cert) => (
              <a
                key={cert.link}
                href={cert.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-[20px] bg-md-surface-container-high hover:bg-md-surface-container-highest p-4 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-md-on-surface group-hover:text-md-primary transition-colors truncate">
                    {cert.title}
                  </p>
                  <p className="mt-0.5 text-xs text-md-on-surface-variant">
                    {cert.issuedBy} · {t.verifyCertificate}
                  </p>
                </div>
                <ExternalLink
                  className="w-4 h-4 text-md-on-surface-variant group-hover:text-md-primary shrink-0 transition-colors"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
