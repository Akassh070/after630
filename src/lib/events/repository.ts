import { events, type CommunityEvent } from "@/content/events";

export const publicEvents = events.filter(event => event.published);

export function getEvent(slug: string) {
  return publicEvents.find(event => event.slug === slug);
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
