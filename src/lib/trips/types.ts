/**
 * Trip data model. This is the only shape trip data is allowed to take;
 * do not add ad-hoc fields to components instead of here.
 */

export type TripStatus =
  | "draft"
  | "coming-soon"
  | "dates-announced"
  | "published"
  | "sold-out"
  | "postponed"
  | "cancelled"
  | "completed";

export type TripCategory = "mountain" | "road" | "weekend" | "culture";

export type TripRegion = "north" | "south" | "east" | "west";

export type DepartureStatus = "available" | "sold-out" | "postponed" | "cancelled";

export type TripPackage = {
  id: string;
  name: string;
  /** INR, whole rupees. Omit entirely when not confirmed — never default to 0. */
  priceINR?: number;
  inclusions?: string[];
};

export type TripOrigin = {
  city: string;
  packages: TripPackage[];
};

export type TripDeparture = {
  id: string;
  /** Start date in YYYY-MM-DD format. */
  localDate: string;
  /** End date in YYYY-MM-DD format when the full date range is published. */
  endDate?: string;
  status: DepartureStatus;
  /**
   * Seats that can be sold on the website for this date. Needs `Trip.ageLimit`
   * and a package price too; without them the date is WhatsApp-only. Leave out
   * seats sold on WhatsApp, the site can't see those.
   */
  onlineSeats?: number;
  /** Plain-language travel days shown under the date, e.g. "Leave Thursday evening, back Monday morning". */
  note?: string;
  origins: TripOrigin[];
};

export type TripImage = {
  src: string;
  alt: string;
  licensedForUse: boolean;
  fit?: "contain";
  /** CSS object-position focal point, carried over from the image manifest. */
  position?: string;
};

/** A short silent clip from the real trip/stay — build with `video(key)` from src/lib/images.ts. */
export type TripVideo = {
  src: string;
  poster: string;
  alt: string;
  caption?: string;
};

export type TripItineraryDay = {
  day: number;
  /** Replaces "Day N" for travel legs that aren't a full day, e.g. "Departure evening". */
  label?: string;
  title: string;
  description: string;
};

export type TripFaqItem = {
  question: string;
  answer: string;
};

export type Trip = {
  id: string;
  slug: string;
  title: string;
  tagline?: string;
  /**
   * Descriptive second line of the trip page's H1 (e.g. "A 5-Day Himachal
   * Group Trip from Chandigarh"). `title` stays the short brand name used in
   * cards and WhatsApp messages; this carries the search keywords.
   */
  subtitle?: string;
  /** <title> for the trip page (the site appends " — After630"). Falls back to `title`. */
  seoTitle?: string;
  /** Meta description for the trip page. Falls back to `blurb`. */
  seoDescription?: string;
  /** "Who this trip is for" bullets shown in the overview. */
  audience?: string[];
  region?: TripRegion;
  destinations: string[];
  place: string;
  category: TripCategory;
  tone: string;
  /** One honest headline about this trip, e.g. that it's our first. Shown on the homepage and trip page. */
  announcement?: { title: string; text: string };
  status: TripStatus;
  /** Per-person price in whole rupees when departures have no priced packages. */
  priceINR?: number;
  duration?: { days?: number; nights?: number };
  description?: string;
  blurb: string;
  images: TripImage[];
  /** Real clips shown in the "Real moments" section; omit when there are none. */
  videos?: TripVideo[];
  /** Local fallback art shown if the remote image fails or is disabled. */
  fallbackImage: string;
  itinerary?: TripItineraryDay[];
  inclusions?: string[];
  exclusions?: string[];
  /** Details the team hasn't confirmed yet, gathered in one "Still being confirmed" box. */
  pending?: string[];
  travelStay?: { label: string; value: string }[];
  /** "What to pack" groups, shown under the travel & stay details. */
  packing?: { label: string; value: string }[];
  /** Short note under the packing list, e.g. about snow or trek readiness. */
  packingNote?: string;
  faq?: TripFaqItem[];
  departures: TripDeparture[];
  /** Who can book online, both ages included. */
  ageLimit?: { min: number; max: number };
  policyUrls?: { terms?: string; cancellation?: string };
  /** Downloadable itinerary PDF, served from /public (e.g. "/downloads/trip.pdf"). */
  brochure?: { href: string; fileName: string; sizeLabel?: string };
  published: boolean;
  featured?: boolean;
};
