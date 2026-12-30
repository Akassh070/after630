import { refundDeductionNote, refundTiers } from "@/content/legal/cancellation";
import type { CommunityEvent } from "@/content/events";
import { getEvent, getEventsWithPages } from "@/lib/events/repository";
import { eventStatus } from "@/lib/events/status";
import { departureTakesPayment, formatDepartureDate } from "@/lib/trips/availability";
import { getPublicTrips, getTripBySlug } from "@/lib/trips/repository";
import type { Trip } from "@/lib/trips/types";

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
  /** Seats in total, also counting those sold on WhatsApp. */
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
/** Every booking of a trip, whatever the date. */
export const tripBookings = (slug: string) => new RegExp(`^trip:${slug.replace(/[^\w-]/g, "")}:`);
export const departureKey = (slug: string, departureId: string) => `trip:${slug}:${departureId}`;

/** The one place that decides price, seats and age limits. Null when it can't be paid for online. */
export async function resolveItem(selection: Selection, now = Date.now()): Promise<BookableItem | null> {
  if (selection.kind === "event") {
    const event = await getEvent(selection.slug);
    return event ? eventItem(event, now) : null;
  }

  const trip = await getTripBySlug(selection.slug);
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

function eventDetail({ startsAt, venue, city }: CommunityEvent): string {
  const when = startsAt ? new Date(startsAt).toLocaleString("en-IN", {
    weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
    ...(startsAt.includes("T") ? { hour: "numeric", minute: "2-digit" } : {}),
  }) : "Date to be announced";
  return `${when} · ${venue ?? city}`;
}

/** The same for an event that's already loaded. */
export function eventItem(event: CommunityEvent, now = Date.now()): BookableItem | null {
  if (!event.onlineBooking || !event.details || event.soldOut || eventStatus(event, now) !== "Coming soon") return null;
  if (!isCount(event.priceINR) || !isCount(event.onlineBooking.seats)) return null;
  if (!event.startsAt?.includes("T") || Date.parse(event.startsAt) <= now) return null;
  const { seats, minAge, maxAge } = event.onlineBooking;
  return {
    key: eventKey(event.slug), title: event.title, detail: eventDetail(event), priceINR: event.priceINR,
    seats, minAge, maxAge, maxPerBooking: MAX_EVENT_SEATS, refund: [event.details.refund], path: `/events/${event.slug}`,
  };
}

/** Called off: a payment that still arrives goes back. */
export async function isCancelled(selection: Selection): Promise<boolean> {
  if (selection.kind === "event") return (await getEvent(selection.slug))?.status === "Cancelled";
  const trip = await getTripBySlug(selection.slug);
  const off = ["cancelled", "postponed"];
  return Boolean(trip && (off.includes(trip.status) || off.includes(trip.departures.find(({ id }) => id === selection.departureId)?.status ?? "")));
}

/** An event or trip date as the admin panel sees it: also when it's full, closed, over or cancelled. */
export type AdminItem = {
  key: string;
  kind: Selection["kind"];
  title: string;
  detail: string;
  path: string;
  photo?: { src: string; position?: string };
  /** YYYY-MM-DD in India. */
  firstDay: string;
  lastDay: string;
  /** Every seat, however it's sold. Undefined while nobody has set it. */
  capacity?: number;
  ages?: { min: number; max: number };
  cancelled: boolean;
  /** Put off without a new date. Bookings stay, nobody can pay. */
  postponed: boolean;
  /** What a booking can be for: one for an event, one per city and package for a trip. */
  options: { label: string; selection: Selection; priceINR?: number }[];
};

const dayInIndia = (instant: string) => new Date(Date.parse(instant) + (instant.includes("T") ? 5.5 * 3_600_000 : 0)).toISOString().slice(0, 10);

export function eventAdminItem(event: CommunityEvent): AdminItem {
  const { onlineBooking, startsAt, endsAt } = event;
  return {
    key: eventKey(event.slug), kind: "event", title: event.title, detail: eventDetail(event), path: `/events/${event.slug}`, photo: event.cover,
    firstDay: startsAt ? dayInIndia(startsAt) : "", lastDay: startsAt ? dayInIndia(endsAt ?? startsAt) : "",
    capacity: onlineBooking?.seats ?? event.capacity,
    ages: onlineBooking && { min: onlineBooking.minAge, max: onlineBooking.maxAge },
    cancelled: event.status === "Cancelled", postponed: false,
    options: [{ label: event.title, selection: { kind: "event", slug: event.slug }, priceINR: event.priceINR }],
  };
}

export function tripAdminItems(trip: Trip): AdminItem[] {
  return trip.departures.map((departure) => {
    const postponed = [trip.status, departure.status].includes("postponed");
    const selection = (originCity: string, packageId: string): Selection => ({ kind: "trip", slug: trip.slug, departureId: departure.id, originCity, packageId });
    const packages = departure.origins.flatMap(({ city, packages }) => packages.map(({ id, name, priceINR }) => ({ label: `From ${city}, ${name}`, selection: selection(city, id), priceINR })));
    return {
      key: departureKey(trip.slug, departure.id), kind: "trip", title: trip.title,
      detail: `${formatDepartureDate(departure.localDate, departure.endDate)}${postponed ? " (postponed, new date to come)" : ""}`, path: `/trips/${trip.slug}`, photo: trip.images[0],
      firstDay: departure.localDate, lastDay: departure.endDate ?? departure.localDate,
      capacity: departure.onlineSeats, ages: trip.ageLimit,
      cancelled: [trip.status, departure.status].includes("cancelled"), postponed,
      options: packages.length > 0 ? packages : [{ label: trip.title, selection: selection("", ""), priceINR: trip.priceINR }],
    };
  });
}

/** Everything on the website, soonest first. */
export async function listAdminItems(): Promise<AdminItem[]> {
  const items = [...(await getEventsWithPages()).map(eventAdminItem), ...(await getPublicTrips()).flatMap(tripAdminItems)];
  return items.sort((a, b) => a.firstDay.localeCompare(b.firstDay));
}
export const getAdminItem = async (key: string) => (await listAdminItems()).find((item) => item.key === key);

/** Seat count for "how many are left", before a city or package is chosen. */
export async function resolveSeats(kind: string, slug: string, departureId: string, now = Date.now()): Promise<{ key: string; seats: number } | null> {
  if (kind === "event") return resolveItem({ kind, slug }, now);
  const trip = kind === "trip" ? await getTripBySlug(slug) : undefined;
  const departure = trip?.departures.find(({ id }) => id === departureId);
  if (!trip || !departure || !departureTakesPayment(trip, departure, now)) return null;
  return { key: departureKey(trip.slug, departure.id), seats: departure.onlineSeats! };
}

function isCount(value: number | undefined): value is number {
  return Number.isInteger(value) && value! > 0;
}
