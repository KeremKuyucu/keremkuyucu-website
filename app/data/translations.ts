export type Language = "en" | "tr";

export interface EducationItem {
  school: string;
  period: string;
  current: boolean;
  department: string;
  location: string;
  description: string;
}

export interface CertificateItem {
  title: string;
  issuedBy: string;
  link: string;
}

export interface TranslationDictionary {
  nav: {
    projects: string;
    about: string;
    contact: string;
    home: string;
  };
  hero: {
    name: string;
    role: string;
    summary: string;
    primaryCta: string;
    contactCta: string;
    githubCta: string;
  };
  projects: {
    sectionTitle: string;
    sectionSubtitle: string;
    filters: {
      all: string;
      mobile: string;
      desktop: string;
      web: string;
    };
    details: string;
    live: string;
    github: string;
    privateRepo: string;
    lastCommit: string;
    backToHome: string;
    viewProject: string;
    featuresTitle: string;
    zoom: string;
    close: string;
    badges: {
      new: string;
      developing: string;
      archived: string;
      private: string;
    };
  };
  about: {
    sectionTitle: string;
    bio: string;
    achievementLabel: string;
    achievementValue: string;
    educationTitle: string;
    currentBadge: string;
    skillsTitle: string;
    certificatesTitle: string;
    showCertificates: string;
    hideCertificates: string;
    verifyCertificate: string;
    educationList: EducationItem[];
    certificatesList: CertificateItem[];
  };
  contact: {
    sectionTitle: string;
    sectionSubtitle: string;
    formTitle: string;
    nameLabel: string;
    emailLabel: string;
    subjectLabel: string;
    messageLabel: string;
    submitButton: string;
    submittingButton: string;
    successTitle: string;
    successSubtitle: string;
    sendNewMessage: string;
    fillAllFields: string;
    invalidEmail: string;
    connectionError: string;
    sendError: string;
    channelsTitle: string;
    copyEmail: string;
    copied: string;
    timezoneNote: string;
    directMessage: string;
    encryptedMessaging: string;
  };
  footer: {
    sourceCode: string;
    backToTop: string;
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  en: {
    nav: {
      home: "Home",
      projects: "Projects",
      about: "About",
      contact: "Contact",
    },
    hero: {
      name: "Kerem Kuyucu",
      role: "Electrical & Electronics Engineering Student · Software Developer",
      summary:
        "Undergraduate at Bilecik Şeyh Edebali University. I build practical mobile apps, native Windows tools, and web software with Flutter, C++, and Next.js.",
      primaryCta: "View Projects",
      contactCta: "Contact",
      githubCta: "GitHub",
    },
    projects: {
      sectionTitle: "Projects",
      sectionSubtitle: "Open-source apps and utilities I actively build and maintain.",
      filters: {
        all: "All",
        mobile: "Mobile",
        desktop: "Desktop",
        web: "Web",
      },
      details: "Details",
      live: "Live",
      github: "GitHub",
      privateRepo: "Private",
      lastCommit: "Updated",
      backToHome: "Back to projects",
      viewProject: "Open Live",
      featuresTitle: "Highlights",
      zoom: "Zoom",
      close: "Close",
      badges: {
        new: "New",
        developing: "In progress",
        archived: "Archived",
        private: "Private",
      },
    },
    about: {
      sectionTitle: "Background",
      bio: "Studying Electrical & Electronics Engineering at Bilecik Şeyh Edebali University. Most of my software work focuses on Flutter mobile apps, low-level Windows utilities in C++20, and TypeScript/Next.js web tools backed by Supabase.",
      achievementLabel: "Recognition",
      achievementValue: "TÜBİTAK Regional 3rd Place",
      educationTitle: "Education",
      currentBadge: "Current",
      skillsTitle: "Stack",
      certificatesTitle: "Deneyap Certificates",
      showCertificates: "Show all 10 certificates",
      hideCertificates: "Hide certificates",
      verifyCertificate: "Verify",
      educationList: [
        {
          school: "Bilecik Şeyh Edebali University",
          period: "2026 – Present",
          current: true,
          department: "Electrical & Electronics Engineering",
          location: "Bilecik, Turkey",
          description: "B.Sc. undergraduate program.",
        },
        {
          school: "Ertuğrulgazi High School",
          period: "2022 – 2026",
          current: false,
          department: "Science & Mathematics",
          location: "Bilecik, Turkey",
          description: "High school diploma.",
        },
        {
          school: "Deneyap Technology Workshops",
          period: "2022 – 2025",
          current: false,
          department: "Embedded Systems, Robotics & Software",
          location: "Bilecik, Turkey",
          description: "3-year applied program covering embedded electronics, robotics, and software.",
        },
      ],
      certificatesList: [
        {
          title: "Mobile Application",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/46284815765408/",
        },
        {
          title: "Aerospace & Aviation",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/94718028006695/",
        },
        {
          title: "Nanotechnology",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/73128913915133/",
        },
        {
          title: "Cyber Security",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/90969521776686/",
        },
        {
          title: "Software Technologies",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/55126453824614/",
        },
        {
          title: "Advanced Robotics",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/61116175771908/",
        },
        {
          title: "Electronic Programming",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/75809686615656/",
        },
        {
          title: "Robotics & Coding",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/52013621048830/",
        },
        {
          title: "Design & Production",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/27701996921054/",
        },
        {
          title: "Artificial Intelligence",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/29435665655018/",
        },
      ],
    },
    contact: {
      sectionTitle: "Contact",
      sectionSubtitle: "Reach out directly by email or leave a message below.",
      formTitle: "Send a message",
      nameLabel: "Name",
      emailLabel: "Email",
      subjectLabel: "Subject",
      messageLabel: "Message",
      submitButton: "Send message",
      submittingButton: "Sending...",
      successTitle: "Message sent",
      successSubtitle: "Thanks for reaching out. I will reply as soon as I can.",
      sendNewMessage: "Send another message",
      fillAllFields: "Please fill in all fields.",
      invalidEmail: "Please enter a valid email address.",
      connectionError: "Connection error. Please try again.",
      sendError: "Could not send message. Please try again.",
      channelsTitle: "Direct links",
      copyEmail: "Copy",
      copied: "Copied",
      timezoneNote: "UTC+3 (Istanbul) · Usually replies within 24 hours.",
      directMessage: "Direct message",
      encryptedMessaging: "Encrypted messaging",
    },
    footer: {
      sourceCode: "Source code",
      backToTop: "Back to top",
    },
  },
  tr: {
    nav: {
      home: "Ana Sayfa",
      projects: "Projeler",
      about: "Hakkımda",
      contact: "İletişim",
    },
    hero: {
      name: "Kerem Kuyucu",
      role: "Elektrik-Elektronik Mühendisliği Öğrencisi · Yazılım Geliştirici",
      summary:
        "Bilecik Şeyh Edebali Üniversitesi lisans öğrencisiyim. Flutter, C++ ve Next.js ile mobil uygulamalar, yerel Windows araçları ve web yazılımları geliştiriyorum.",
      primaryCta: "Projeler",
      contactCta: "İletişim",
      githubCta: "GitHub",
    },
    projects: {
      sectionTitle: "Projeler",
      sectionSubtitle: "Geliştirdiğim ve sürdürdüğüm açık kaynak uygulamalar ve araçlar.",
      filters: {
        all: "Tümü",
        mobile: "Mobil",
        desktop: "Masaüstü",
        web: "Web",
      },
      details: "Detaylar",
      live: "Canlı",
      github: "GitHub",
      privateRepo: "Gizli",
      lastCommit: "Güncelleme",
      backToHome: "Projelere dön",
      viewProject: "Canlı Önizleme",
      featuresTitle: "Öne çıkanlar",
      zoom: "Büyüt",
      close: "Kapat",
      badges: {
        new: "Yeni",
        developing: "Geliştiriliyor",
        archived: "Arşiv",
        private: "Gizli",
      },
    },
    about: {
      sectionTitle: "Hakkımda",
      bio: "Bilecik Şeyh Edebali Üniversitesi Elektrik-Elektronik Mühendisliği öğrencisiyim. Yazılım tarafında ağırlıklı olarak Flutter ile mobil uygulamalar, C++20 ile yerel Windows araçları ve Next.js + Supabase tabanlı web projeleri geliştiriyorum.",
      achievementLabel: "Derece",
      achievementValue: "TÜBİTAK Bölge 3.'lüğü",
      educationTitle: "Eğitim",
      currentBadge: "Devam ediyor",
      skillsTitle: "Teknolojiler",
      certificatesTitle: "Deneyap Sertifikaları",
      showCertificates: "10 sertifikayı göster",
      hideCertificates: "Sertifikaları gizle",
      verifyCertificate: "Doğrula",
      educationList: [
        {
          school: "Bilecik Şeyh Edebali Üniversitesi",
          period: "2026 – Günümüz",
          current: true,
          department: "Elektrik-Elektronik Mühendisliği",
          location: "Bilecik, Türkiye",
          description: "Lisans eğitimi.",
        },
        {
          school: "Ertuğrulgazi Lisesi",
          period: "2022 – 2026",
          current: false,
          department: "Sayısal",
          location: "Bilecik, Türkiye",
          description: "Lise mezuniyeti.",
        },
        {
          school: "Deneyap Teknoloji Atölyeleri",
          period: "2022 – 2025",
          current: false,
          department: "Gömülü Sistemler, Robotik ve Yazılım",
          location: "Bilecik, Türkiye",
          description: "Elektronik programlama, robotik ve yazılım üzerine 3 yıllık uygulamalı program.",
        },
      ],
      certificatesList: [
        {
          title: "Mobil Uygulama",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/46284815765408/",
        },
        {
          title: "Havacılık ve Uzay",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/94718028006695/",
        },
        {
          title: "Nanoteknoloji",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/73128913915133/",
        },
        {
          title: "Siber Güvenlik",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/90969521776686/",
        },
        {
          title: "Yazılım Teknolojileri",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/55126453824614/",
        },
        {
          title: "İleri Robotik",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/61116175771908/",
        },
        {
          title: "Elektronik Programlama",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/75809686615656/",
        },
        {
          title: "Robotik ve Kodlama",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/52013621048830/",
        },
        {
          title: "Tasarım ve Üretim",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/27701996921054/",
        },
        {
          title: "Yapay Zeka",
          issuedBy: "Deneyap",
          link: "https://drdogrulama.sanayi.gov.tr/tr/verify/29435665655018/",
        },
      ],
    },
    contact: {
      sectionTitle: "İletişim",
      sectionSubtitle: "E-posta ile doğrudan ulaşabilir veya aşağıdan mesaj bırakabilirsiniz.",
      formTitle: "Mesaj gönder",
      nameLabel: "Adınız",
      emailLabel: "E-posta",
      subjectLabel: "Konu",
      messageLabel: "Mesajınız",
      submitButton: "Gönder",
      submittingButton: "Gönderiliyor...",
      successTitle: "Mesaj gönderildi",
      successSubtitle: "Ulaştığınız için teşekkürler, en kısa sürede dönüş yapacağım.",
      sendNewMessage: "Yeni mesaj gönder",
      fillAllFields: "Lütfen tüm alanları doldurun.",
      invalidEmail: "Lütfen geçerli bir e-posta adresi girin.",
      connectionError: "Bağlantı hatası. Lütfen tekrar deneyin.",
      sendError: "Mesaj gönderilemedi. Lütfen tekrar deneyin.",
      channelsTitle: "Doğrudan bağlantılar",
      copyEmail: "Kopyala",
      copied: "Kopyalandı",
      timezoneNote: "UTC+3 (İstanbul) · Genellikle 24 saat içinde yanıt veriyorum.",
      directMessage: "Direkt mesaj",
      encryptedMessaging: "Şifreli mesajlaşma",
    },
    footer: {
      sourceCode: "Kaynak kod",
      backToTop: "Yukarı",
    },
  },
};
