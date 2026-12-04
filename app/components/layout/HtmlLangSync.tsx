"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getHtmlLangForPath } from "@/lib/seo";

/**
 * Synchronizes `<html lang="...">` on initial mount and client-side route transitions
 * without forcing dynamic SSR on statically generated routes.
 */
export default function HtmlLangSync() {
  const pathname = usePathname();

  useEffect(() => {
    const nextLang = getHtmlLangForPath(pathname);
    if (document.documentElement.lang !== nextLang) {
      document.documentElement.lang = nextLang;
    }
  }, [pathname]);

  return null;
}
