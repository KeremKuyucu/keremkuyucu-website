"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ArrowUp, Code2 } from "lucide-react";
import { translations, Language } from "@/app/data/translations";

export const CONTACT_EMAIL = "contact@keremkuyucu.com.tr";

export const socialLinks = [
  {
    id: "email",
    href: `mailto:${CONTACT_EMAIL}`,
    label: "Email",
    handle: CONTACT_EMAIL,
    isMailto: true,
  },
  {
    id: "github",
    href: "https://github.com/KeremKuyucu",
    label: "GitHub",
    handle: "@KeremKuyucu",
  },
  {
    id: "linkedin",
    href: "https://www.linkedin.com/in/kerem-kuyucu/",
    label: "LinkedIn",
    handle: "in/kerem-kuyucu",
  },
  {
    id: "discord",
    href: "https://discord.com/users/483678328646270996",
    label: "Discord",
    handle: "keremkuyucu",
  },
  {
    id: "signal",
    href: "https://signal.me/#eu/ARcpLe2E-_qPXnH6-I26hgbYj_Qco2bpvsoBu7Be67wvl5fAzPxLWIMrJulQBptb",
    label: "Signal",
    handle: "signal.me",
  },
] as const;

const FooterComponent: React.FC = () => {
  const pathname = usePathname() || "/";
  const isTr = pathname === "/tr" || pathname.startsWith("/tr/");
  const lang: Language = isTr ? "tr" : "en";
  const t = translations[lang].footer;
  const currentYear = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="border-t border-md-outline-variant/70 bg-md-surface-container-low">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-md-on-surface-variant">
        <p>© {currentYear} Kerem Kuyucu</p>

        <div className="flex items-center gap-2">
          <a
            href="https://github.com/KeremKuyucu/keremkuyucu-website"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-md-surface-container text-md-on-surface-variant hover:text-md-on-surface transition-colors"
          >
            <Code2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.sourceCode}</span>
          </a>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label={t.backToTop}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-md-outline-variant hover:bg-md-surface-container text-md-on-surface-variant hover:text-md-on-surface transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" aria-hidden="true" />
            <span>{t.backToTop}</span>
          </button>
        </div>
      </div>
    </footer>
  );
};

export default FooterComponent;
