import type { CommunityEvent } from "@/content/events";

/** Rules about one event or a list of them. No database here, so forms can use it too. */

export function eventStatus(event: CommunityEvent, now = Date.now()) {
  if (event.status === "Cancelled") return event.status;
  if (event.endsAt && Date.parse(event.endsAt) <= now) return "Completed";
  return event.status;
}

export const isOver = (event: CommunityEvent, now = Date.now()) => ["Completed", "Cancelled"].includes(eventStatus(event, now));

export function upcomingEvents(items: CommunityEvent[]) {
  return items.filter(event => event.published && !isOver(event))
    .sort((a, b) => (a.startsAt ? Date.parse(a.startsAt) : Infinity) - (b.startsAt ? Date.parse(b.startsAt) : Infinity));
}

/** The most recent completed event that has a photo/video recap, if any. */
export function lastGathering(items: CommunityEvent[], now = Date.now()) {
  return items
    .filter(event => event.published && event.recap && eventStatus(event, now) === "Completed")
    .sort((a, b) => (b.startsAt ? Date.parse(b.startsAt) : -Infinity) - (a.startsAt ? Date.parse(a.startsAt) : -Infinity))[0];
}

/** What the pages call it: "evening", or "event" when it starts before 4 pm. */
export function eventWord({ startsAt }: Pick<CommunityEvent, "startsAt">): "evening" | "event" {
  if (!startsAt?.includes("T")) return "evening";
  const hour = Number(new Date(startsAt).toLocaleString("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kolkata" }));
  return hour >= 16 ? "evening" : "event";
}

/** What an upcoming event still needs, so nobody lands on a page with open questions. */
export function missingDetails(event: CommunityEvent, now = Date.now()): string[] {
  if (isOver(event, now)) return [];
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
