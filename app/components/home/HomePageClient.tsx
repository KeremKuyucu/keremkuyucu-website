import React from "react";
import Navbar from "@/app/components/layout/Navbar";
import FooterComponent from "@/app/components/layout/Footer";
import HeroSection from "@/app/components/home/HeroSection";
import ProjectsSection from "@/app/components/home/ProjectsSection";
import AboutSection from "@/app/components/home/AboutSection";
import ContactSection from "@/app/components/home/ContactSection";
import { Language } from "@/app/data/translations";

interface HomePageClientProps {
  lang?: Language;
}

export default function HomePageClient({ lang = "en" }: HomePageClientProps) {
  return (
    <div className="min-h-screen flex flex-col bg-md-surface text-md-on-surface">
      <Navbar />
      <main className="flex-1">
        <HeroSection lang={lang} />
        <ProjectsSection lang={lang} />
        <AboutSection lang={lang} />
        <ContactSection lang={lang} />
      </main>
      <FooterComponent />
    </div>
  );
}
