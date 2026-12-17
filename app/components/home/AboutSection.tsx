"use client";

import React, { useState } from "react";
import { Award, ChevronDown, ChevronUp, ExternalLink, GraduationCap } from "lucide-react";
import { translations, Language } from "@/app/data/translations";
import { skills } from "@/app/data/skills";

interface AboutSectionProps {
  lang?: Language;
}

const AboutSection: React.FC<AboutSectionProps> = ({ lang = "en" }) => {
  const [showCertificates, setShowCertificates] = useState(false);
  const t = translations[lang].about;

  return (
    <section id="about" className="py-10 sm:py-14 border-t border-md-outline-variant/60">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-md-on-surface">
            {t.sectionTitle}
          </h2>
          <p className="mt-3 text-base text-md-on-surface-variant leading-relaxed">
            {t.bio}
          </p>

          <div className="mt-5 inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-md-primary-container text-md-on-primary-container text-sm font-medium">
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {t.achievementLabel}: {t.achievementValue}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Education M3 List Card */}
          <div className="lg:col-span-3 rounded-[24px] bg-md-surface-container-low border border-md-outline-variant/80 p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <GraduationCap className="w-5 h-5 text-md-primary" aria-hidden="true" />
              <h3 className="text-base font-bold text-md-on-surface">
                {t.educationTitle}
              </h3>
            </div>

            <div className="divide-y divide-md-outline-variant/60">
              {t.educationList.map((edu) => (
                <div key={edu.school} className="py-4 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-md-on-surface text-sm sm:text-base">
                      {edu.school}
                    </h4>
                    <span className="text-xs font-medium text-md-on-surface-variant">
                      {edu.period}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-md-on-surface-variant">
                    <span>{edu.department}</span>
                    {edu.current && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-md-tertiary-container text-md-on-tertiary-container">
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

          {/* Stack & Certificates Column */}
          <div className="lg:col-span-2 flex flex-col gap-5">
            <div className="rounded-[24px] bg-md-surface-container-low border border-md-outline-variant/80 p-5 sm:p-6">
              <h3 className="text-base font-bold text-md-on-surface mb-4">
                {t.skillsTitle}
              </h3>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill.name}
                    className="inline-flex items-center h-8 px-3 rounded-lg border border-md-outline-variant bg-md-surface-container-lowest text-xs sm:text-sm font-medium text-md-on-surface"
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-[24px] bg-md-surface-container-low border border-md-outline-variant/80 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-md-on-surface">
                  {t.certificatesTitle}
                </h3>
                <span className="text-xs font-medium text-md-on-surface-variant">
                  {t.certificatesList.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowCertificates((prev) => !prev)}
                aria-expanded={showCertificates}
                className="mt-4 w-full inline-flex items-center justify-between h-10 px-4 rounded-full bg-md-secondary-container text-md-on-secondary-container text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>
                  {showCertificates ? t.hideCertificates : t.showCertificates}
                </span>
                {showCertificates ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              {showCertificates && (
                <ul className="mt-4 divide-y divide-md-outline-variant/60">
                  {t.certificatesList.map((cert) => (
                    <li key={cert.link}>
                      <a
                        href={cert.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 flex items-center justify-between gap-3 text-sm text-md-on-surface hover:text-md-primary transition-colors"
                      >
                        <span>{cert.title}</span>
                        <span className="inline-flex items-center gap-1 text-xs text-md-on-surface-variant shrink-0">
                          <span>{t.verifyCertificate}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
