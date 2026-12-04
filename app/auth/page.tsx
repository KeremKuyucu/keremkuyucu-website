import Link from "next/link";
import Navbar from "@/app/components/layout/Navbar";
import FooterComponent from "@/app/components/layout/Footer";
import AuthAppCards from "@/app/components/auth/AuthAppCards";
import type { Metadata } from "next";
import { SITE_URL, DEFAULT_OG_IMAGE } from "@/lib/seo";

const AUTH_HOME_URL = `${SITE_URL}/auth`;
const AUTH_HOME_TITLE = "Kerem Kuyucu – Apps & Authentication";
const AUTH_HOME_DESCRIPTION =
  "Learn about applications developed by Kerem Kuyucu and the shared authentication service.";

export const metadata: Metadata = {
  title: AUTH_HOME_TITLE,
  description: AUTH_HOME_DESCRIPTION,
  alternates: {
    canonical: AUTH_HOME_URL,
  },
  openGraph: {
    title: AUTH_HOME_TITLE,
    description: AUTH_HOME_DESCRIPTION,
    url: AUTH_HOME_URL,
    siteName: "Kerem Kuyucu",
    locale: "en_US",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: AUTH_HOME_TITLE,
    description: AUTH_HOME_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE.url],
  },
};

export default function AuthHomePage() {
  return (
    <main className="min-h-screen bg-gray-50 dark:bg-black transition-colors duration-300">
      <Navbar showLangSwitcher={false} />

      {/* Hero */}
      <section className="pt-36 pb-16 px-6 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-sm font-medium mb-8">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          Shared Authentication Service
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
          KeremKuyucu
          <br />
          <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
            Auth
          </span>
        </h1>
        <p className="text-gray-600 dark:text-gray-400 text-lg leading-relaxed mb-4">
          All applications built by Kerem Kuyucu share a single, secure authentication system.
          One account gives you seamless access across all apps.
        </p>
        <p className="text-gray-500 dark:text-gray-500 text-sm">
          By signing in, you agree to our shared{" "}
          <Link href="/auth/eng/tos" className="text-blue-600 dark:text-blue-400 hover:underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/auth/eng/privacy" className="text-blue-600 dark:text-blue-400 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </section>

      {/* Apps */}
      <section className="pb-20 px-6 max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Applications using this auth service
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Click any application to launch on Android, Windows, or open the web version.
          </p>
        </div>
        <AuthAppCards />
      </section>

      {/* Legal Links */}
      <section className="pb-20 px-6 max-w-4xl mx-auto">
        <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 border border-gray-100 dark:border-gray-800 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
            Legal & Policies
          </h2>
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
            <Link
              href="/auth/eng/privacy"
              className="text-sm text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Privacy Policy →
            </Link>
            <Link
              href="/auth/eng/tos"
              className="text-sm text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              Terms of Service →
            </Link>
            <Link
              href="/auth/eng/delete-account"
              className="text-sm text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              Delete Account →
            </Link>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-800">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Questions? Contact us at{" "}
              <a
                href="mailto:help@keremkuyucu.com.tr"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                help@keremkuyucu.com.tr
              </a>
            </p>
          </div>
        </div>
      </section>

      <FooterComponent />
    </main>
  );
}
