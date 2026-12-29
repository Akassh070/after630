import type { Db } from "mongodb";
import { eventStore } from "@/lib/events/store";
import { siteStore } from "@/lib/site/store";
import { tripStore } from "@/lib/trips/store";

/** Everything with drafts and publishing. */
export const STORES = { event: eventStore, trip: tripStore, site: siteStore };
export type ContentKind = keyof typeof STORES;
/** The kinds there can be many of. There is one website text: it can't be added, copied, hidden or deleted. */
export type ListedKind = Exclude<ContentKind, "site">;

/** Every photo and video anything uses, so it can't be deleted. */
export async function mediaInUse(db: Db): Promise<Set<string>> {
  const used = new Set<string>();
  await Promise.all(Object.values(STORES).map((store) => store.media(db, used)));
  return used;
}
