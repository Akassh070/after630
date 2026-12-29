import { videoManifest } from "@/content/images";
import { img, video, type VideoSource } from "@/lib/images";

/** What people need to know before they decide to come. Plain words, one short line each. */
export type EventDetails = {
  /** What the evening is, in one sentence. */
  summary: string;
  included: string[];
  notIncluded: string[];
  /** The evening in order. `time` as shown, e.g. "7:00 pm". */
  plan: { time: string; title: string; text: string }[];
  goodToKnow: string[];
  /** From first message to confirmed seat, one step per line. */
  booking: string[];
  /** What happens to the money if someone cancels: `eveningRefundRule` from legal/cancellation.ts. */
  refund: string;
};

/** Which clip on Cloudinary a recap video is, so the admin panel can change its poster frame. */
export type EventClip = { publicId?: string; posterAt?: number };

export type CommunityEvent = {
  /** Required while the event is upcoming: it can't be published without it (lib/events/status.ts). */
  details?: EventDetails;
  id: string;
  slug: string;
  title: string;
  published: boolean;
  featured?: boolean;
  status: "Coming soon" | "Sold out" | "Registrations closed" | "Completed" | "Cancelled";
  city: string;
  category: string;
  cover: ReturnType<typeof img>;
  description: string;
  intro: string;
  partners: [string, string][];
  activities: [string, string][];
  faq: [string, string][];
  game?: { situations: string[]; moods: string[] };
  /** ISO date for a day-only announcement, or an ISO timestamp with the event's offset. */
  startsAt?: string;
  endsAt?: string;
  venue?: string;
  /** The exact Google Maps link. Without it, the map link searches for the venue. */
  mapUrl?: string;
  priceINR?: number;
  /** About how many people come. */
  capacity?: number;
  /**
   * Turns on "Pay online". `seats` is how many can be sold on the website:
   * leave out seats sold on WhatsApp, the site can't see those. Only people
   * from minAge to maxAge (both included) can book.
   */
  onlineBooking?: { seats: number; minAge: number; maxAge: number };
  /** Every ticket was taken. Shown next to the status, and stays true after the event. */
  soldOut?: boolean;
  /** What happened, once the gathering is over. Real photos and video only. */
  recap?: {
    /** A short, factual summary: no invented quotes, names or numbers. */
    text: string;
    /** What people did, in one sentence, for the homepage. */
    short?: string;
    video?: VideoSource & EventClip;
    /** Event-page gallery, in the order of the evening. */
    gallery: ReturnType<typeof img>[];
    /** The homepage "Last gathering" photos (4). */
    highlights: ReturnType<typeof img>[];
  };
};

/**
 * The starting content only. The admin panel copies these into the database the
 * first time it is opened, and from then on events are edited there, not here.
 */
export const events: CommunityEvent[] = [
  {
    id: "stories-2",
    slug: "strangers-and-stories-2",
    title: "Strangers & Stories 2.0",
    published: true,
    featured: true,
    city: "Ahmedabad, Gujarat",
    category: "Evening storytelling meetup",
    status: "Completed",
    soldOut: true,
    startsAt: "2026-12-27",
    priceINR: 299,
    cover: img("ss2-wide-01-evening-under-the-stars"),
    description: "On 27 December 2026, guests in Ahmedabad made up new identities, wrote a story in small groups and took the mic to perform it.",
    intro: "Everyone starts with an imaginary identity. Each group builds a story with those characters and performs it. Then the talk turns to real life. The ticket was ₹299, with tea and snacks included.",
    partners: [
      ["After630", "Stories from solo journeys, unexpected encounters and the gatherings that started it all."],
      ["Likhit Community", "How reading and writing shape our choices, goals and dreams."],
    ],
    activities: [
      ['Let’s break the ice','Make up a name, an occupation and a surprising detail. Introduce your imaginary self.'],
      ['Find your group','Draw a chit. Match its colour or number with the people who’ll help you tell a story.'],
      ['The storytelling game','Draw a travel situation and a mood. Create a story together using your new identities, then perform it as a group.'],
      ['Real stories & experiences','Hear how books and writing shape our goals, and how travelling solo led to After630.'],
      ['Open discussion','What changed your life more, a person, a book or a journey? Bring your own answer.'],
      ['Travel Vision Board with Likhit Collective','Spend 30 guided minutes making a digital board of the places you want to see and the things you want to do there.'],
      ['Meet the communities','Hear what After630 is planning next, and see Likhit’s 2027 Goals & Dreams Calendar.'],
      ['The happy ending','Leave an anonymous note for someone you met, join the closing activity and take a group photo.'],
    ],
    game: {
      situations: ["Four strangers stuck in a mountain village", "A backpack, ₹500 and an unknown city", "A trip where nobody knows the destination", "A trip that went completely wrong"],
      moods: ["Comedy", "Suspense", "Romance", "Horror", "Sadness"],
    },
    recap: {
      text: "Strangers & Stories 2.0 was sold out. Under star lanterns in an open-air courtyard in Ahmedabad, guests formed story teams, wrote a story together and took the mic to perform it.",
      short: "They started with made-up identities, wrote stories in small groups and took the mic to perform them.",
      // Poster: the title card ("Strangers & Stories 2.0 · Ahmedabad · 27 December 2026").
      video: { ...video("ss2-highlight", { audio: true, posterAt: 2.5 }), publicId: videoManifest["ss2-highlight"].publicId, posterAt: 2.5 },
      gallery: [
        img("ss2-01-evening-under-the-stars"),
        img("ss2-03-crowd-settling-in"),
        img("ss2-10-host-opening"),
        img("ss2-15-breaking-the-ice"),
        img("ss2-22-new-friends"),
        img("ss2-24-easy-laughs"),
        img("ss2-26-team-writing"),
        img("ss2-27-writing-together"),
        img("ss2-29-writing-the-story"),
        img("ss2-30-story-team"),
        img("ss2-42-reading-aloud"),
        img("ss2-35-mic-moment"),
        img("ss2-38-storyteller-with-mic"),
        img("ss2-46-acting-it-out"),
        img("ss2-33-big-smile"),
        img("ss2-14-likhit-host-laughing"),
        img("ss2-50-likhit-prints-table"),
        img("ss2-49-applause"),
      ],
      highlights: [
        img("ss2-15-breaking-the-ice"),
        img("ss2-26-team-writing"),
        img("ss2-38-storyteller-with-mic"),
        img("ss2-49-applause"),
      ],
    },
    faq: [
      ["Do I need to be a reader or a traveller?", "No. People from different backgrounds come, and you don’t need to prepare anything."],
      ["How are groups formed?", "Everyone draws a numbered or coloured chit. Matching chits form a group."],
      ["Will we perform together?", "Yes, as a group. Each team performs the story it made up, using the characters from the introductions."],
      ["Is food included?", "Tea and snacks were included in the ticket for 2.0. Each event page lists what you get."],
    ],
  },
];
