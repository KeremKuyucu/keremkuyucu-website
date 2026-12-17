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

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 1.0,
      alternates: homeAlternates,
    },
    {
      url: `${baseUrl}/tr`,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 1.0,
      alternates: homeAlternates,
    },
    {
      url: `${baseUrl}/auth`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const projectSlugs = Object.values(categoryInfoEN).map((cat) => cat.slug);
  const projectRoutes: MetadataRoute.Sitemap = projectSlugs.flatMap((slug) => {
    const alternates = {
      languages: buildEnTrLanguageAlternates(
        `/projects/${slug}`,
        `/tr/projects/${slug}`
      ),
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
