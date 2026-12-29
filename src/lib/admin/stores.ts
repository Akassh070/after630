import type { Db } from "mongodb";
import { eventStore } from "@/lib/events/store";
import { tripStore } from "@/lib/trips/store";

/** Everything with drafts and publishing. */
export const STORES = { event: eventStore, trip: tripStore };
export type ContentKind = keyof typeof STORES;

/** Every photo and video anything uses, so it can't be deleted. */
export async function mediaInUse(db: Db): Promise<Set<string>> {
  const used = new Set<string>();
  await Promise.all(Object.values(STORES).map((store) => store.media(db, used)));
  return used;
}
