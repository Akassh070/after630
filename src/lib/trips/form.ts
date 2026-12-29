import {
  cleanPhoto, both, httpsUrl, isDay, isSlug, lines, list, pairs, PUBLIC_ID, record, rows, slugFrom, text, trim, whole, withoutUndefined, type Issue,
} from "@/lib/content/form";
import { videoSource } from "@/lib/video-source";
import { indiaDay } from "./availability";
import type { DepartureStatus, Trip, TripCategory, TripRegion, TripStatus } from "./types";

/** Turning what the admin form sends into a trip, and checking it before it goes live. No database here. */

export const CATEGORIES: Record<TripCategory, string> = { mountain: "Mountains", road: "Road trip", weekend: "Weekend", culture: "Culture" };
export const REGIONS: Record<TripRegion, string> = { north: "North India", west: "West India", south: "South India", east: "East India" };
/** What the owner can choose. "cancelled" has its own button. */
export const TRIP_STATUSES: [TripStatus, string][] = [
  ["coming-soon", "Dates coming soon (ask on WhatsApp)"], ["dates-announced", "Dates announced (ask on WhatsApp)"], ["published", "Open for booking"],
  ["sold-out", "Sold out"], ["postponed", "Postponed"], ["completed", "Over (the trip has happened)"],
];
export const DEPARTURE_STATUSES: [DepartureStatus, string][] = [
  ["available", "Open"], ["sold-out", "Sold out"], ["postponed", "Postponed, new date not fixed"], ["cancelled", "Cancelled"],
];

const oneOf = <T extends string>(options: readonly T[], value: unknown, fallback: T): T => options.find((option) => option === value) ?? fallback;
const day = (value: unknown) => (isDay(text(value, 10)) ? text(value, 10) : "");
const labelled = (value: unknown) => pairs(list(value).map((item) => [record(item).label, record(item).value])).map(([label, value]) => ({ label, value }));
/** Bookings name the date and package they are for by these, so they never change. */
const partId = (value: unknown) => (/^[\w-]{1,60}$/.test(text(value)) ? text(value) : "");

/** Never trusts the form: anything unknown, too long or of the wrong type is dropped. Unfinished is fine. */
export function cleanTrip(id: string, value: unknown): Trip {
  const form = record(value);
  const duration = record(form.duration);
  const announcement = record(form.announcement);
  const ages = record(form.ageLimit);
  const slug = text(form.slug, 80);
  const brochure = httpsUrl(record(form.brochure).href);
  const steps = list(form.itinerary).map(record).map((step) => ({ label: text(step.label, 60), title: text(step.title, 200), description: text(step.description) }));
  return withoutUndefined<Trip>({
    id,
    published: true,
    slug,
    title: text(form.title, 120),
    tagline: text(form.tagline, 160) || undefined,
    subtitle: text(form.subtitle, 160) || undefined,
    seoTitle: text(form.seoTitle, 120) || undefined,
    seoDescription: text(form.seoDescription, 400) || undefined,
    audience: lines(form.audience),
    region: form.region ? oneOf(Object.keys(REGIONS) as TripRegion[], form.region, "north") : undefined,
    destinations: lines(form.destinations),
    place: text(form.place, 120),
    category: oneOf(Object.keys(CATEGORIES) as TripCategory[], form.category, "weekend"),
    tone: text(form.tone, 80),
    announcement: form.announcement ? { title: text(announcement.title, 120), text: text(announcement.text, 400) } : undefined,
    status: oneOf<TripStatus>([...TRIP_STATUSES.map(([status]) => status), "cancelled"], form.status, "coming-soon"),
    priceINR: whole(form.priceINR),
    duration: { days: whole(duration.days), nights: whole(duration.nights) },
    description: text(form.description),
    blurb: text(form.blurb, 600),
    images: list(form.images).map(cleanPhoto).filter(({ src }) => src).map((photo) => ({ ...photo, licensedForUse: true })),
    videos: list(form.videos).map(record).filter(({ publicId }) => PUBLIC_ID.test(text(publicId, 200))).map((clip) => ({
      ...videoSource(text(clip.publicId, 200), text(clip.alt, 300)), publicId: text(clip.publicId, 200), caption: text(clip.caption, 120),
    })),
    fallbackImage: "/brand/after630-og-square.png",
    // The first step is "Day 0" when it has its own name, such as "Departure evening".
    itinerary: steps.map(({ label, ...step }, index) => ({ day: index + (steps[0].label.trim() ? 0 : 1), ...(label ? { label } : {}), ...step })),
    inclusions: lines(form.inclusions),
    exclusions: lines(form.exclusions),
    pending: lines(form.pending),
    travelStay: labelled(form.travelStay),
    packing: labelled(form.packing),
    packingNote: text(form.packingNote, 500) || undefined,
    faq: list(form.faq).map(record).map(({ question, answer }) => ({ question: text(question, 300), answer: text(answer) })),
    departures: list(form.departures).map(record).filter(({ id }) => partId(id)).map((departure) => ({
      id: partId(departure.id),
      localDate: day(departure.localDate),
      endDate: day(departure.endDate) || undefined,
      status: oneOf(DEPARTURE_STATUSES.map(([status]) => status), departure.status, "available"),
      onlineSeats: whole(departure.onlineSeats),
      note: text(departure.note, 200) || undefined,
      origins: list(departure.origins).map(record).map((origin) => ({
        city: text(origin.city, 80),
        packages: list(origin.packages).map(record).filter(({ id }) => partId(id)).map((pack) => ({ id: partId(pack.id), name: text(pack.name, 80), priceINR: whole(pack.priceINR) })),
      })),
    })),
    featured: form.featured === true,
    ageLimit: form.ageLimit ? { min: whole(ages.min) ?? 0, max: whole(ages.max) ?? 0 } : undefined,
    brochure: brochure ? { href: brochure, fileName: `${slug || "trip"}.pdf` } : undefined,
  });
}

/** Tidies a draft for publishing: no stray spaces, no empty rows. */
export function finishTrip(trip: Trip): Trip {
  const kept = (value: string | undefined) => (value?.trim() ? trim(value) : undefined);
  const some = <T,>(items: T[]) => (items.length > 0 ? items : undefined);
  const labels = (items: Trip["packing"] = []) => some(both(items.map(({ label, value }) => [label, value])).map(([label, value]) => ({ label, value })));
  const { announcement, duration } = trip;
  return withoutUndefined<Trip>({
    ...trip,
    title: trim(trip.title), place: trim(trip.place), tone: trim(trip.tone), blurb: trim(trip.blurb),
    tagline: kept(trip.tagline), subtitle: kept(trip.subtitle), seoTitle: kept(trip.seoTitle), seoDescription: kept(trip.seoDescription), packingNote: kept(trip.packingNote),
    // Paragraphs stay.
    description: trip.description?.split(/\n\s*\n/).map(trim).filter(Boolean).join("\n\n") || undefined,
    audience: some(rows(trip.audience ?? [])), destinations: rows(trip.destinations),
    announcement: announcement && (announcement.title.trim() || announcement.text.trim()) ? { title: trim(announcement.title), text: trim(announcement.text) } : undefined,
    duration: duration?.days ? duration : undefined,
    images: trip.images.map((photo) => ({ ...photo, alt: trim(photo.alt) })),
    videos: some((trip.videos ?? []).map((clip) => ({ ...clip, alt: trim(clip.alt), caption: kept(clip.caption) }))),
    itinerary: some((trip.itinerary ?? []).filter((step) => [step.label, step.title, step.description].some((part) => part?.trim()))
      .map((step) => ({ ...step, label: kept(step.label), title: trim(step.title), description: trim(step.description) }))),
    inclusions: some(rows(trip.inclusions ?? [])), exclusions: some(rows(trip.exclusions ?? [])), pending: some(rows(trip.pending ?? [])),
    travelStay: labels(trip.travelStay), packing: labels(trip.packing),
    faq: some(both((trip.faq ?? []).map(({ question, answer }) => [question, answer])).map(([question, answer]) => ({ question, answer }))),
    departures: trip.departures.map((departure) => ({
      ...departure, note: kept(departure.note),
      origins: departure.origins.map(({ city, packages }) => ({
        city: trim(city), packages: packages.map((pack) => ({ ...pack, name: trim(pack.name) })).filter((pack) => pack.name || pack.priceINR !== undefined),
      })).filter(({ city, packages }) => city || packages.length > 0),
    })).sort((a, b) => a.localDate.localeCompare(b.localDate)),
  });
}

/** Everything that has to be fixed before a (finished) trip can go live. */
export function tripIssues(trip: Trip, now = Date.now()): Issue[] {
  const issues: Issue[] = [];
  const need = (at: TripSection, ok: unknown, message: string) => { if (!ok) issues.push({ at, text: message }); };
  const unique = (items: string[]) => new Set(items).size === items.length;
  need("basics", trip.title, "Add a title.");
  need("basics", isSlug(trip.slug), "Add a link: small letters, numbers and dashes only.");
  need("basics", trip.place, "Add the place.");
  need("basics", trip.destinations.length > 0, "Add at least one stop.");
  need("basics", trip.tone, "Add the type of trip.");
  need("basics", trip.blurb, "Add the short description.");
  need("basics", !trip.announcement || (trip.announcement.title && trip.announcement.text), "The announcement needs a title and a line.");
  need("photos", trip.images.length >= 4, "Choose at least 4 photos.");
  need("photos", [...trip.images, ...(trip.videos ?? [])].every(({ alt }) => alt), "Describe every photo and video.");
  need("photos", unique([...trip.images, ...(trip.videos ?? [])].map(({ src }) => src)), "The same photo or video is there twice.");

  const isOpen = trip.status === "published" || trip.status === "dates-announced";
  const today = indiaDay(now);
  const open = trip.departures.filter(({ localDate, status }) => status === "available" && localDate > today);
  need("booking", !isOpen || trip.duration?.days, "Add how many days it takes.");
  need("booking", !isOpen || open.length > 0, "Add an open date that's still to come, or choose “Dates coming soon”.");
  need("booking", unique(trip.departures.map(({ id }) => id)), "The same date is there twice. Remove one and add it again.");
  let paysOnline = false;
  for (const { localDate, endDate, status, onlineSeats, origins } of trip.departures) {
    const name = localDate || "One date";
    need("booking", localDate, "Every date needs a start day.");
    need("booking", !localDate || !endDate || endDate >= localDate, `${name}: the last day must be after the first.`);
    need("booking", unique(origins.map(({ city }) => city.toLowerCase())), `${name}: the same city is there twice.`);
    need("booking", origins.every(({ city, packages }) => city && packages.length > 0 && packages.every((pack) => pack.name)), `${name}: every city needs a name and a package, and every package a name.`);
    const packages = origins.flatMap((origin) => origin.packages);
    need("booking", unique(packages.map(({ id }) => id)), `${name}: a package is there twice. Remove one and add it again.`);
    if (trip.status !== "published" || status !== "available" || localDate <= today) continue;
    need("booking", origins.length > 0, `${name}: add a city with a package and price, or choose “Dates announced” for the trip.`);
    if (!onlineSeats) continue;
    paysOnline = true;
    need("booking", packages.every(({ priceINR }) => priceINR), `${name}: online payment needs a price above ₹0 on every package.`);
  }
  need("booking", !paysOnline || trip.ageLimit, "Online payment needs an age limit.");
  need("booking", !trip.ageLimit || (trip.ageLimit.min > 0 && trip.ageLimit.max < 100 && trip.ageLimit.min <= trip.ageLimit.max), "Set a real age range.");

  need("plan", (trip.itinerary ?? []).every(({ title, description }) => title && description), "Every day needs a title and a description.");
  need("travel", [...(trip.travelStay ?? []), ...(trip.packing ?? [])].every(({ label, value }) => label && value), "Fill in or remove the unfinished line.");
  need("faq", (trip.faq ?? []).every(({ question, answer }) => question && answer), "Every question needs an answer.");
  const lists: [TripSection, string, string[]][] = [
    ["basics", "stop", trip.destinations], ["basics", "line", trip.audience ?? []],
    ["included", "line", trip.inclusions ?? []], ["included", "line", trip.exclusions ?? []], ["included", "line", trip.pending ?? []],
    ["travel", "pickup line", (trip.travelStay ?? []).map(({ label }) => label)], ["travel", "packing line", (trip.packing ?? []).map(({ label }) => label)],
    ["faq", "question", (trip.faq ?? []).map(({ question }) => question)],
  ];
  for (const [at, name, items] of lists) need(at, unique(items), `The same ${name} is there twice.`);
  return issues;
}
export type TripSection = "basics" | "photos" | "booking" | "plan" | "included" | "travel" | "faq" | "google";

export const emptyTrip = (id: string, title: string): Trip => cleanTrip(id, { title, slug: slugFrom(title), tone: "Group trip" });

/** A new trip from an old one, without its dates or bookings. */
export function copyOfTrip(trip: Trip, id: string): Trip {
  const title = `${trip.title} (copy)`;
  return cleanTrip(id, { ...trip, title, slug: slugFrom(title), status: "coming-soon", featured: false, departures: [], announcement: undefined });
}
