import type { CommunityEvent } from "@/content/events";
import { eveningRefundRule } from "@/content/legal/cancellation";
import { videoSource } from "@/lib/video-source";
import { eventStatus, isOver, missingDetails } from "./status";

/** Turning what the admin form sends into an event, and checking it before it goes live. No database here. */

export type Photo = CommunityEvent["cover"];
export type EventStatus = CommunityEvent["status"];
const STATUSES: EventStatus[] = ["Coming soon", "Sold out", "Registrations closed", "Completed", "Cancelled"];

const text = (value: unknown, max = 3_000) => (typeof value === "string" ? value.slice(0, max) : "");
const list = (value: unknown) => (Array.isArray(value) ? value.slice(0, 80) : []);
const record = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const lines = (value: unknown) => list(value).map((item) => text(item, 500));
const pairs = (value: unknown) => list(value).map((item): [string, string] => [text(list(item)[0], 300), text(list(item)[1])]);
const whole = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value < 10_000_000 ? value : undefined);
const PUBLIC_ID = /^[\w\-./]{1,200}$/;

export function cleanPhoto(value: unknown): Photo {
  const photo = record(value);
  const src = text(photo.src, 220);
  const position = text(photo.position, 20);
  return {
    src: src.startsWith("cloudinary:") && PUBLIC_ID.test(src.slice(11)) ? src : "",
    alt: text(photo.alt, 300),
    ...(/^\d{1,3}% \d{1,3}%$/.test(position) ? { position } : {}),
  };
}
const photos = (value: unknown) => list(value).map(cleanPhoto).filter(({ src }) => src);

/** A day ("2027-01-17"), or a time in India ("2027-01-17T18:30:00+05:30"). */
function instant(value: unknown): string | undefined {
  const at = text(value, 40);
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:00\+05:30)?$/.test(at)) return undefined;
  const parsed = Date.parse(at);
  // JavaScript turns 31 February into 3 March: refuse that.
  if (Number.isNaN(parsed)) return undefined;
  const day = new Date(at.includes("T") ? parsed + 5.5 * 3_600_000 : parsed).toISOString().slice(0, 10);
  return day === at.slice(0, 10) ? at : undefined;
}

function httpsUrl(value: unknown): string | undefined {
  try {
    const url = new URL(text(value, 1_000).trim());
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Never trusts the form: anything unknown, too long or of the wrong type is dropped. Unfinished is fine. */
export function cleanEvent(id: string, value: unknown): CommunityEvent {
  const form = record(value);
  const details = record(form.details);
  const booking = record(form.onlineBooking);
  const game = record(form.game);
  const recap = record(form.recap);
  const video = record(recap.video);
  const publicId = text(video.publicId, 200);
  const posterAt = typeof video.posterAt === "number" && video.posterAt >= 0 && video.posterAt < 3_600 ? video.posterAt : 0;
  const event: CommunityEvent = {
    id,
    published: true,
    slug: text(form.slug, 80),
    title: text(form.title, 120),
    featured: form.featured === true,
    status: STATUSES.find((status) => status === form.status) ?? "Coming soon",
    city: text(form.city, 80),
    category: text(form.category, 80),
    cover: cleanPhoto(form.cover),
    description: text(form.description, 400),
    intro: text(form.intro),
    partners: pairs(form.partners),
    activities: pairs(form.activities),
    faq: pairs(form.faq),
    startsAt: instant(form.startsAt),
    endsAt: instant(form.endsAt),
    venue: text(form.venue, 200) || undefined,
    mapUrl: httpsUrl(form.mapUrl),
    priceINR: whole(form.priceINR),
    capacity: whole(form.capacity),
    soldOut: form.soldOut === true,
    game: form.game ? { situations: lines(game.situations), moods: lines(game.moods) } : undefined,
    onlineBooking: form.onlineBooking
      ? { seats: whole(booking.seats) ?? 0, minAge: whole(booking.minAge) ?? 0, maxAge: whole(booking.maxAge) ?? 0 }
      : undefined,
    details: {
      summary: text(details.summary),
      included: lines(details.included),
      notIncluded: lines(details.notIncluded),
      plan: list(details.plan).map(record).map((step) => ({ time: text(step.time, 40), title: text(step.title, 200), text: text(step.text) })),
      goodToKnow: lines(details.goodToKnow),
      booking: lines(details.booking),
      // One rule for every evening, from the refund policy page.
      refund: eveningRefundRule,
    },
    recap: form.recap
      ? {
          text: text(recap.text),
          short: text(recap.short, 400) || undefined,
          video: PUBLIC_ID.test(publicId)
            ? { ...videoSource(publicId, text(video.alt, 300), { audio: true, posterAt }), publicId, posterAt }
            : undefined,
          gallery: photos(recap.gallery),
          highlights: photos(recap.highlights),
        }
      : undefined,
  };
  return withoutUndefined(event);
}

/** MongoDB would save undefined as null. */
const withoutUndefined = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

/** Tidies a draft for publishing: no stray spaces, no empty rows. */
export function finishEvent(event: CommunityEvent, now = Date.now()): CommunityEvent {
  const trim = (value: string) => value.replace(/\s+/g, " ").trim();
  const rows = (items: string[]) => items.map(trim).filter(Boolean);
  const both = (items: [string, string][]) => items.map(([a, b]): [string, string] => [trim(a), trim(b)]).filter(([a, b]) => a || b);
  const { details, game, recap } = event;
  const over = isOver(event, now);
  const hasDetails = details && (details.summary.trim() || details.plan.length > 0
    || [details.included, details.notIncluded, details.goodToKnow, details.booking].some((group) => rows(group).length > 0)) ? details : undefined;
  return withoutUndefined({
    ...event,
    title: trim(event.title), city: trim(event.city), category: trim(event.category),
    description: trim(event.description), intro: trim(event.intro), venue: event.venue && trim(event.venue),
    cover: { ...event.cover, alt: trim(event.cover.alt) },
    partners: both(event.partners), activities: both(event.activities), faq: both(event.faq),
    // While it's still to come, "sold out" is simply the status. Afterwards it's a fact about the past.
    soldOut: over ? event.soldOut || event.status === "Sold out" : event.status === "Sold out",
    game: game && [...rows(game.situations), ...rows(game.moods)].length > 0 ? { situations: rows(game.situations), moods: rows(game.moods) } : undefined,
    details: hasDetails && {
      ...hasDetails,
      summary: trim(hasDetails.summary), included: rows(hasDetails.included), notIncluded: rows(hasDetails.notIncluded),
      goodToKnow: rows(hasDetails.goodToKnow), booking: rows(hasDetails.booking),
      plan: hasDetails.plan.map((step) => ({ time: trim(step.time), title: trim(step.title), text: trim(step.text) })).filter((step) => step.time || step.title || step.text),
    },
    recap: recap && (recap.text.trim() || recap.gallery.length || recap.highlights.length || recap.video)
      ? { ...recap, text: trim(recap.text), short: recap.short && trim(recap.short) }
      : undefined,
  });
}

/** `at` is the form section to open. */
export type Issue = { at: Section; text: string };
export type Section = "basics" | "when" | "booking" | "plan" | "game" | "faq" | "recap";

const SECTION_OF: Record<string, Section> = {
  "start time": "when", "end time": "when", venue: "when",
  price: "booking", "number of people (capacity)": "booking", "a valid seat count and age range for online booking": "booking",
};

/** Everything that has to be fixed before a (finished) event can go live. */
export function publishIssues(event: CommunityEvent, now = Date.now()): Issue[] {
  const issues: Issue[] = [];
  const need = (at: Section, ok: unknown, message: string) => { if (!ok) issues.push({ at, text: message }); };
  need("basics", event.title, "Add a title.");
  need("basics", /^[a-z0-9]+(-[a-z0-9]+)*$/.test(event.slug), "Add a link: small letters, numbers and dashes only.");
  need("basics", event.city, "Add the city.");
  need("basics", event.category, "Add the type of event.");
  need("basics", event.description, "Add the short description.");
  need("basics", event.intro, "Add the longer introduction.");
  need("basics", event.cover.src, "Choose a cover photo.");
  need("basics", !event.cover.src || event.cover.alt, "Describe the cover photo.");
  need("basics", event.partners.every(([name, about]) => name && about), "Fill in or remove the unfinished community.");
  need("when", event.startsAt, "Add the date.");
  for (const missing of missingDetails(event, now)) issues.push({ at: SECTION_OF[missing] ?? "plan", text: `Add ${missing}.` });
  need("when", !event.startsAt?.includes("T") || !event.endsAt || Date.parse(event.endsAt) > Date.parse(event.startsAt), "The end time must be after the start time.");
  const { onlineBooking, details, game, recap } = event;
  if (onlineBooking && !isOver(event, now)) {
    need("booking", event.priceINR, "Online payment needs a price above ₹0.");
    need("booking", onlineBooking.minAge > 0 && onlineBooking.maxAge < 100, "Set a real age range.");
    need("booking", !event.capacity || onlineBooking.seats <= event.capacity, "Online seats can't be more than the number of people.");
  }
  if (details && !isOver(event, now)) {
    need("plan", details.plan.every((step) => step.time && step.title && step.text), "Every step of the plan needs a time, a title and a line about it.");
  }
  need("plan", event.activities.every(([title, about]) => title && about), "Fill in or remove the unfinished activity.");
  need("faq", event.faq.every(([question, answer]) => question && answer), "Every question needs an answer.");
  need("game", !game || (game.situations.length >= 3 && game.moods.length >= 2), "The game needs at least 3 situations and 2 moods, or none at all.");
  const rows: [Section, string, (string | undefined)[]][] = [
    ["basics", "community", event.partners.map(([name]) => name)],
    ["plan", "activity", event.activities.map(([title]) => title)],
    ["plan", "step of the plan", details?.plan.map(({ title }) => title) ?? []],
    ["plan", "included line", details?.included ?? []],
    ["plan", "not included line", details?.notIncluded ?? []],
    ["plan", "good to know line", details?.goodToKnow ?? []],
    ["plan", "booking step", details?.booking ?? []],
    ["faq", "question", event.faq.map(([question]) => question)],
    ["game", "situation or mood", [...(game?.situations ?? []), ...(game?.moods ?? [])]],
    ["recap", "gallery photo", recap?.gallery.map(({ src }) => src) ?? []],
    ["recap", "homepage photo", recap?.highlights.map(({ src }) => src) ?? []],
  ];
  for (const [at, name, items] of rows) need(at, new Set(items).size === items.length, `The same ${name} is there twice.`);
  if (recap) {
    need("recap", eventStatus(event, now) === "Completed", "The recap can only go live once the event is over.");
    need("recap", recap.text, "Add a few lines on how it went.");
    need("recap", recap.gallery.length > 0, "Add photos to the gallery.");
    need("recap", recap.highlights.length === 4, "Choose exactly 4 photos for the homepage.");
    need("recap", [...recap.gallery, ...recap.highlights].every(({ alt }) => alt.trim()), "Describe every recap photo.");
    need("recap", !recap.video || recap.video.alt.trim(), "Describe the video.");
  }
  return issues;
}

/** "Strangers & Stories 3.0" → "strangers-and-stories-3-0" */
export function slugFrom(title: string): string {
  return title.toLowerCase().replace(/&/g, " and ").normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
}

export function emptyEvent(id: string, title: string): CommunityEvent {
  return cleanEvent(id, {
    title,
    slug: slugFrom(title),
    city: "Ahmedabad, Gujarat",
    details: { booking: ["Pay online here, or message us on WhatsApp.", "Your seat is confirmed once we receive your payment.", "Send us your booking ID on WhatsApp so we can stay in touch."] },
  });
}

/** A new event from an old one, without its date, bookings or recap. */
export function copyOf(event: CommunityEvent, id: string): CommunityEvent {
  const title = `${event.title} (copy)`;
  return cleanEvent(id, { ...event, title, slug: slugFrom(title), status: "Coming soon", featured: false, startsAt: undefined, endsAt: undefined, soldOut: false, recap: undefined });
}
