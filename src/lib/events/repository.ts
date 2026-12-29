import { cache } from "react";
import { events as codeEvents, type CommunityEvent } from "@/content/events";
import { qaEvents } from "@/content/events.qa";
import { readLive } from "@/lib/content/read";
import { siteConfig } from "@/lib/config";
import { getDb } from "@/lib/db";

/**
 * The events on the website. They come from the database, where the admin panel
 * publishes them. Until the panel has been used (or with no database set up),
 * the events in content/events.ts are shown.
 *
 * Pages are prerendered with these and rebuilt on publish (lib/admin/refresh.ts),
 * or after ten minutes (app/layout.tsx). If the database can't be reached then,
 * Next keeps serving the last good page.
 */
const readEvents = cache(async () => (await readLive<CommunityEvent>(await getDb(), "events"))
  ?? { live: codeEvents.filter(({ published }) => published), moved: {} as Record<string, string> });

const time = ({ startsAt }: CommunityEvent) => (startsAt ? Date.parse(startsAt) : Infinity);

/** Newest first. */
export async function getPublicEvents(): Promise<CommunityEvent[]> {
  return [...(await readEvents()).live].sort((a, b) => time(b) - time(a));
}

/** Events that have a page. Test events open at their own URL only and are never listed. */
export async function getEventsWithPages(): Promise<CommunityEvent[]> {
  const live = await getPublicEvents();
  return siteConfig.tripSource === "qa" ? [...live, ...qaEvents] : live;
}

export async function getEvent(slug: string): Promise<CommunityEvent | undefined> {
  return (await getEventsWithPages()).find((event) => event.slug === slug);
}

/** Where an event went when its link was changed. */
export async function getNewSlug(oldSlug: string): Promise<string | undefined> {
  return (await readEvents()).moved[oldSlug];
}
