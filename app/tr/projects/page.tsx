import type { Metadata } from "next";
import ProjectsPageClient from "@/app/components/projects/ProjectsPageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "Projeler - Kerem Kuyucu",
  description:
    "Geliştirdiğim tüm projeler. Mobil uygulamalar, web servisleri, masaüstü uygulamaları ve açık kaynak yazılımlar.",
  lang: "tr",
  enPath: "/projects",
  trPath: "/tr/projects",
  type: "website",
});

export default function TurkishProjectsPage() {
  return <ProjectsPageClient lang="tr" />;
}
