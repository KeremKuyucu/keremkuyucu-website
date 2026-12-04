import type { Metadata } from "next";
import ContactPageClient from "@/app/components/contact/ContactPageClient";
import { buildLocalizedPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildLocalizedPageMetadata({
  title: "Contact - Kerem Kuyucu",
  description:
    "Get in touch with me. Send a message for project ideas, collaboration proposals, or just to say hello.",
  lang: "en",
  enPath: "/contact",
  trPath: "/tr/contact",
  type: "website",
});

export default function ContactPage() {
  return <ContactPageClient lang="en" />;
}
