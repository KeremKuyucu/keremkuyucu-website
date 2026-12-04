import type { Metadata } from "next";
import HomePageClient from "@/app/components/home/HomePageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "Kerem Kuyucu - Full-Stack & Mobil Geliştirici",
  description:
    "Merhaba, ben Kerem. Modern teknolojilerle açık kaynaklı projeler, mobil ve web uygulamaları geliştiriyorum.",
  lang: "tr",
  enPath: "/",
  trPath: "/tr",
  type: "website",
});

export default function TurkishHome() {
  return <HomePageClient lang="tr" />;
}
