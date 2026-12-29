import { events, type CommunityEvent } from "@/content/events";
import { qaEvents } from "@/content/events.qa";
import { siteConfig } from "@/lib/config";

export const publicEvents = events.filter(event => event.published);
for (const event of publicEvents) {
  const missing = missingDetails(event);
  if (missing.length > 0) throw new Error(`Event "${event.slug}" can't be published yet. Missing: ${missing.join(", ")}.`);
}

/** Events that have a page. Test events open at their own URL only and are never listed. */
export const eventsWithPages = siteConfig.tripSource === "qa" ? [...publicEvents, ...qaEvents] : publicEvents;

/** What an upcoming event still needs, so nobody lands on a page with open questions. */
export function missingDetails(event: CommunityEvent, now = Date.now()): string[] {
  if (["Completed", "Cancelled"].includes(eventStatus(event, now))) return [];
  const { details, onlineBooking } = event;
  const checks: [string, unknown][] = [
    ["start time", event.startsAt?.includes("T")],
    ["end time", event.endsAt?.includes("T")],
    ["venue", event.venue],
    ["price", event.priceINR !== undefined],
    ["number of people (capacity)", event.capacity],
    ["summary", details?.summary],
    ["what's included", details?.included.length],
    ["what's not included", details?.notIncluded.length],
    ["plan with times", details?.plan.length],
    ["good to know", details?.goodToKnow.length],
    ["how to book", details?.booking.length],
    ["refund rule", details?.refund],
    ["a valid seat count and age range for online booking", !onlineBooking
      || (Number.isInteger(onlineBooking.seats) && onlineBooking.seats > 0 && onlineBooking.minAge <= onlineBooking.maxAge)],
  ];
  return checks.filter(([, present]) => !present).map(([name]) => name);
}

export function getEvent(slug: string) {
  return eventsWithPages.find(event => event.slug === slug);
}

export function eventStatus(event: CommunityEvent, now = Date.now()) {
  if (event.status === "Cancelled") return event.status;
  if (event.endsAt && Date.parse(event.endsAt) <= now) return "Completed";
  return event.status;
}

export function upcomingEvents(items: CommunityEvent[]) {
  return items.filter(event => event.published && !["Completed", "Cancelled"].includes(eventStatus(event)))
    .sort((a, b) => (a.startsAt ? Date.parse(a.startsAt) : Infinity) - (b.startsAt ? Date.parse(b.startsAt) : Infinity));
}

/** The most recent completed event that has a photo/video recap, if any. */
export function lastGathering(items: CommunityEvent[], now = Date.now()) {
  return items
    .filter(event => event.published && event.recap && eventStatus(event, now) === "Completed")
    .sort((a, b) => (b.startsAt ? Date.parse(b.startsAt) : -Infinity) - (a.startsAt ? Date.parse(a.startsAt) : -Infinity))[0];
}
