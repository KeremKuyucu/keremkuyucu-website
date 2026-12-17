import React from "react";
import { ArrowDown, ArrowUpRight, Mail } from "lucide-react";
import { translations, Language } from "@/app/data/translations";
import DiscordStatusBadge from "@/app/components/DiscordStatusBadge";

interface HeroSectionProps {
  lang?: Language;
}

const HeroSection: React.FC<HeroSectionProps> = ({ lang = "en" }) => {
  const t = translations[lang].hero;

  return (
    <section id="top" className="pt-12 pb-10 sm:pt-20 sm:pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl">
          <DiscordStatusBadge lang={lang} className="mb-6" />

          <h1 className="text-4xl sm:text-5xl md:text-[3.5rem] font-bold tracking-tight text-md-on-surface leading-[1.1]">
            {t.name}
          </h1>

          <p className="mt-3 text-base sm:text-lg font-medium text-md-primary">
            {t.role}
          </p>

          <p className="mt-5 text-base sm:text-lg text-md-on-surface-variant leading-relaxed">
            {t.summary}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#projects"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-md-primary text-md-on-primary text-sm font-medium hover:opacity-92 transition-opacity"
            >
              <span>{t.primaryCta}</span>
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </a>

            <a
              href="#contact"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-md-secondary-container text-md-on-secondary-container text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span>{t.contactCta}</span>
            </a>

            <a
              href="https://github.com/KeremKuyucu"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full border border-md-outline text-md-on-surface text-sm font-medium hover:bg-md-surface-container transition-colors"
            >
              <span>{t.githubCta}</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
