import type { Trip, TripDeparture } from "./types";

export type EnquiryMode =
  | "enquire" // has at least one available departure → full selector + WhatsApp enquiry
  | "scheduled" // dates are announced, with availability confirmed over WhatsApp
  | "future-dates" // no departures yet → "Ask About Future Dates"
  | "sold-out"
  | "postponed"
  | "cancelled"
  | "completed";

/**
 * Maps a trip's status + departures to the single UX state that governs the
 * booking panel.
 */
export function getEnquiryMode(trip: Trip): EnquiryMode {
  if (trip.status === "sold-out") return "sold-out";
  if (trip.status === "postponed") return "postponed";
  if (trip.status === "cancelled") return "cancelled";
  if (trip.status === "completed") return "completed";

  const hasAvailableDeparture = trip.departures.some((d) => d.status === "available");
  if (trip.status === "published" && hasAvailableDeparture) return "enquire";
  if (trip.status === "dates-announced" && hasAvailableDeparture) return "scheduled";

  return "future-dates";
}

export function getAvailableDepartures(trip: Trip): TripDeparture[] {
  return trip.departures.filter((d) => d.status === "available");
}

/** Whether this date can be paid for online. The chosen package needs a price too. */
export function departureTakesPayment(trip: Trip, departure: TripDeparture, now = Date.now()): boolean {
  return getEnquiryMode(trip) === "enquire"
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
