import type { Metadata } from "next";
import ProjectsPageClient from "@/app/components/projects/ProjectsPageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "Projects - Kerem Kuyucu",
  description:
    "Explore all my projects including mobile applications, web services, desktop tools, and open-source software.",
  lang: "en",
  enPath: "/projects",
  trPath: "/tr/projects",
  type: "website",
});

export default function ProjectsPage() {
  return <ProjectsPageClient lang="en" />;
}
