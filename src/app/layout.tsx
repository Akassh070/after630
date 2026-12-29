import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import Script from "next/script";
import { siteConfig } from "@/lib/config";
import { shareImage } from "@/lib/images";
import { getPublicEvents } from "@/lib/events/repository";
import { lastGathering } from "@/lib/events/status";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { THEME_INIT_SCRIPT } from "@/components/theme/theme";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

// Pages are prerendered, and rebuilt when the admin panel publishes something. This
// is for what changes with time alone: an event that has ended becomes "Completed".
export const revalidate = 600;

// Every page's link preview (WhatsApp, Instagram, Facebook…) shows a real
// photo: the latest gathering's cover, or the logo if there isn't one.
// Trip pages override this with their own photo.
export async function generateMetadata(): Promise<Metadata> {
  const featuredPhoto = lastGathering(await getPublicEvents())?.cover;
  const defaultShareImage = shareImage(featuredPhoto ?? { src: "/brand/after630-og-square.png", alt: "After630" });
  return {
    metadataBase: new URL(siteConfig.siteUrl),
    title: {
      default: "Storytelling Evenings & Community Events in Ahmedabad — After630",
      template: "%s — After630",
    },
    description:
      "Meet new people in Ahmedabad over stories, games and chai with After630.",
    // Shown when the site link is shared (WhatsApp, Instagram, etc.).
    openGraph: {
      siteName: "After630",
      type: "website",
      images: [defaultShareImage],
    },
    twitter: {
      card: "summary_large_image",
      images: [defaultShareImage.url],
    },
    // Google Search Console's HTML-tag verification. Set the token in
    // src/content/site.ts (googleSiteVerification) or NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION.
    ...(siteConfig.googleSiteVerification ? { verification: { google: siteConfig.googleSiteVerification } } : {}),
    robots: siteConfig.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.variable} data-theme="light" suppressHydrationWarning>
      <body>
        <Script id="after630-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
