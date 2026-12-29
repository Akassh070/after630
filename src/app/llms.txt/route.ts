import { siteConfig } from "@/lib/config";
import { siteCopy } from "@/content/site";
import { faqItems } from "@/content/faq";
import { getOpenTrips } from "@/lib/trips/repository";
import { formatPriceINR, getStartingPriceINR, getTripDepartureLabels } from "@/lib/trips/availability";
import { getPublicEvents } from "@/lib/events/repository";
import { eventStatus, upcomingEvents } from "@/lib/events/status";

/**
 * /llms.txt (https://llmstxt.org): a plain-Markdown summary of the site for
 * AI answer engines. Built from the same content as the pages, so it
 * never says anything the site doesn't, and refreshed together with them.
 */
export const dynamic = "force-static";
export const revalidate = 600;

export async function GET() {
  const base = siteConfig.siteUrl;
  const trips = await getOpenTrips();
  const events = upcomingEvents(await getPublicEvents());

  const lines = [
    "# After630",
    "",
    "> After630 is a community in Ahmedabad, India, that brings people together through storytelling evenings and local gatherings. Short group trips are planned for later. Anyone can enquire and book on WhatsApp. Events and trips that show a Pay online button can also be paid for on the website.",
    "",
    "## Group trips",
    ...(trips.length > 0
      ? trips.map((trip) => {
          const price = getStartingPriceINR(trip);
          const facts = [trip.place, getTripDepartureLabels(trip).join(", ") || null, price !== undefined ? `from ${formatPriceINR(price)} per person` : null]
            .filter(Boolean)
            .join(" · ");
          return `- [${trip.title}](${base}/trips/${trip.slug}): ${facts}. ${trip.blurb}`;
        })
      : ["- No trip is open right now. " + siteCopy.plan.text]),
    "",
    "## Upcoming community events",
    ...(events.length > 0
      ? events.map((event) => {
          const facts = [event.city, event.startsAt, eventStatus(event), event.priceINR !== undefined ? `₹${event.priceINR}` : null]
            .filter(Boolean)
            .join(" · ");
          return `- [${event.title}](${base}/events/${event.slug}): ${facts}. ${event.description}`;
        })
      : ["- The next date isn't fixed yet. Past gatherings: " + `${base}/events`]),
    "",
    "## Key pages",
    `- [Community & events](${base}/events)`,
    `- [Trips](${base}/trips)`,
    `- [Our story](${base}/about)`,
    `- [FAQs](${base}/faq)`,
    `- [Contact](${base}/contact)`,
    `- [Cancellation & refunds](${base}/cancellation-refunds)`,
    "",
    "## Frequently asked questions",
    ...faqItems.flatMap(({ question, answer }) => [`### ${question}`, answer, ""]),
    "## Contact",
    ...(siteConfig.whatsappNumber ? [`- WhatsApp: https://wa.me/${siteConfig.whatsappNumber}`] : []),
    ...(siteConfig.instagramUrl ? [`- Instagram: ${siteConfig.instagramUrl}`] : []),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
