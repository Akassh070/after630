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
