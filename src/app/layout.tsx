import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import Script from "next/script";
import { siteConfig } from "@/lib/config";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import SkipLink from "@/components/layout/SkipLink";
import WhatsAppFloat from "@/components/layout/WhatsAppFloat";
import MetaPixel from "@/components/analytics/MetaPixel";
import GoogleAnalytics from "@/components/analytics/GoogleAnalytics";
import JsonLd from "@/components/seo/JsonLd";
import { organizationSchema, websiteSchema } from "@/lib/structured-data";
import { shareImage } from "@/lib/images";
import { lastGathering, publicEvents } from "@/lib/events/repository";
import { getPublicTrips } from "@/lib/trips/repository";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { THEME_INIT_SCRIPT } from "@/components/theme/theme";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

// Every page's link preview (WhatsApp, Instagram, Facebook…) shows a real
// photo: the latest gathering's cover, or the logo if there isn't one.
// Trip pages override this with their own photo.
const featuredPhoto = lastGathering(publicEvents)?.cover;
const defaultShareImage = shareImage(featuredPhoto ?? { src: "/brand/after630-og-square.png", alt: "After630" });

export const metadata: Metadata = {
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.variable} data-theme="light" suppressHydrationWarning>
      <body>
        <Script id="after630-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <ThemeProvider>
          {/* Site-wide, so trip pages' `provider` reference resolves on every page. */}
          <JsonLd data={[organizationSchema(), websiteSchema()]} />
          <SkipLink />
          <div className="site">
            <SiteHeader showTrips={getPublicTrips().length > 0} />
            <main id="main-content">{children}</main>
            <SiteFooter />
          </div>
          <WhatsAppFloat />
          {siteConfig.metaPixelId && <MetaPixel pixelId={siteConfig.metaPixelId} />}
          {siteConfig.googleAnalyticsId && <GoogleAnalytics measurementId={siteConfig.googleAnalyticsId} />}
        </ThemeProvider>
      </body>
    </html>
  );
}
