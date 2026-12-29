/**
 * QA-ONLY events, used to test online payment when AFTER630_TRIP_SOURCE=qa.
 * They open at their own URL and never appear in any list. All details are fictional.
 */
import type { CommunityEvent } from "@/content/events";
import { img } from "@/lib/images";

const base: Omit<CommunityEvent, "id" | "slug" | "title"> = {
  published: true,
  status: "Coming soon",
  city: "Ahmedabad, Gujarat",
  category: "QA fixture",
  startsAt: "2030-01-20T18:30:00+05:30",
  endsAt: "2030-01-20T21:30:00+05:30",
  venue: "QA Test Venue",
  priceINR: 299,
  capacity: 40,
  cover: img("ss2-wide-01-evening-under-the-stars"),
  description: "QA fixture event, used only for testing payments.",
  intro: "QA fixture event.",
  partners: [],
  activities: [],
  details: {
    summary: "A test event. It isn’t real.",
    included: ["QA inclusion"],
    notIncluded: ["QA exclusion"],
    plan: [{ time: "6:30 pm", title: "QA start", text: "QA fixture step." }],
    goodToKnow: ["QA note."],
    booking: ["Pay online, or message us on WhatsApp."],
    refund: "QA RULE: full refund up to 2 days before. No refund after that.",
  },
  faq: [],
};

export const qaEvents: CommunityEvent[] = [
  { ...base, id: "qa-pay-event", slug: "qa-pay-event", title: "[QA] Paid Test Evening", onlineBooking: { seats: 20, minAge: 18, maxAge: 35 } },
  // One seat, for the sold-out tests.
  { ...base, id: "qa-last-seat-event", slug: "qa-last-seat-event", title: "[QA] Last Seat Evening", onlineBooking: { seats: 1, minAge: 18, maxAge: 35 } },
];
