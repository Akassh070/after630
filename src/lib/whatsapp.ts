/**
 * WhatsApp booking message builders + link construction.
 *
 * "Enquire on WhatsApp" opens a chat with the trip details filled in, and the
 * team confirms the seat once payment is received (see src/content/legal/terms.ts
 * §2). It is always offered, also next to "Pay online" (src/lib/payments). Never build a wa.me link from an
 * unverified/missing number — buildWaLink returns null in that case and
 * callers fall back to the Contact page.
 */

export function buildWaLink(whatsappNumber: string | null, message: string): string | null {
  if (!whatsappNumber) return null;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Human-readable form of a digits-only number for display, e.g.
 * "917016617715" → "+91 70166 17715". Non-Indian numbers fall back to
 * "+<digits>".
 */
export function formatWhatsappDisplay(whatsappNumber: string): string {
  if (/^91\d{10}$/.test(whatsappNumber)) {
    const local = whatsappNumber.slice(2);
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  }
  return `+${whatsappNumber}`;
}

/** Opening message for the generic "chat with us" entry points (floating button, footer, FAQ). */
export function buildGreetingMessage(): string {
  return "Hi After630! I'd like to know about your next community evening.";
}

/** Opening message for the header's "Enquire on WhatsApp" button, when no trip is chosen yet. */
export function buildBookingGreetingMessage(): string {
  return "Hi After630! 👋 I'm interested in your upcoming trips. Could you share the departures and booking details?";
}

/** wa.me link for the header's "Enquire on WhatsApp" button, or null when no number is configured. */
export function getBookingWaLink(whatsappNumber: string | null): string | null {
  return buildWaLink(whatsappNumber, buildBookingGreetingMessage());
}

/** wa.me link with the generic greeting, or null when no number is configured. */
export function getGreetingWaLink(whatsappNumber: string | null): string | null {
  return buildWaLink(whatsappNumber, buildGreetingMessage());
}

/** wa.me link for hearing about the next trip while none is open, or null when no number is configured. */
export function getNextTripWaLink(whatsappNumber: string | null): string | null {
  return buildWaLink(whatsappNumber, "Hi After630! I'd like to know when your next trip opens.");
}

export type TripEnquiryDetails = {
  tripTitle: string;
  destination?: string; // short region name, e.g. "Himachal"
  departureDate?: string; // already formatted for display, e.g. "12–16 December 2026"
  originCity?: string;
};

// State names people shorten in conversation. Anything not listed is used as-is.
const SHORT_DESTINATION_NAMES: Record<string, string> = {
  "Himachal Pradesh": "Himachal",
};

/** The trip's broadest destination (last in the list), in its conversational form. */
export function shortDestination(destinations: string[]): string | undefined {
  const last = destinations.at(-1)?.trim();
  if (!last) return undefined;
  return SHORT_DESTINATION_NAMES[last] ?? last;
}

/** "Enquire on WhatsApp" message, once a real departure/origin/package combination is selected. */
export function buildTripEnquiryMessage(details: TripEnquiryDetails): string {
  const { tripTitle, destination, departureDate, originCity } = details;
  let trip = `*${tripTitle}*`;
  if (destination) trip += ` ${destination}`;
  trip += " trip";
  if (departureDate) trip += ` (${departureDate})`;
  if (originCity) trip += ` from ${originCity}`;

  return [
    "Hi After630! 👋",
    "",
    `I'm interested in the ${trip}.`,
    "",
    "Are seats still available? I'd love to know a little more about the experience and booking process before confirming. 🏔️",
  ].join("\n");
}

/** Used when a trip has no confirmed departures yet. */
export function buildFutureDatesMessage(tripTitle: string): string {
  return (
    `Hi After630! I'm interested in ${tripTitle}. Could you please share confirmed departure dates, ` +
    `packages, pricing and inclusions when available?`
  );
}

export function buildEventEnquiryMessage(eventTitle: string): string {
  return `Hi After630! I'm interested in *${eventTitle}*. Could you share availability and how to join?`;
}

export type OnlineBooking = { code: string; title: string; detail: string; seats: number };

/** Sent from the page people see after paying online. */
export function buildBookingConfirmedMessage({ code, title, detail, seats }: OnlineBooking): string {
  return [
    "Hi After630! 👋",
    "",
    `I've paid online for *${title}*.`,
    detail,
    `Seats: ${seats}`,
    `Booking ID: *${code}*`,
  ].join("\n");
}

/** When an online payment didn't end in a confirmed seat. */
export function buildBookingHelpMessage({ code, title }: { code: string; title?: string }): string {
  return `Hi After630! I need help with my online payment${title ? ` for *${title}*` : ""}. Booking ID: *${code}*`;
}

type ToCustomer = { name: string; code: string; title: string; detail: string };
const firstName = (name: string) => name.split(" ")[0];

/** Messages the admin panel writes to someone who booked. The owner reads and sends them. */
export const customerMessages = {
  confirmed: ({ name, code, title, detail, seats, minAge, maxAge }: ToCustomer & { seats: number; minAge?: number; maxAge?: number }) => [
    `Hi ${firstName(name)}! Your ${seats === 1 ? "seat is" : `${seats} seats are`} confirmed for *${title}*. ✅`,
    detail, `Booking ID: *${code}*`, "",
    ...(minAge && maxAge ? [`Please bring an ID that shows your age. This one is for ages ${minAge} to ${maxAge}.`] : []),
    "See you there!", "Team After630",
  ].join("\n"),
  changed: ({ name, code, title, detail }: ToCustomer) => [
    `Hi ${firstName(name)}! There's a change to your booking for *${title}*. It's now:`,
    `*${detail}*`, `Booking ID: *${code}*`, "",
    "Does this still work for you? If not, tell us here.", "Team After630",
  ].join("\n"),
  cancelled: ({ name, code, title, detail, hasPaid }: ToCustomer & { hasPaid: boolean }) => [
    `Hi ${firstName(name)}, sorry, we had to cancel *${title}* (${detail}).`,
    ...(hasPaid ? ["You get all your money back, to the account you paid from. It usually takes 7 to 10 working days."] : []),
    `Booking ID: *${code}*`, "", "Team After630",
  ].join("\n"),
};

/** Used for a non-trip-specific status (sold out / postponed / cancelled / completed). */
export function buildAlternateDatesMessage(tripTitle: string): string {
  return (
    `Hi After630! I was looking at ${tripTitle}, but it doesn't currently show an open departure. ` +
    `Could you let me know about alternate dates or similar trips?`
  );
}

export type GeneralEnquiryFields = {
  type?: string;
  name?: string;
  destination?: string;
  travellers?: string;
  dates?: string;
  message?: string;
};

/** Ported from the Contact page's `compose()` prototype logic. */
export function buildGeneralEnquiryMessage(fields: GeneralEnquiryFields): string {
  const lines = ["Hi After630 team,", "", `I'm getting in touch about: ${fields.type || "a trip"}`];
  if (fields.name) lines.push(`Name: ${fields.name}`);
  if (fields.destination) lines.push(`Trip / destination: ${fields.destination}`);
  if (fields.travellers) lines.push(`Travellers: ${fields.travellers}`);
  if (fields.dates) lines.push(`Preferred dates: ${fields.dates}`);
  if (fields.message) lines.push(`Message: ${fields.message}`);
  lines.push("", "Please share the details. Thank you!");
  return lines.join("\n");
}
