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
  /** What happens to the money if someone cancels. */
  refund: string;
};

export type CommunityEvent = {
  /** Required while the event is upcoming: the build fails without it (lib/events/repository.ts). */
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
  priceINR?: number;
  /** About how many people come. */
  capacity?: number;
  /** Every ticket was taken. Shown next to the status, and stays true after the event. */
  soldOut?: boolean;
  /** What happened, once the gathering is over. Real photos and video only. */
  recap?: {
    /** A short, factual summary: no invented quotes, names or numbers. */
    text: string;
    video: VideoSource;
    /** Event-page gallery, in the order of the evening (16 to 20 photos). */
    gallery: ReturnType<typeof img>[];
    /** The homepage "Last gathering" photos (4). */
    highlights: ReturnType<typeof img>[];
  };
};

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
    description: "Some explore the world through books. Some through travel. For one evening, we explore it together.",
    intro: "Come as a reader, a traveller or someone curious about meeting people. Start with an imaginary identity. Your group will build and perform a story together before the conversation turns to real life. Tea and snacks are included.",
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
      ['Travel Vision Board with Likhit Collective','Dreaming of your next adventure? In this guided 30-minute activity, you’ll create a digital travel vision board featuring the destinations you want to explore, experiences you want to have, and memories you want to make. Bring your travel dreams together in one place as a visual reminder of the adventures waiting for you.'],
      ['Meet the communities','Get to know After630’s upcoming trips and Likhit’s 2027 Goals & Dreams Calendar.'],
      ['The happy ending','Leave an anonymous note for someone you met, join the closing activity and take a group photo.'],
    ],
    game: {
      situations: ["Four strangers stuck in a mountain village", "A backpack, ₹500 and an unknown city", "A trip where nobody knows the destination", "A trip that went completely wrong"],
      moods: ["Comedy", "Suspense", "Romance", "Horror", "Sadness"],
    },
    recap: {
      text: "Strangers & Stories 2.0 was sold out. Under star lanterns in an open-air courtyard in Ahmedabad, guests formed story teams, wrote a story together and took the mic to perform it.",
      // Poster: the title card ("Strangers & Stories 2.0 · Ahmedabad · 27 December 2026").
      video: video("ss2-highlight", { audio: true, posterAt: 2.5 }),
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
      ["Do I need to be a reader or a traveller?", "Curiosity is a good starting point. The evening brings together people from different backgrounds."],
      ["How are groups formed?", "Everyone draws a numbered or coloured chit. Matching chits form a group."],
      ["Will we perform together?", "Yes. Each group creates and performs a story using the characters from the introductions."],
      ["Is food included?", "Yes. Tea and snacks are included in the ticket."],
    ],
  },
];
