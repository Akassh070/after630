/**
 * FAQ copy, based on the owner-supplied After 6:30 Website Policies
 * (18 Nov 2026), plus site-specific answers on age, home cities and
 * WhatsApp booking. Keep answers consistent with src/content/legal/*.
 */
import { eveningRefundRule } from "./legal/cancellation";

export type FaqCategory = "Community Evenings" | "Booking & Payments" | "Cancellations" | "Trips" | "During the Trip";

export const faqCategories: FaqCategory[] = ["Community Evenings", "Booking & Payments", "Cancellations", "Trips", "During the Trip"];

/** In the order people see them on /faq: what a first-time guest asks comes first. */
export const faqItems: { category: FaqCategory; question: string; answer: string }[] = [
  // Community Evenings
  {
    category: "Community Evenings",
    question: "Is this a dating event?",
    answer:
      "No. People come to share stories, play games and meet others as friends. There is no matchmaking.",
  },
  {
    category: "Community Evenings",
    question: "Can I come alone?",
    answer:
      "Yes. You don't need to know anyone. The evening starts with an icebreaker, and you're put into a small group for the storytelling game. You can also bring a friend.",
  },
  {
    category: "Community Evenings",
    question: "Is it for working professionals?",
    answer:
      "Yes, we plan our evenings with working professionals in mind. You don't need to be a writer or a performer.",
  },
  {
    category: "Community Evenings",
    question: "What happens in an evening?",
    answer:
      "At Strangers & Stories 2.0, guests made up identities, wrote a story in small groups, performed it and then shared real stories. Each evening may be a little different.",
  },
  {
    category: "Community Evenings",
    question: "How much does it cost?",
    answer:
      "Strangers & Stories 2.0 was ₹299 per person, with tea and snacks included. The price of each evening is shared along with its date.",
  },
  {
    category: "Community Evenings",
    question: "When is the next evening?",
    answer:
      "We plan to meet every month in Ahmedabad. Any fixed date is on the Community page. You can also message us on WhatsApp and we'll tell you when the next one is fixed.",
  },
  {
    category: "Community Evenings",
    question: "How do I book a seat for an evening?",
    answer:
      "Open the event page and pay online if you see that option, or message us on WhatsApp.",
  },
  {
    category: "Community Evenings",
    question: "Is there an age limit?",
    answer:
      "Some evenings and trips have one. It's shown on the event or trip page before you book, and it applies to everyone in your booking. Please carry an ID that shows your age. If the ID shows an age outside the limit, that person can't join and their seat isn't refunded.",
  },
  {
    category: "Community Evenings",
    question: "Do I need to be a reader or a traveller?",
    answer:
      "No. People from different backgrounds come together.",
  },
  {
    category: "Community Evenings",
    question: "What is After630?",
    answer:
      "A community in Ahmedabad. We bring people together through storytelling evenings, with short group trips to follow.",
  },

  // Booking & Payments
  {
    category: "Booking & Payments",
    question: "How can I pay online?",
    answer:
      "By UPI, card or net banking, on the secure payment page of our payment partner, Cashfree. You pay the full amount at once. After630 never sees or stores your card number, CVV, UPI PIN or banking password.",
  },
  {
    category: "Booking & Payments",
    question: "When is my seat confirmed?",
    answer:
      "As soon as your payment is received. An enquiry alone doesn't reserve a seat. If you pay online, you see a booking ID: save it or send it to us on WhatsApp. If you pay through WhatsApp, we confirm in writing, so keep your payment receipt until then.",
  },
  {
    category: "Booking & Payments",
    question: "What if someone takes the last seat while I'm paying?",
    answer:
      "The first payment gets the seat. If yours comes just after, your full payment is refunded automatically.",
  },
  {
    category: "Booking & Payments",
    question: "Can I book for my friends too?",
    answer:
      "Yes. In one online booking you can take up to 6 seats for an evening or 12 for a trip, if that many are left. We need your phone number and profession, and everyone's name and age.",
  },
  {
    category: "Booking & Payments",
    question: "Money left my account but my booking isn't confirmed. What should I do?",
    answer:
      "Please don't pay again. Open your booking page and wait a few minutes: it checks your payment and updates by itself. If it still isn't confirmed, message us on WhatsApp with your booking ID.",
  },
  {
    category: "Booking & Payments",
    question: "I closed the page. How do I find my booking?",
    answer:
      "Open the event or trip page again in the same browser. It shows a link to your booking. If you don't see it, message us on WhatsApp from the number you booked with.",
  },
  {
    category: "Booking & Payments",
    question: "Are taxes included in the price?",
    answer:
      "We tell you the price before your booking is confirmed. If any tax or extra charge applies, we tell you that too.",
  },

  // Cancellations
  {
    category: "Cancellations",
    question: "Can I cancel my booking for an evening?",
    answer:
      `Yes. ${eveningRefundRule} Send us a message on WhatsApp, with your booking ID if you have one.`,
  },
  {
    category: "Cancellations",
    question: "Can I cancel my booking for a trip?",
    answer:
      "Yes, message us on WhatsApp. You get back 90% of the package amount if you cancel 30 days or more before departure, 50% at 15–29 days and 25% at 7–14 days. There is no refund within 7 days. See Cancellation & Refunds for the full policy.",
  },
  {
    category: "Cancellations",
    question: "How long do refunds take?",
    answer:
      "We usually start an approved refund within 7–10 business days, to your original payment method. Your bank may take more time to show it. If you paid online but the last seat had just gone, the refund starts automatically and you don't need to ask.",
  },
  {
    category: "Cancellations",
    question: "What if After630 cancels an evening or a trip?",
    answer:
      "We'll tell you and offer a refund of the amount received. We may also offer another event, trip or date, if you agree to it.",
  },
  {
    category: "Cancellations",
    question: "Can I give my booking to someone else?",
    answer:
      "Ask us first. We may allow it in writing, depending on availability, supplier rules and any charges that apply.",
  },

  // Trips
  {
    category: "Trips",
    question: "Do you run trips too?",
    answer:
      "Trips are our next step. We're building the community in Ahmedabad first, then come short trips nearby, and longer journeys after that. When a trip opens, you'll find it on the Trips page.",
  },
  {
    category: "Trips",
    question: "Can I join a trip alone?",
    answer:
      "Yes. Our group trips are planned so that people can come on their own. You can meet us at an evening in Ahmedabad first.",
  },
  {
    category: "Trips",
    question: "Who can travel with After630?",
    answer:
      "Working professionals, solo travellers, friends and couples. We plan trips with ages 20 to 40 in mind. If a trip has its own age limit, it's on the trip page.",
  },
  {
    category: "Trips",
    question: "How can I book a trip?",
    answer:
      "Open the trip's page. If you see Pay online, choose your date, city and package, fill in your details and pay there. Or tap Enquire on WhatsApp and we'll share the payment details.",
  },
  {
    category: "Trips",
    question: "What is included in the package price?",
    answer:
      "It's different for each trip. The trip page lists the stay, transport, meals and activities that are included. Travel to the meeting point is usually not included.",
  },
  {
    category: "Trips",
    question: "I don't live near the departure city. Can I still join?",
    answer:
      "Yes, from anywhere. Each trip starts from a set meeting point, and you plan your own travel there. If you're coming from far away, arriving the day before is easiest.",
  },
  {
    category: "Trips",
    question: "Can I customise a trip?",
    answer:
      "We can help with custom and private group trips, depending on the destination, availability and what you need. Message us on WhatsApp to talk about it.",
  },

  // During the Trip
  {
    category: "During the Trip",
    question: "Will I receive a detailed itinerary?",
    answer:
      "Yes. Once your booking is confirmed, we send the travel schedule, stay details, inclusions, important instructions and any updates.",
  },
  {
    category: "During the Trip",
    question: "What should I carry?",
    answer:
      "We share a packing list before departure. It usually includes comfortable clothes, suitable shoes, personal essentials, ID documents and anything the destination needs.",
  },
  {
    category: "During the Trip",
    question: "What happens if the weather affects the trip?",
    answer:
      "Safety comes first. Weather, road conditions or local authorities can affect mountain trips, treks and outdoor activities, so we may change, replace or cancel an activity when necessary.",
  },
  {
    category: "During the Trip",
    question: "Do you provide travel insurance?",
    answer:
      "It's not included unless the trip's inclusions say so. We strongly recommend arranging your own before departure.",
  },
  {
    category: "During the Trip",
    question: "How can I contact the team during the trip?",
    answer:
      "Before departure, we send you the trip coordinator's number and emergency contact details.",
  },
];

/** The homepage FAQ, in order: only what a first-time visitor asks about an evening. The rest stay on /faq. */
export const homeFaqItems = [
  "Is this a dating event?",
  "Is it for working professionals?",
  "Can I come alone?",
  "What happens in an evening?",
  "How much does it cost?",
  "How do I book a seat for an evening?",
  "Is there an age limit?",
].map((question) => {
  const item = faqItems.find((faq) => faq.question === question);
  if (!item) throw new Error(`Homepage FAQ not found in faqItems: ${question}`);
  return item;
});
