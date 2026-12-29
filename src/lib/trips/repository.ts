import { cache } from "react";
import { realTrips } from "@/content/trips";
import { qaTrips } from "@/content/trips.qa";
import { readLive } from "@/lib/content/read";
import { siteConfig } from "@/lib/config";
import { getDb } from "@/lib/db";
import { isTripOver } from "./availability";
import type { Trip } from "./types";

/**
 * The only read path for trips on the website. They come from the database,
 * where the admin panel publishes them; until the panel has been used, from
 * content/trips.ts. See lib/events/repository.ts for how pages are refreshed.
 */
const readTrips = cache(async () => (await readLive<Trip>(await getDb(), "trips"))
  ?? { live: realTrips.filter(({ published, status }) => published && status !== "draft"), moved: {} as Record<string, string> });

const nextDay = ({ departures }: Trip) => departures.map(({ localDate }) => localDate).sort()[0] ?? "9999";

/** Every trip with a page, also past and cancelled ones. */
export async function getPublicTrips(): Promise<Trip[]> {
  const live = [...(await readTrips()).live].sort((a, b) => nextDay(a).localeCompare(nextDay(b)));
  return siteConfig.tripSource === "qa" ? [...live, ...qaTrips] : live;
}

/** Trips to show people: not over and not cancelled. */
export async function getOpenTrips(): Promise<Trip[]> {
  return (await getPublicTrips()).filter((trip) => !isTripOver(trip));
}

export async function getTripBySlug(slug: string): Promise<Trip | undefined> {
  return (await getPublicTrips()).find((trip) => trip.slug === slug);
}

/** Where an old link leads: the new link, or the list when the trip was taken off the website. Undefined for one that never was. */
export async function getMovedTrip(slug: string): Promise<string | undefined> {
  const newSlug = (await readTrips()).moved[slug];
  if (newSlug) return `/trips/${newSlug}`;
  if (realTrips.some((trip) => trip.slug === slug)) return "/trips";
  const db = await getDb();
  const doc = db && (await db.collection("trips").findOne({ publishedAt: { $exists: true }, $or: [{ "draft.slug": slug }, { oldSlugs: slug }] }, { projection: { _id: 1 } }));
  return doc ? "/trips" : undefined;
}

/** For the homepage: the featured ones first. */
export async function getFeaturedTrips(limit = 3): Promise<Trip[]> {
  const trips = await getOpenTrips();
  return [...trips.filter(({ featured }) => featured), ...trips.filter(({ featured }) => !featured)].slice(0, limit);
}

export async function getRelatedTrips(trip: Trip, limit = 3): Promise<Trip[]> {
  const others = (await getOpenTrips()).filter(({ id }) => id !== trip.id);
  return [...others.filter(({ category }) => category === trip.category), ...others.filter(({ category }) => category !== trip.category)].slice(0, limit);
}
