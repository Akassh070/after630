import { img } from "@/lib/images";

export type CommunityEvent = {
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
  capacity?: number;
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
    status: "Coming soon",
    startsAt: "2026-12-27",
    priceINR: 299,
    cover: img("pages-archive-02-shared-table"),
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
    faq: [
      ["Do I need to be a reader or a traveller?", "Curiosity is a good starting point. The evening brings together people from different backgrounds."],
      ["How are groups formed?", "Everyone draws a numbered or coloured chit. Matching chits form a group."],
      ["Will we perform together?", "Yes. Each group creates and performs a story using the characters from the introductions."],
      ["Is food included?", "Yes. Tea and snacks are included in the ticket."],
    ],
  },
];
