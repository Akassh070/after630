import { refundDeductionNote, refundTiers } from "@/content/legal/cancellation";
import type { CommunityEvent } from "@/content/events";
import { getEvent } from "@/lib/events/repository";
import { eventStatus } from "@/lib/events/status";
import { departureTakesPayment, formatDepartureDate } from "@/lib/trips/availability";
import { getTripBySlug } from "@/lib/trips/repository";

export const MAX_EVENT_SEATS = 6;
export const MAX_TRIP_SEATS = 12;

/** What the visitor picked. Never carries a price: that only comes from what is published. */
export type Selection =
  | { kind: "event"; slug: string }
  | { kind: "trip"; slug: string; departureId: string; originCity: string; packageId: string };

export type BookableItem = {
  /** Seats are counted per key: one event, or one departure date of a trip. */
  key: string;
  title: string;
  /** Date, and for trips the city and package. */
  detail: string;
  priceINR: number;
  /** Seats that can be sold online in total. */
  seats: number;
  minAge: number;
  maxAge: number;
  maxPerBooking: number;
  refund: string[];
  /** The event or trip page. */
  path: string;
};

export function parseSelection(value: unknown): Selection | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const text = (key: string) => (typeof v[key] === "string" && v[key].length <= 120 ? (v[key] as string) : "");
  if (!text("slug")) return null;
  if (v.kind === "event") return { kind: "event", slug: text("slug") };
  if (v.kind !== "trip" || !text("departureId") || !text("originCity") || !text("packageId")) return null;
  return { kind: "trip", slug: text("slug"), departureId: text("departureId"), originCity: text("originCity"), packageId: text("packageId") };
}

export const eventKey = (slug: string) => `event:${slug}`;
export const departureKey = (slug: string, departureId: string) => `trip:${slug}:${departureId}`;

/** The one place that decides price, seats and age limits. Null when it can't be paid for online. */
export async function resolveItem(selection: Selection, now = Date.now()): Promise<BookableItem | null> {
  if (selection.kind === "event") {
    const event = await getEvent(selection.slug);
    return event ? eventItem(event, now) : null;
  }

  const trip = getTripBySlug(selection.slug);
  const departure = trip?.departures.find(({ id }) => id === selection.departureId);
  if (!trip?.ageLimit || !departure || !departureTakesPayment(trip, departure, now)) return null;
  const origin = departure.origins.find(({ city }) => city === selection.originCity);
  const pack = origin?.packages.find(({ id }) => id === selection.packageId);
  if (!origin || !isCount(pack?.priceINR)) return null;
  return {
    key: departureKey(trip.slug, departure.id),
    title: trip.title,
    detail: `${formatDepartureDate(departure.localDate, departure.endDate)} · from ${origin.city} · ${pack!.name}`,
    priceINR: pack!.priceINR!,
    seats: departure.onlineSeats!,
    minAge: trip.ageLimit.min,
    maxAge: trip.ageLimit.max,
    maxPerBooking: MAX_TRIP_SEATS,
    refund: [...refundTiers.map(([when, refund]) => `${when} before departure: ${refund}`), refundDeductionNote],
    path: `/trips/${trip.slug}`,
  };
}

/** The same for an event that's already loaded. */
export function eventItem(event: CommunityEvent, now = Date.now()): BookableItem | null {
  if (!event.onlineBooking || !event.details || event.soldOut || eventStatus(event, now) !== "Coming soon") return null;
  if (!isCount(event.priceINR) || !isCount(event.onlineBooking.seats)) return null;
  if (!event.startsAt?.includes("T") || Date.parse(event.startsAt) <= now) return null;
  const { seats, minAge, maxAge } = event.onlineBooking;
  const when = new Date(event.startsAt).toLocaleString("en-IN", {
    weekday: "short", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
  });
  return {
    key: eventKey(event.slug), title: event.title, detail: `${when} · ${event.venue}`, priceINR: event.priceINR,
    seats, minAge, maxAge, maxPerBooking: MAX_EVENT_SEATS, refund: [event.details.refund], path: `/events/${event.slug}`,
  };
}

/** A cancelled event: a payment that still arrives goes back. */
export async function isCancelled(selection: Selection): Promise<boolean> {
  return selection.kind === "event" && (await getEvent(selection.slug))?.status === "Cancelled";
}

/** Seat count for "how many are left", before a city or package is chosen. */
export async function resolveSeats(kind: string, slug: string, departureId: string, now = Date.now()): Promise<{ key: string; seats: number } | null> {
  if (kind === "event") return resolveItem({ kind, slug }, now);
  const trip = kind === "trip" ? getTripBySlug(slug) : undefined;
  const departure = trip?.departures.find(({ id }) => id === departureId);
  if (!trip || !departure || !departureTakesPayment(trip, departure, now)) return null;
  return { key: departureKey(trip.slug, departure.id), seats: departure.onlineSeats! };
}

function isCount(value: number | undefined): value is number {
  return Number.isInteger(value) && value! > 0;
}
