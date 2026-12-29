import MetaPixel from "@/components/analytics/MetaPixel";
import GoogleAnalytics from "@/components/analytics/GoogleAnalytics";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import SkipLink from "@/components/layout/SkipLink";
import WhatsAppFloat from "@/components/layout/WhatsAppFloat";
import JsonLd from "@/components/seo/JsonLd";
import { siteConfig } from "@/lib/config";
import { organizationSchema, websiteSchema } from "@/lib/structured-data";
import { getOpenTrips } from "@/lib/trips/repository";

/** Everything around a public page. The admin panel has its own frame and none of the analytics. */
export default async function SiteChrome({ children }: { children: React.ReactNode }) {
  return <>
    {/* Site-wide, so trip pages' `provider` reference resolves on every page. */}
    <JsonLd data={[organizationSchema(), websiteSchema()]} />
    <SkipLink />
    <div className="site">
      <SiteHeader showTrips={(await getOpenTrips()).length > 0} />
      <main id="main-content">{children}</main>
      <SiteFooter />
    </div>
    <WhatsAppFloat />
    {siteConfig.metaPixelId && <MetaPixel pixelId={siteConfig.metaPixelId} />}
    {siteConfig.googleAnalyticsId && <GoogleAnalytics measurementId={siteConfig.googleAnalyticsId} />}
  </>;
}
