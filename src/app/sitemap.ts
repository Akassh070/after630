import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";
import { getPublicTrips } from "@/lib/trips/repository";

import { getPublicEvents } from "@/lib/events/repository";

const STATIC_ROUTES = ["/", "/trips", "/about", "/events", "/contact", "/faq"];
// Legal pages are noindex while siteConfig.legalApproved is false, and are
// left out of the sitemap then (listing a noindex URL makes search consoles warn).
const LEGAL_ROUTES = ["/privacy", "/terms", "/cancellation-refunds"];

// Rebuilt when the admin panel publishes, or after ten minutes.
export const dynamic = "force-static";
export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.siteUrl;
  const routes = siteConfig.legalApproved ? [...STATIC_ROUTES, ...LEGAL_ROUTES] : STATIC_ROUTES;
  // No lastModified: the only date available here is the build time, which
  // changes on every deploy whether or not the page did. Google learns to
  // ignore lastmod values that are always "now", so leaving it out is better.
  const staticEntries = routes.map((route) => ({ url: `${base}${route}` }));
  const tripEntries = (await getPublicTrips()).map((trip) => ({ url: `${base}/trips/${trip.slug}` }));
  return [...staticEntries, ...tripEntries, ...(await getPublicEvents()).map(event => ({ url: `${base}/events/${event.slug}` }))];
}
