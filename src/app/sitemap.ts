import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";
import { getPublicTrips } from "@/lib/trips/repository";

import { publicEvents } from "@/lib/events/repository";

const STATIC_ROUTES = ["/", "/trips", "/about", "/events", "/contact", "/faq", "/privacy", "/terms", "/cancellation-refunds"];

// Required by `output: "export"`: write this file once at build time.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.siteUrl;
  // No lastModified: the only date available here is the build time, which
  // changes on every deploy whether or not the page did. Google learns to
  // ignore lastmod values that are always "now", so leaving it out is better.
  const staticEntries = STATIC_ROUTES.map((route) => ({ url: `${base}${route}` }));
  const tripEntries = getPublicTrips().map((trip) => ({ url: `${base}/trips/${trip.slug}` }));
  return [...staticEntries, ...tripEntries, ...publicEvents.map(event => ({ url: `${base}/events/${event.slug}` }))];
}
