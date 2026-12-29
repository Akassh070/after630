import { siteConfig } from "@/lib/config";
import { absoluteImageSrc } from "@/lib/images";
import { getAvailableDepartures, getStartingPriceINR, isTripOver } from "@/lib/trips/availability";
import type { Trip } from "@/lib/trips/types";
import type { CommunityEvent } from "@/content/events";
import { eventStatus } from "@/lib/events/status";

/**
 * schema.org builders. Only facts already on the page go in here — never
 * ratings, reviews or claims the site doesn't show. Validate changes with
 * https://search.google.com/test/rich-results.
 *
 * Trips use TouristTrip, not Event: Google's Event guidelines say not to mark
 * up travel packages as events.
 */

const ORG_ID = `${siteConfig.siteUrl}/#organization`;

export function organizationSchema({ whatsappNumber, instagramUrl }: { whatsappNumber: string | null; instagramUrl: string | null }) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: siteConfig.siteName,
    alternateName: ["After6.30", "after630club"],
    url: siteConfig.siteUrl,
    logo: `${siteConfig.siteUrl}/brand/after630-og-square.png`,
    description: "A community in Ahmedabad, India, bringing people together through storytelling evenings and local events.",
    ...(instagramUrl ? { sameAs: [instagramUrl] } : {}),
    ...(whatsappNumber
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            telephone: `+${whatsappNumber}`,
          },
        }
      : {}),
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.siteName,
    url: siteConfig.siteUrl,
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${siteConfig.siteUrl}${item.path}`,
    })),
  };
}

export function tripSchema(trip: Trip) {
  const url = `${siteConfig.siteUrl}/trips/${trip.slug}`;
  const price = getStartingPriceINR(trip);
  const departure = getAvailableDepartures(trip)[0] ?? trip.departures[0];
  const origin = departure?.origins[0]?.city;
  const available = getAvailableDepartures(trip).length > 0;

  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: trip.subtitle ? `${trip.title}: ${trip.subtitle}` : trip.title,
    description: trip.seoDescription ?? trip.blurb,
    url,
    image: trip.images.slice(0, 4).map((image) => absoluteImageSrc(image.src)),
    touristType: ["Solo travellers", "Small groups"],
    provider: { "@id": ORG_ID },
    ...(trip.itinerary && trip.itinerary.length > 0
      ? {
          itinerary: {
            "@type": "ItemList",
            numberOfItems: trip.itinerary.length,
            itemListElement: trip.itinerary.map((day) => ({
              "@type": "ListItem",
              position: day.day,
              name: `Day ${day.day}: ${day.title}`,
              description: day.description,
            })),
          },
        }
      : {}),
    ...(price !== undefined && departure && trip.status !== "dates-announced" && !isTripOver(trip)
      ? {
          offers: {
            "@type": "Offer",
            url,
            price,
            priceCurrency: "INR",
            availability: available ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
            validThrough: departure.localDate,
            ...(origin ? { description: `Starting price from ${origin}` } : {}),
          },
        }
      : {}),
  };
}

/**
 * FAQPage for questions and answers shown on the page. Google only shows FAQ
 * rich results for a few authoritative sites now, but answer engines (Google
 * AI Overviews, ChatGPT, Perplexity…) still read it as clean Q&A.
 */
export function faqSchema(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/**
 * A community gathering (not a trip: trips stay TouristTrip). Google requires a
 * start date and a location, so an event without a date gets no schema.
 */
export function eventSchema(event: CommunityEvent) {
  if (!event.startsAt) return null;
  const url = `${siteConfig.siteUrl}/events/${event.slug}`;
  const [locality, region] = event.city.split(",").map((part) => part.trim());
  const status = eventStatus(event);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    url,
    image: [absoluteImageSrc(event.cover.src)],
    startDate: event.startsAt,
    ...(event.endsAt ? { endDate: event.endsAt } : {}),
    eventStatus: status === "Cancelled" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: event.venue ?? event.city,
      address: {
        "@type": "PostalAddress",
        addressLocality: locality,
        ...(region ? { addressRegion: region } : {}),
        addressCountry: "IN",
      },
    },
    organizer: { "@id": ORG_ID },
    ...(event.priceINR !== undefined
      ? {
          offers: {
            "@type": "Offer",
            url,
            price: event.priceINR,
            priceCurrency: "INR",
            availability:
              status === "Coming soon" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          },
        }
      : {}),
  };
}
