import type { Metadata } from "next";
import HomePageClient from "@/app/components/home/HomePageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "Kerem Kuyucu - Full-Stack & Mobile Developer",
  description:
    "Hello, I'm Kerem. Continuously improving by building hobby projects with modern technologies.",
  lang: "en",
  enPath: "/",
  trPath: "/tr",
  type: "website",
});

export default function Home() {
  return <HomePageClient lang="en" />;
}
