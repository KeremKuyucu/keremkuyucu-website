"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor } from "lucide-react";
import { translations, Language } from "@/app/data/translations";

interface NavbarProps {
  showLangSwitcher?: boolean;
}

const Navbar: React.FC<NavbarProps> = ({ showLangSwitcher = true }) => {
  const pathname = usePathname() || "/";
  const isTr = pathname === "/tr" || pathname.startsWith("/tr/");
  const lang: Language = isTr ? "tr" : "en";
  const t = translations[lang].nav;
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const themeOptions = [
    { id: "light", icon: Sun, label: isTr ? "Açık tema" : "Light theme" },
    { id: "system", icon: Monitor, label: isTr ? "Sistem teması" : "System theme" },
    { id: "dark", icon: Moon, label: isTr ? "Koyu tema" : "Dark theme" },
  ] as const;

  const homePath = isTr ? "/tr" : "/";
  const isHomePage = pathname === "/" || pathname === "/tr";

  const navLinks = [
    { href: isHomePage ? "#projects" : `${homePath}#projects`, label: t.projects },
    { href: isHomePage ? "#about" : `${homePath}#about`, label: t.about },
    { href: isHomePage ? "#contact" : `${homePath}#contact`, label: t.contact },
  ];

  const getLanguageHref = (targetLang: "en" | "tr") => {
    if (targetLang === "tr") {
      if (pathname.startsWith("/tr")) return pathname;
      return pathname === "/" ? "/tr" : `/tr${pathname}`;
    }
    if (!pathname.startsWith("/tr")) return pathname;
    const stripped = pathname.replace(/^\/tr(\/|$)/, "/");
    return stripped || "/";
  };

  const enHref = getLanguageHref("en");
  const trHref = getLanguageHref("tr");

  return (
    <header className="sticky top-0 z-40 h-16 bg-md-surface/95 backdrop-blur-sm border-b border-md-outline-variant/70">
      <div className="max-w-5xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        <Link
          href={homePath}
          className="text-base sm:text-lg font-bold tracking-tight text-md-on-surface hover:text-md-primary transition-colors"
        >
          Kerem Kuyucu
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <nav aria-label={isTr ? "Ana gezinme" : "Primary navigation"} className="hidden sm:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3.5 py-2 rounded-full text-sm font-medium text-md-on-surface-variant hover:text-md-on-surface hover:bg-md-surface-container transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {showLangSwitcher && (
              <div
                role="group"
                aria-label={isTr ? "Dil seçimi" : "Language switcher"}
                className="inline-flex rounded-full border border-md-outline-variant overflow-hidden text-xs font-medium"
              >
                <Link
                  href={enHref}
                  aria-label="English"
                  aria-current={!isTr ? "true" : undefined}
                  className={`px-2.5 py-1.5 transition-colors ${
                    !isTr
                      ? "bg-md-secondary-container text-md-on-secondary-container"
                      : "text-md-on-surface-variant hover:bg-md-surface-container"
                  }`}
                >
                  EN
                </Link>
                <Link
                  href={trHref}
                  aria-label="Türkçe"
                  aria-current={isTr ? "true" : undefined}
                  className={`px-2.5 py-1.5 border-l border-md-outline-variant transition-colors ${
                    isTr
                      ? "bg-md-secondary-container text-md-on-secondary-container"
                      : "text-md-on-surface-variant hover:bg-md-surface-container"
                  }`}
                >
                  TR
                </Link>
              </div>
            )}

            <div
              role="group"
              aria-label={isTr ? "Tema seçimi" : "Theme switcher"}
              className="inline-flex rounded-full border border-md-outline-variant overflow-hidden"
            >
              {themeOptions.map(({ id, icon: Icon, label }, idx) => {
                const active = mounted && theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTheme(id)}
                    aria-label={label}
                    aria-pressed={active}
                    title={label}
                    className={`p-1.5 cursor-pointer transition-colors ${
                      idx > 0 ? "border-l border-md-outline-variant" : ""
                    } ${
                      active
                        ? "bg-md-secondary-container text-md-on-secondary-container"
                        : "text-md-on-surface-variant hover:bg-md-surface-container"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
