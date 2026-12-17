import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import WebsiteVisitorTracker from "@/app/components/analytics/WebsiteVisitorTracker";
import { ThemeProvider } from "@/app/components/providers/ThemeProvider";
import HtmlLangSync from "@/app/components/layout/HtmlLangSync";

const productSans = localFont({
  variable: "--font-product-sans",
  display: "swap",
  src: [
    {
      path: "../public/fonts/product-sans/Product Sans Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../public/fonts/product-sans/Product Sans Italic.ttf",
      weight: "400",
      style: "italic",
    },
    {
      path: "../public/fonts/product-sans/Product Sans Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../public/fonts/product-sans/Product Sans Bold Italic.ttf",
      weight: "700",
      style: "italic",
    },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://keremkuyucu.com.tr"),
  title: "Kerem Kuyucu — Software Developer & Engineering Student",
  authors: [{ name: "Kerem Kuyucu", url: "https://keremkuyucu.com.tr" }],
  description:
    "Electrical & Electronics Engineering student building mobile, desktop, and web software with Flutter, C++, and Next.js.",
  keywords: [
    "Kerem Kuyucu",
    "Software Developer",
    "Flutter",
    "Next.js",
    "C++",
    "Electrical and Electronics Engineering",
  ],
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "Kerem Kuyucu — Software Developer & Engineering Student",
    description:
      "Electrical & Electronics Engineering student building mobile, desktop, and web software with Flutter, C++, and Next.js.",
    url: "https://keremkuyucu.com.tr",
    siteName: "Kerem Kuyucu",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/imgs/logo.png",
        width: 512,
        height: 512,
        alt: "Kerem Kuyucu",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kerem Kuyucu — Software Developer & Engineering Student",
    description:
      "Electrical & Electronics Engineering student building mobile, desktop, and web software with Flutter, C++, and Next.js.",
    images: ["/imgs/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={productSans.variable}
      suppressHydrationWarning
    >
      <body className="antialiased bg-md-surface text-md-on-surface selection:bg-md-primary-container selection:text-md-on-primary-container">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <HtmlLangSync />
          {children}
          <Analytics />
          <WebsiteVisitorTracker />
        </ThemeProvider>
      </body>
    </html>
  );
}
