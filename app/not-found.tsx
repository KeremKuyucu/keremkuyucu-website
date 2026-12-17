import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/app/components/layout/Navbar";
import FooterComponent from "@/app/components/layout/Footer";

export const metadata: Metadata = {
  title: "404 — Page Not Found | Kerem Kuyucu",
  description: "The page you are looking for does not exist or has been moved.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-md-surface text-md-on-surface">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-20">
        <div className="max-w-md w-full rounded-[28px] bg-md-surface-container-low border border-md-outline-variant/80 p-8 text-center">
          <p className="text-sm font-medium text-md-primary">404</p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-md-on-surface">
            Page not found
          </h1>
          <p className="mt-2 text-sm text-md-on-surface-variant leading-relaxed">
            The page you requested does not exist or was moved. / Aradığınız sayfa
            bulunamadı veya taşındı.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-md-primary text-md-on-primary text-sm font-medium hover:opacity-92 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Home</span>
            </Link>

            <Link
              href="/tr"
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-md-secondary-container text-md-on-secondary-container text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <span>Ana Sayfa</span>
            </Link>
          </div>
        </div>
      </main>

      <FooterComponent />
    </div>
  );
}
