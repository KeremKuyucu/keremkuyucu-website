import { Project, CategoryInfo } from "../types";
import { Language } from "./translations";

export const categoryInfoEN: { [key: string]: CategoryInfo } = {
  GeoGame: {
    name: "GeoGame",
    slug: "geogame",
    description: "Cross-platform geography quiz game built with Flutter and Supabase.",
  },
  CopilotButton: {
    name: "Copilot Button",
    slug: "copilot-button",
    description: "C++20 Win32 utility that remaps the Windows Copilot key to mic and media controls.",
  },
  OkeyDefteri: {
    name: "Okey Defteri",
    slug: "okey-defteri",
    description: "Mobile score tracker and tile calculator for Okey 101.",
  },
  DiscordStorage: {
    name: "DiscordStorage",
    slug: "discordstorage",
    description: "Chunked file storage client and zero-database web sharing module over Discord.",
  },
  EglYillik: {
    name: "EGL Yıllık",
    slug: "eglyillik",
    description: "Digital graduation yearbook web application with role-based access control.",
  },
};

export const categoryInfoTR: { [key: string]: CategoryInfo } = {
  GeoGame: {
    name: "GeoGame",
    slug: "geogame",
    description: "Flutter ve Supabase ile geliştirilmiş çok platformlu coğrafya bilgi oyunu.",
  },
  CopilotButton: {
    name: "Copilot Button",
    slug: "copilot-button",
    description: "Windows Copilot tuşunu mikrofon ve medya kontrolüne dönüştüren C++20 Win32 aracı.",
  },
  OkeyDefteri: {
    name: "Okey Defteri",
    slug: "okey-defteri",
    description: "Okey 101 için mobil skor takip ve el sonu taş hesaplama uygulaması.",
  },
  DiscordStorage: {
    name: "DiscordStorage",
    slug: "discordstorage",
    description: "Discord kanalları üzerinden parçalı dosya depolama istemcisi ve web paylaşım modülü.",
  },
  EglYillik: {
    name: "EGL Yıllık",
    slug: "eglyillik",
    description: "Rol tabanlı yetkilendirme ve zaman kilitli anı kasası içeren dijital mezuniyet yıllığı.",
  },
};

export const projectsByCategoryEN: { [key: string]: Project[] } = {
  GeoGame: [
    {
      imageUrl: "/imgs/projects/geogame.png",
      altText: "GeoGame screen",
      platform: "mobile",
      title: "GeoGame",
      description:
        "Geography quiz game featuring capitals, flags, distance estimation, and Supabase-backed leaderboards.",
      longDescription:
        "Cross-platform geography game targeting Android, Windows, and Web with English and Turkish localization. Includes capitals, flags, distance estimation, and continent-based rounds backed by Supabase profiles and leaderboards.",
      features: [
        "Android, Windows & Web builds",
        "Capitals, flags & distance modes",
        "Supabase auth & leaderboards",
        "Bilingual (EN / TR)",
      ],
      techStack: ["Flutter", "Dart", "Supabase"],
      githubLink: "https://github.com/KeremKuyucu/GeoGame",
      viewLink: "https://geogame.keremkuyucu.com.tr",
      playStoreLink:
        "https://play.google.com/store/apps/details?id=com.keremkuyucu.geogame",
    },
  ],
  CopilotButton: [
    {
      imageUrl: "/imgs/projects/copilotbutton.jpg",
      altText: "Copilot Button Windows utility",
      platform: "desktop",
      title: "Copilot Button",
      description:
        "Native C++20 Win32 background tool remapping the Windows 11 Copilot key to game-safe mic mute, media playback, and OSD indicators.",
      longDescription:
        "Single-binary native Windows utility written in C++20 using Win32 APIs. Intercepts the hardware Copilot key (Win + Shift + F23) with an anti-modifier leak hook so Shift/Win never stick in fullscreen games. Supports 1–4 click and long-press bindings for microphone mute, Spotify/YouTube Music control, on-screen status overlays, and config.ini editing.",
      features: [
        "Single-binary C++20 Win32 app",
        "Anti-modifier leak hook for games",
        "Multi-click & long-press gestures",
        "On-screen OSD overlays",
      ],
      techStack: ["C++", "Win32 API", "Windows"],
      githubLink: "https://github.com/KeremKuyucu/copilot-button",
    },
  ],
  OkeyDefteri: [
    {
      imageUrl: "/imgs/projects/okeydefteri.png",
      altText: "Okey Defteri mobile interface",
      platform: "mobile",
      title: "Okey Defteri",
      description:
        "Okey 101 score tracker with single-tap penalty entry, end-round tile calculator, and paired table support.",
      longDescription:
        "Built for live Okey 101 tables on Android. Handles 4-player and paired games, end-round remaining tile calculation, situational player nicknames, local persistence via SharedPreferences, JSON export/import backups, and update checks against GitHub Releases.",
      features: [
        "4-player & paired score tracking",
        "End-round tile calculator",
        "JSON backup & restore",
        "GitHub Releases update checker",
      ],
      techStack: ["Flutter", "Dart"],
      githubLink: "https://github.com/KeremKuyucu/OkeyDefteri",
      viewLink: "https://okey.keremkuyucu.com.tr",
      playStoreLink:
        "https://play.google.com/store/apps/details?id=com.keremkuyucu.okey_defteri",
    },
  ],
  DiscordStorage: [
    {
      imageUrl: "/imgs/projects/discordstorage.png",
      altText: "DiscordStorage Flutter client",
      platform: "desktop",
      title: "DiscordStorage",
      description:
        "Experimental cross-platform client that splits large files into SHA-256 verified chunks stored across Discord channels.",
      longDescription:
        "Built as a technical experiment around rate-limit handling, retry queues, and chunked binary transfer. Splits files automatically into message-sized attachments, verifies reassembled files with SHA-256 checksums, and runs on both Android and Windows.",
      features: [
        "Automatic file chunking",
        "SHA-256 integrity verification",
        "Rate-limit & retry handling",
        "Android & Windows client",
      ],
      techStack: ["Flutter", "Dart"],
      githubLink: "https://github.com/KeremKuyucu/DiscordStorage",
    },
    {
      imageUrl: "/imgs/projects/discordstorageshare.png",
      altText: "DiscordStorage-Share web interface",
      platform: "web",
      title: "DiscordStorage-Share",
      description:
        "Stateless Next.js web client for sharing and downloading DiscordStorage files directly via message IDs.",
      longDescription:
        "Companion web module for DiscordStorage. Resolves and streams uploaded chunk manifests using only Discord message IDs—requiring no external database or temporary file server.",
      features: [
        "Direct message-ID sharing",
        "No external database required",
        "Browser streaming download",
      ],
      techStack: ["Next.js", "TypeScript", "Tailwind CSS"],
      githubLink: "https://github.com/KeremKuyucu/discordStorage-share",
      viewLink: "https://discordstorage-share.vercel.app",
    },
  ],
  EglYillik: [
    {
      imageUrl: "/imgs/projects/egl-yillik.png",
      altText: "EGL Yıllık web application",
      platform: "web",
      title: "EGL Yıllık",
      description:
        "Graduation yearbook web app with time-locked memory vaults, class voting, and 4-tier Supabase RLS permissions.",
      longDescription:
        "Built for Ertuğrulgazi High School 2026 graduates. Includes student profiles, memory walls, class superlative voting, graduation-day time-locked vaults, 4-level RBAC enforced via Supabase Row Level Security, and email notifications with Resend.",
      features: [
        "Time-locked graduation vault",
        "4-tier RBAC & Supabase RLS",
        "Peer voting & memory wall",
        "Resend email notifications",
      ],
      techStack: ["Next.js", "Supabase", "TypeScript", "Resend"],
      githubLink: "https://github.com/KeremKuyucu/egl-yillik",
    },
  ],
};

export const projectsByCategoryTR: { [key: string]: Project[] } = {
  GeoGame: [
    {
      imageUrl: "/imgs/projects/geogame.png",
      altText: "GeoGame ekran görüntüsü",
      platform: "mobile",
      title: "GeoGame",
      description:
        "Başkent, bayrak ve mesafe tahmini modlarıyla Supabase destekli çok platformlu coğrafya bilgi oyunu.",
      longDescription:
        "Android, Windows ve Web için Türkçe/İngilizce destekli coğrafya oyunu. Başkent, bayrak, mesafe tahmini ve kıta bazlı turlar ile Supabase tabanlı profil ve liderlik tablosu içerir.",
      features: [
        "Android, Windows ve Web derlemeleri",
        "Başkent, bayrak ve mesafe modları",
        "Supabase profil ve liderlik tablosu",
        "Türkçe ve İngilizce dil desteği",
      ],
      techStack: ["Flutter", "Dart", "Supabase"],
      githubLink: "https://github.com/KeremKuyucu/GeoGame",
      viewLink: "https://geogame.keremkuyucu.com.tr",
      playStoreLink:
        "https://play.google.com/store/apps/details?id=com.keremkuyucu.geogame",
    },
  ],
  CopilotButton: [
    {
      imageUrl: "/imgs/projects/copilotbutton.jpg",
      altText: "Copilot Button Windows aracı",
      platform: "desktop",
      title: "Copilot Button",
      description:
        "Windows 11 Copilot tuşunu oyunlarda takılma yapmayan mikrofon susturma, medya kontrolü ve OSD göstergesine dönüştüren C++20 Win32 aracı.",
      longDescription:
        "Win32 API ile C++20'de yazılmış tek çalıştırılabilir dosyadan oluşan yerel Windows aracı. Donanımsal Copilot tuşunu (Win + Shift + F23) anti-modifier leak hook ile yakalayarak tam ekran oyunlarda Shift/Win kilitlenmesini önler. 1–4 tıklama ve basılı tutma hareketleriyle mikrofon susturma, Spotify/YouTube Music kontrolü, ekran üstü OSD ve config.ini yapılandırması sunar.",
      features: [
        "Tek binary C++20 Win32 uygulaması",
        "Oyunlar için anti-modifier tuş koruması",
        "Çoklu tıklama ve basılı tutma eylemleri",
        "Ekran üstü (OSD) durum bildirimleri",
      ],
      techStack: ["C++", "Win32 API", "Windows"],
      githubLink: "https://github.com/KeremKuyucu/copilot-button",
    },
  ],
  OkeyDefteri: [
    {
      imageUrl: "/imgs/projects/okeydefteri.png",
      altText: "Okey Defteri mobil arayüzü",
      platform: "mobile",
      title: "Okey Defteri",
      description:
        "Okey 101 masaları için tek dokunuşla ceza girişi, el sonu taş hesaplayıcı ve eşli oyun destekli Android uygulaması.",
      longDescription:
        "4 oyunculu ve eşli Okey 101 masaları için geliştirildi. El sonu kalan taş hesap makinesi, duruma göre lakap atama, SharedPreferences ile yerel otomatik kayıt, JSON yedekleme/geri yükleme ve GitHub Releases üzerinden güncelleme kontrolü içerir.",
      features: [
        "4 oyunculu ve eşli skor takibi",
        "El sonu taş hesap makinesi",
        "JSON yedekleme ve geri yükleme",
        "GitHub Releases güncelleme kontrolü",
      ],
      techStack: ["Flutter", "Dart"],
      githubLink: "https://github.com/KeremKuyucu/OkeyDefteri",
      viewLink: "https://okey.keremkuyucu.com.tr",
      playStoreLink:
        "https://play.google.com/store/apps/details?id=com.keremkuyucu.okey_defteri",
    },
  ],
  DiscordStorage: [
    {
      imageUrl: "/imgs/projects/discordstorage.png",
      altText: "DiscordStorage Flutter istemcisi",
      platform: "desktop",
      title: "DiscordStorage",
      description:
        "Büyük dosyaları parçalayıp SHA-256 doğrulamasıyla Discord kanallarında saklayan deneysel çok platformlu istemci.",
      longDescription:
        "Rate-limit yönetimi, yeniden deneme kuyrukları ve parçalı dosya aktarımı üzerine teknik bir deney olarak geliştirildi. Dosyaları otomatik olarak bölüp yükler, indirirken birleştirir ve SHA-256 ile bütünlüğünü doğrular. Android ve Windows üzerinde çalışır.",
      features: [
        "Otomatik dosya parçalama",
        "SHA-256 bütünlük doğrulaması",
        "Rate-limit ve retry yönetimi",
        "Android ve Windows istemcisi",
      ],
      techStack: ["Flutter", "Dart"],
      githubLink: "https://github.com/KeremKuyucu/DiscordStorage",
    },
    {
      imageUrl: "/imgs/projects/discordstorageshare.png",
      altText: "DiscordStorage-Share web arayüzü",
      platform: "web",
      title: "DiscordStorage-Share",
      description:
        "DiscordStorage ile yüklenen dosyaların harici veritabanı olmadan mesaj ID üzerinden paylaşılmasını sağlayan Next.js modülü.",
      longDescription:
        "DiscordStorage için geliştirilen durumsuz (stateless) web arayüzü. Yüklenmiş dosya manifestlerini yalnızca Discord mesaj ID'si üzerinden çözerek doğrudan tarayıcıdan indirme imkânı verir.",
      features: [
        "Mesaj ID ile doğrudan paylaşım",
        "Harici veritabanı gerektirmez",
        "Tarayıcı üzerinden indirme",
      ],
      techStack: ["Next.js", "TypeScript", "Tailwind CSS"],
      githubLink: "https://github.com/KeremKuyucu/discordStorage-share",
      viewLink: "https://discordstorage-share.vercel.app",
    },
  ],
  EglYillik: [
    {
      imageUrl: "/imgs/projects/egl-yillik.png",
      altText: "EGL Yıllık web uygulaması",
      platform: "web",
      title: "EGL Yıllık",
      description:
        "Zaman kilitli anı kasası, sınıf oylamaları ve 4 seviyeli Supabase RLS yetkilendirmesi içeren dijital mezuniyet yıllığı.",
      longDescription:
        "Ertuğrulgazi Lisesi 2026 mezunları için geliştirildi. Öğrenci profilleri, anı duvarı, sınıf içi oylamalar, mezuniyet gününde açılan kilitli anı kasası, Supabase Row Level Security ile 4 seviyeli rol kontrolü ve Resend e-posta bildirimleri içerir.",
      features: [
        "Zaman kilitli mezuniyet anı kasası",
        "4 seviyeli RBAC ve Supabase RLS",
        "Sınıf oylamaları ve anı duvarı",
        "Resend e-posta bildirimleri",
      ],
      techStack: ["Next.js", "Supabase", "TypeScript", "Resend"],
      githubLink: "https://github.com/KeremKuyucu/egl-yillik",
    },
  ],
};

export const getCategoryInfo = (
  lang: Language = "en"
): { [key: string]: CategoryInfo } => {
  return lang === "tr" ? categoryInfoTR : categoryInfoEN;
};

export const getProjectsByCategory = (
  lang: Language = "en"
): { [key: string]: Project[] } => {
  return lang === "tr" ? projectsByCategoryTR : projectsByCategoryEN;
};

export const categoryInfo = categoryInfoEN;
export const projectsByCategory = projectsByCategoryEN;

export const getTotalProjectCount = (): number => {
  return Object.values(projectsByCategoryEN).flat().length;
};

export const getCategoryCount = (): number => {
  return Object.keys(projectsByCategoryEN).length;
};

export const EXPERIENCE_START_DATE = new Date("2024-02-14");

export const getYearsOfExperience = (): number => {
  const now = new Date();
  const years = now.getFullYear() - EXPERIENCE_START_DATE.getFullYear();
  return Math.max(years, 2);
};

export const getCategoryBySlug = (
  slug: string,
  lang: Language = "en"
): { key: string; info: CategoryInfo; projects: Project[] } | null => {
  const categories = getCategoryInfo(lang);
  const projectsMap = getProjectsByCategory(lang);
  const entry = Object.entries(categories).find(([, info]) => info.slug === slug);
  if (!entry) return null;
  const [key, info] = entry;
  return { key, info, projects: projectsMap[key] || [] };
};

export const getAllCategorySlugs = (): string[] => {
  return Object.values(categoryInfoEN)
    .map((info) => info.slug)
    .filter(Boolean);
};

export const getAllProjectGithubRepos = (): string[] => {
  const repos = new Set<string>();
  Object.values(projectsByCategoryEN)
    .flat()
    .forEach((p) => {
      if (p.githubLink) {
        const match = p.githubLink.match(/github\.com\/([^/]+\/[^/]+)/i);
        if (match) {
          repos.add(match[1]);
        }
      }
    });
  return Array.from(repos);
};
