import type { Trip, TripDeparture, TripStatus } from "./types";

export type EnquiryMode =
  | "enquire" // has at least one available departure → full selector + WhatsApp enquiry
  | "scheduled" // dates are announced, with availability confirmed over WhatsApp
  | "future-dates" // no departures yet → "Ask About Future Dates"
  | "sold-out"
  | "postponed"
  | "cancelled"
  | "completed";

/** YYYY-MM-DD in India. */
export const indiaDay = (now = Date.now()) => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);

/**
 * Maps a trip's status + departures to the single UX state that governs the
 * booking panel.
 */
export function getEnquiryMode(trip: Trip, now = Date.now()): EnquiryMode {
  if (trip.status === "sold-out") return "sold-out";
  if (trip.status === "postponed") return "postponed";
  if (trip.status === "cancelled") return "cancelled";
  if (trip.status === "completed") return "completed";

  const today = indiaDay(now);
  const ran = trip.departures.filter(({ status }) => status === "available" || status === "sold-out");
  if (ran.length > 0 && ran.every(({ localDate, endDate }) => (endDate ?? localDate) < today)) return "completed";

  const hasAvailableDeparture = getAvailableDepartures(trip, now).length > 0;
  if (trip.status === "published" && hasAvailableDeparture) return "enquire";
  if (trip.status === "dates-announced" && hasAvailableDeparture) return "scheduled";

  return "future-dates";
}

/** Open dates that haven't started yet. */
export function getAvailableDepartures(trip: Trip, now = Date.now()): TripDeparture[] {
  const today = indiaDay(now);
  return trip.departures.filter(({ status, localDate }) => status === "available" && localDate > today);
}

/** The status to show: a trip becomes "completed" by itself after its last date. */
export const tripStatus = (trip: Trip, now = Date.now()): TripStatus => (getEnquiryMode(trip, now) === "completed" ? "completed" : trip.status);
export const isTripOver = (trip: Trip, now = Date.now()) => ["completed", "cancelled"].includes(tripStatus(trip, now));

/** Whether this date can be paid for online. The chosen package needs a price too. */
export function departureTakesPayment(trip: Trip, departure: TripDeparture, now = Date.now()): boolean {
  return getEnquiryMode(trip, now) === "enquire"
    && departure.status === "available"
    && Number.isInteger(departure.onlineSeats) && departure.onlineSeats! > 0
    && Boolean(trip.ageLimit && trip.ageLimit.min <= trip.ageLimit.max)
    // Bookings close when the departure day starts in India.
    && Date.parse(`${departure.localDate}T00:00:00+05:30`) > now;
}

export function formatDepartureDate(localDate: string, endDate?: string): string {
  const start = new Date(`${localDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return localDate;

  const formatter = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const end = endDate ? new Date(`${endDate}T00:00:00`) : undefined;
  return end && end > start ? formatter.formatRange(start, end) : formatter.format(start);
}

export function getTripDepartureLabels(trip: Trip): string[] {
  return [...new Set(
    getAvailableDepartures(trip).map(({ localDate, endDate }) => formatDepartureDate(localDate, endDate)),
  )];
}

/** Cheapest available package price, or the advertised trip price if no packages are priced. */
export function getStartingPriceINR(trip: Trip): number | undefined {
  const departures = getAvailableDepartures(trip);
  if (!departures.length) return undefined;

  const prices = departures
    .flatMap((d) => d.origins.flatMap((o) => o.packages.map((p) => p.priceINR)))
    .filter((price): price is number => typeof price === "number");
  return prices.length ? Math.min(...prices) : trip.priceINR;
}

export function formatPriceINR(priceINR?: number): string {
  if (typeof priceINR !== "number" || Number.isNaN(priceINR)) return "Price on request";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(priceINR);
}
