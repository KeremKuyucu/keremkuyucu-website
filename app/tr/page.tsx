import type { Metadata } from "next";
import HomePageClient from "@/app/components/home/HomePageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "Kerem Kuyucu — Yazılım Geliştirici ve Mühendislik Öğrencisi",
  description:
    "Bilecik Şeyh Edebali Üniversitesi Elektrik-Elektronik Mühendisliği öğrencisi. Flutter, C++ ve Next.js ile mobil, masaüstü ve web yazılımları geliştiriyorum.",
  lang: "tr",
  enPath: "/",
  trPath: "/tr",
  type: "website",
});

export default function TurkishHome() {
  return <HomePageClient lang="tr" />;
}
