import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Neucha } from "next/font/google";
import type { ReactNode } from "react";

import { AnimateProvider } from "@/components/motion/animate-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryProvider } from "@/lib/query/provider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const neucha = Neucha({
  variable: "--font-neucha",
  weight: "400",
  subsets: ["latin"],
});

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Smart Revision";
const APP_DESCRIPTION =
  "Structured revision for secondary school: notes, past papers, marked feedback and one plan that covers it all.";

/**
 * Canonical origin, used to resolve relative metadata URLs (OG images, icons).
 * Set NEXT_PUBLIC_SITE_URL in each environment; localhost is the dev fallback.
 */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: APP_NAME,
  title: {
    // Pages already suffix "· Smart Revision"; keep the template pass-through.
    default: APP_NAME,
    template: "%s",
  },
  description: APP_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: APP_NAME,
    description: APP_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary",
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eaf6ed" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1c12" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${neucha.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AnimateProvider>
            <TooltipProvider>
              <QueryProvider>{children}</QueryProvider>
              <Toaster richColors closeButton />
            </TooltipProvider>
          </AnimateProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
