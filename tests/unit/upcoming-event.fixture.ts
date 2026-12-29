import { img } from "@/lib/images";
import type { CommunityEvent } from "@/content/events";

/** A complete upcoming event, for tests only. Every detail is made up. */
export const upcomingEvent: CommunityEvent = {
  id: "demo-event",
  slug: "demo-event",
  title: "DEMO: Strangers & Stories 3.0",
  published: true,
  featured: true,
  status: "Coming soon",
  city: "Ahmedabad, Gujarat",
  category: "Evening storytelling meetup",
  startsAt: "2027-01-17T18:30:00+05:30",
  endsAt: "2027-01-17T21:30:00+05:30",
  venue: "Demo Café, Ahmedabad",
  priceINR: 299,
  cover: img("ss2-wide-01-evening-under-the-stars"),
  description: "One evening, a table of strangers and a story you write together.",
  intro: "Come alone or bring a friend. Start with an icebreaker, join a small group for the storytelling game, then stay for real stories over chai.",
  partners: [["After630", "A community in Ahmedabad that meets over stories, games and chai."]],
  activities: [],
  capacity: 40,
  details: {
    summary: "Meet new people, write a story together in a small group, and perform it for everyone.",
    included: ["Tea and snacks", "All games and story material", "A host for the whole evening"],
    notIncluded: ["Travel to the venue", "Any extra food or drinks you order"],
    plan: [
      { time: "6:30 pm", title: "Arrive and meet people", text: "Take a seat, have some chai and join a simple icebreaker." },
      { time: "7:00 pm", title: "Get your group", text: "Pick a chit. People with the same number are your team." },
      { time: "7:20 pm", title: "Write a story together", text: "Your team gets a situation and a mood, and makes a short story." },
      { time: "8:15 pm", title: "Perform it", text: "Each team tells its story. Funny and messy is fine." },
      { time: "8:50 pm", title: "Real stories and snacks", text: "Share something from your own life, or just listen." },
    ],
    goodToKnow: [
      "You can come alone. We put you in a group.",
      "You don’t need to prepare or bring anything.",
      "You don’t have to be a writer or a performer.",
    ],
    booking: ["Message us on WhatsApp.", "We tell you if seats are left and send the payment details.", "Pay, and we confirm your seat on WhatsApp."],
    refund: "DEMO RULE: full refund up to 2 days before the evening. No refund after that.",
  },
  faq: [
    ["Can I bring a friend?", "Yes. Each person needs their own seat."],
    ["What if I come late?", "You can still join, but you may miss the group making. Tell us on WhatsApp."],
  ],
};
