import type { Metadata } from "next";
import AboutPageClient from "@/app/components/about/AboutPageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "About - Kerem Kuyucu",
  description:
    "Learn more about Kerem Kuyucu, software development journey, skills, education, and certificates.",
  lang: "en",
  enPath: "/about",
  trPath: "/tr/about",
  type: "profile",
});

export default function AboutPage() {
  return <AboutPageClient lang="en" />;
}
