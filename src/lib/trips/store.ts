import type { Db } from "mongodb";
import { realTrips } from "@/content/trips";
import { contentStore, newId, type ContentDoc } from "@/lib/content/store";
import { tripAdminItems, tripBookings } from "@/lib/payments/items";
import { cleanTrip, copyOfTrip, emptyTrip, finishTrip, tripIssues } from "./form";
import type { Trip } from "./types";

/** Trips as the admin panel edits them. How drafts and publishing work: lib/content/store.ts. */
export type TripDoc = ContentDoc<Trip>;

export const tripStore = contentStore<Trip>({
  docs: "trips", versions: "trip_versions", word: "trip",
  seed: () => realTrips.map((trip) => ({ published: trip.published && trip.status !== "draft", content: cleanTrip(trip.id, trip) })),
  clean: (id, form) => cleanTrip(id, form),
  finish: (draft) => finishTrip(draft),
  issues: (trip) => tripIssues(trip),
  items: (trip) => tripAdminItems(trip),
  bookings: (slug) => tripBookings(slug),
  cancelled: (trip) => ({ ...trip, status: "cancelled" }),
  isCancelled: ({ status }) => status === "cancelled",
  copy: (trip, id) => copyOfTrip(trip, id),
});

export const createTrip = (db: Db, title: string) => tripStore.insert(db, emptyTrip(newId(), title));
