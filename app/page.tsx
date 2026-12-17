import type { Metadata } from "next";
import HomePageClient from "@/app/components/home/HomePageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "Kerem Kuyucu — Software Developer & Engineering Student",
  description:
    "Electrical & Electronics Engineering student building mobile, desktop, and web software with Flutter, C++, and Next.js.",
  lang: "en",
  enPath: "/",
  trPath: "/tr",
  type: "website",
});

export default function Home() {
  return <HomePageClient lang="en" />;
}
