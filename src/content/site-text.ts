import { faqItems } from "@/content/faq";
import { img } from "@/lib/images";
import { slugFrom } from "@/lib/content/form";
import type { SiteText } from "@/lib/site/types";

/**
 * Starting text for an empty database. After that, all of this is edited in the
 * admin panel under Website and this file does nothing. The exception: FAQ
 * answers with a `rule` always come from content/faq.ts.
 */
export const siteText: SiteText = {
  id: "site",
  slug: "website",
  title: "Website text",
  whatsappNumber: "917016617715",
  instagramUrl: "https://www.instagram.com/after630club",
  tagline: "A community built around shared experiences.",
  announcement: { on: false, title: "", text: "" },
  plan: {
    title: "First the city. Then the road.",
    text: "We meet in Ahmedabad first. Next come short trips nearby, so you can travel with people you already know. Longer journeys come after that.",
  },
  events: {
    planNote: "This was the plan at Strangers & Stories 2.0. Each evening may be a little different.",
    steps: [
      ["Break the ice", "Make up a name, a job and one surprising detail. Then introduce that person to the room."],
      ["Get your group", "Draw a chit. People whose chits match yours are your team."],
      ["Write a story and perform it", "Your team gets a travel situation and a mood. You make up a short story and perform it together."],
      ["Share real stories", "Then the talk turns to real life: a person, a book or a journey that changed something for you."],
    ],
    next: "Social meetups, where you meet someone new over one good question. We haven’t held one yet.",
    first: {
      title: "Strangers & Stories 1.0",
      text: "Our first evening. Strangers sat together to share stories and talk.",
      photo: img("pages-archive-01-gathering"),
      caption: "Illustration of a community gathering",
    },
  },
  about: {
    title: "We started with strangers around a table.",
    intro: "After630 is a community in Ahmedabad. For one evening, people who don’t know each other sit in small groups, write a story together and perform it.",
    photos: [img("ss2-30-story-team"), img("ss2-49-applause")],
    opening: ["If most of the people you know are from your office,", "come and meet some new ones."],
    chaptersTitle: "First the city. Then the road.",
    chaptersText: "We meet in Ahmedabad first. Then we travel with the people we’ve met.",
    now: {
      label: "Now · Evenings in Ahmedabad",
      title: "We meet over stories.",
      text: "Our first evening was Strangers & Stories 1.0. At 2.0, guests wrote stories in small groups and took the mic to perform them. We plan to meet every month.",
      photo: img("ss2-22-new-friends"),
    },
    next: {
      label: "Next · Group trips",
      title: "Then we travel together.",
      text: "Short trips nearby come first, so you can go with people you already know. Longer journeys come after that.",
      photo: img("pages-about-chapter-02"),
    },
    expectTitle: "What to expect when you come.",
    expectText: "We plan our evenings with working professionals in mind. You don’t need to be a writer or a performer.",
    promises: [
      ["You can come alone.", "You don’t need to know anyone. An icebreaker starts the evening, and you’re put into a small group."],
      ["This is not a dating event.", "Nobody is matched up. People come for the stories, the games and to make friends."],
      ["You see the details before you pay.", "The date, price, plan and refund rule are shared first. If something isn’t fixed yet, we say so."],
    ],
    closing: "Come and meet us.",
  },
  faq: faqItems.map(({ rule, category, question, answer }) => ({ id: rule ?? slugFrom(question), category, question, answer })),
  homeFaq: [
    "Is this a dating event?", "Is it for working professionals?", "Can I come alone?", "What happens in an evening?", "How much does it cost?", "How do I book a seat for an evening?",
  ].map(slugFrom).concat("rule-age"),
};
