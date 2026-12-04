import type { MetadataRoute } from "next";
import { categoryInfoEN } from "@/app/data/projects";
import {
  SITE_URL,
  CANONICAL_AUTH_LANGS,
  AUTH_PAGE_SLUGS,
  buildEnTrLanguageAlternates,
  buildAuthLanguageAlternates,
} from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_URL;
  const currentDate = new Date();

  const homeAlternates = { languages: buildEnTrLanguageAlternates("/", "/tr") };
  const aboutAlternates = { languages: buildEnTrLanguageAlternates("/about", "/tr/about") };
  const projectsAlternates = { languages: buildEnTrLanguageAlternates("/projects", "/tr/projects") };
  const contactAlternates = { languages: buildEnTrLanguageAlternates("/contact", "/tr/contact") };

  // Ana statik sayfalar (İngilizce & Türkçe)
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 1.0,
      alternates: homeAlternates,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: aboutAlternates,
    },
    {
      url: `${baseUrl}/projects`,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: projectsAlternates,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
      alternates: contactAlternates,
    },
    {
      url: `${baseUrl}/auth`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tr`,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 1.0,
      alternates: homeAlternates,
    },
    {
      url: `${baseUrl}/tr/about`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: aboutAlternates,
    },
    {
      url: `${baseUrl}/tr/projects`,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: projectsAlternates,
    },
    {
      url: `${baseUrl}/tr/contact`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.7,
      alternates: contactAlternates,
    },
  ];

  // Dinamik proje detay sayfaları (İngilizce ve Türkçe)
  const projectSlugs = Object.values(categoryInfoEN).map((cat) => cat.slug);
  const projectRoutes: MetadataRoute.Sitemap = projectSlugs.flatMap((slug) => {
    const alternates = {
      languages: buildEnTrLanguageAlternates(`/projects/${slug}`, `/tr/projects/${slug}`),
    };
    return [
      {
        url: `${baseUrl}/projects/${slug}`,
        lastModified: currentDate,
        changeFrequency: "monthly",
        priority: 0.8,
        alternates,
      },
      {
        url: `${baseUrl}/tr/projects/${slug}`,
        lastModified: currentDate,
        changeFrequency: "monthly",
        priority: 0.8,
        alternates,
      },
    ];
  });

  // Kimlik doğrulama ve yasal politika sayfaları (kanonik 3 harfli dil kodları)
  const authRoutes: MetadataRoute.Sitemap = AUTH_PAGE_SLUGS.flatMap((page) => {
    const alternates = {
      languages: buildAuthLanguageAlternates(page),
    };
    return CANONICAL_AUTH_LANGS.map((lang) => ({
      url: `${baseUrl}/auth/${lang}/${page}`,
      lastModified: currentDate,
      changeFrequency: "yearly",
      priority: 0.5,
      alternates,
    }));
  });

  return [...staticRoutes, ...projectRoutes, ...authRoutes];
}
