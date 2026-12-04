import type { Metadata } from "next";
import ContactPageClient from "@/app/components/contact/ContactPageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "İletişim - Kerem Kuyucu",
  description:
    "Benimle iletişime geçin. Proje fikirleri, iş birliği teklifleri veya sadece merhaba demek için mesaj gönderin.",
  lang: "tr",
  enPath: "/contact",
  trPath: "/tr/contact",
  type: "website",
});

export default function TurkishContactPage() {
  return <ContactPageClient lang="tr" />;
}
