import type { Db } from "mongodb";
import { events as codeEvents, type CommunityEvent } from "@/content/events";
import { contentStore, newId, type ContentDoc } from "@/lib/content/store";
import { eventAdminItem, eventKey } from "@/lib/payments/items";
import { cleanEvent, copyOf, emptyEvent, finishEvent, publishIssues } from "./form";

/** Events as the admin panel edits them. How drafts and publishing work: lib/content/store.ts. */
export type EventDoc = ContentDoc<CommunityEvent>;

export const eventStore = contentStore<CommunityEvent>({
  docs: "events", versions: "event_versions", word: "event",
  seed: () => codeEvents.map(({ published, ...event }) => ({ published, content: { ...event, published: true } })),
  clean: (id, form) => cleanEvent(id, form),
  finish: (draft) => finishEvent(draft),
  issues: (event) => publishIssues(event),
  items: (event) => [eventAdminItem(event)],
  bookings: (slug) => eventKey(slug),
  cancelled: (event) => ({ ...event, status: "Cancelled" }),
  isCancelled: ({ status }) => status === "Cancelled",
  copy: (event, id) => copyOf(event, id),
});

export const createEvent = (db: Db, title: string) => eventStore.insert(db, emptyEvent(newId(), title));

/** Newest first; without a date on top. */
export async function listEvents(db: Db): Promise<EventDoc[]> {
  const time = ({ draft: { startsAt } }: EventDoc) => (startsAt ? Date.parse(startsAt) : Infinity);
  return (await eventStore.list(db)).sort((a, b) => time(b) - time(a) || b.createdAt.getTime() - a.createdAt.getTime());
}
