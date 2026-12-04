import type { Metadata } from "next";
import AboutPageClient from "@/app/components/about/AboutPageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "Hakkımda - Kerem Kuyucu",
  description:
    "Kerem Kuyucu hakkında bilgi edinin. Yazılım geliştirme serüveni, yetenekler, eğitim geçmişi ve sertifikalar.",
  lang: "tr",
  enPath: "/about",
  trPath: "/tr/about",
  type: "profile",
});

export default function TurkishAboutPage() {
  return <AboutPageClient lang="tr" />;
}
