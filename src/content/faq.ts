import { eveningRefundRule } from "./legal/cancellation";

/**
 * FAQ copy, based on the owner-supplied After 6:30 Website Policies
 * (18 Nov 2026), plus site-specific answers on age, home cities and
 * WhatsApp booking. Keep answers consistent with src/content/legal/*.
 */
export type FaqCategory = "About" | "Community Evenings" | "Booking & Payments" | "During the Trip" | "Cancellations";

export const faqCategories: FaqCategory[] = ["About", "Community Evenings", "Booking & Payments", "During the Trip", "Cancellations"];

export const faqItems: { category: FaqCategory; question: string; answer: string }[] = [
  // About
  {
    category: "About",
    question: "What is After630?",
    answer:
      "After630 is a community in Ahmedabad. We bring people together through storytelling evenings and local gatherings, with short group trips to follow.",
  },
  {
    category: "About",
    question: "Who can travel with After630?",
    answer:
      "Our trips are designed for working professionals, solo travellers, friends, couples and anyone who enjoys exploring new places and meeting new people. They're planned with travellers aged 20 to 40 in mind. Any specific age requirements are listed on each trip page.",
  },
  {
    category: "About",
    question: "Can I join a trip alone?",
    answer:
      "Absolutely. Our group trips are designed for people travelling on their own, and the experiences are built to help you connect, make new friends and create memories together.",
  },
  {
    category: "About",
    question: "Are your trips suitable for couples and friends?",
    answer:
      "Yes. You can join on your own, as a couple or with a group of friends, subject to availability and the trip's booking conditions.",
  },
  {
    category: "About",
    question: "I don't live near the departure city. Can I still join?",
    answer:
      "Yes. Travellers can join from anywhere, including Ahmedabad, Delhi, Jaipur, Mumbai, Pune and Bengaluru. Each trip starts from a set meeting point, and you plan your own travel there. If you're coming from far away, arriving the day before is the easiest option.",
  },

  // Community Evenings (the homepage shows this category)
  {
    category: "Community Evenings",
    question: "Can I come alone?",
    answer:
      "Yes. You don't need to know anyone. The evening starts with an icebreaker, and you're put into a small group for the storytelling game. You can also bring a friend.",
  },
  {
    category: "Community Evenings",
    question: "What happens in an evening?",
    answer:
      "At Strangers & Stories 2.0, guests broke the ice with made-up identities, wrote a story in small groups, performed it together and then shared real stories. Each evening may be a little different.",
  },
  {
    category: "Community Evenings",
    question: "When is the next evening?",
    answer:
      "We plan to meet every month in Ahmedabad. Message us on WhatsApp and we'll tell you as soon as the next date is fixed. Any confirmed date is also shown on the Community page.",
  },
  {
    category: "Community Evenings",
    question: "How much does it cost?",
    answer:
      "Strangers & Stories 2.0 was ₹299 per person, with tea and snacks included. The price of each evening is shared along with its date.",
  },
  {
    category: "Community Evenings",
    question: "Do I need to be a reader or a traveller?",
    answer: "No. Curiosity is enough. People from different backgrounds come together.",
  },
  // Update this answer when a trip is published.
  {
    category: "Community Evenings",
    question: "Do you run trips too?",
    answer:
      "Not yet. We're building the community in Ahmedabad first. Short trips nearby come next, and longer journeys after that. No trip is open right now.",
  },

  // Booking & Payments
  {
    category: "Booking & Payments",
    question: "How can I book a trip?",
    answer:
      "When a trip is open, go to its page and tap Enquire on WhatsApp. WhatsApp opens with your trip details filled in. Send it, and our team will share the payment details and confirm your seat.",
  },
  {
    category: "Booking & Payments",
    question: "When is my seat reserved?",
    answer:
      "As soon as your payment is received. Tap Enquire on WhatsApp on the trip page, send the WhatsApp message, and our team will share the payment details and confirm your seat in writing.",
  },
  {
    category: "Booking & Payments",
    question: "How do I confirm my booking?",
    answer:
      "Your booking is confirmed only after the required payment has been received and After630 has shared your confirmation. Keep your payment acknowledgement until it arrives.",
  },
  {
    category: "Booking & Payments",
    question: "What is included in the package price?",
    answer:
      "Inclusions vary from trip to trip. Accommodation, transport, meals, activities and experiences are listed clearly on each trip page. Travel to the trip's meeting point is usually not included.",
  },
  {
    category: "Booking & Payments",
    question: "Are taxes included in the price?",
    answer:
      "All prices are communicated before your booking is confirmed. Any applicable taxes, extra charges and payment conditions will be specified wherever they apply.",
  },
  {
    category: "Booking & Payments",
    question: "Can I customise a trip?",
    answer:
      "Yes. We can help with customised travel experiences and private group trips, depending on the destination, availability and your requirements. Message us on WhatsApp to discuss it.",
  },

  // During the Trip
  {
    category: "During the Trip",
    question: "Will I receive a detailed itinerary?",
    answer:
      "Yes. Confirmed travellers receive the trip information they need, including travel schedules, accommodation details, inclusions, important instructions and any updates.",
  },
  {
    category: "During the Trip",
    question: "What should I carry?",
    answer:
      "We share a recommended packing list before departure. It usually includes comfortable clothing, suitable footwear, personal essentials, ID documents and items specific to the destination.",
  },
  {
    category: "During the Trip",
    question: "What happens if the weather affects the trip?",
    answer:
      "Mountain trips, treks and outdoor activities can be affected by weather, road conditions or local authorities. Safety comes first, so we may modify, replace or cancel an activity when necessary.",
  },
  {
    category: "During the Trip",
    question: "Do you provide travel insurance?",
    answer:
      "Travel insurance is not included unless a trip's inclusions say so. We strongly recommend arranging suitable travel insurance before departure.",
  },
  {
    category: "During the Trip",
    question: "How can I contact the team during the trip?",
    answer:
      "Confirmed travellers receive the trip coordinator's contact details and emergency communication information before departure.",
  },

  // Cancellations
  {
    category: "Cancellations",
    question: "Can I cancel my booking for an evening?",
    answer:
      `Yes. ${eveningRefundRule} Send us a message on WhatsApp.`,
  },
  {
    category: "Cancellations",
    question: "Can I cancel my trip booking?",
    answer:
      "Yes. Send your cancellation request in writing through our official WhatsApp number. Refunds depend on how far ahead you cancel: 90% of the package amount at 30 days or more before departure, 50% at 15–29 days, 25% at 7–14 days, and no refund within 7 days. See Cancellation & Refunds for the full policy.",
  },
  {
    category: "Cancellations",
    question: "Can I transfer my booking to someone else?",
    answer:
      "Transfers may be allowed with prior written approval from After630, subject to availability, supplier requirements and any applicable charges.",
  },
  {
    category: "Cancellations",
    question: "What if After630 cancels a trip?",
    answer:
      "If we cancel a confirmed trip, we'll inform you and offer either a refund of the amount received or an alternative trip or date, if you agree to it.",
  },
  {
    category: "Cancellations",
    question: "How long do refunds take?",
    answer:
      "Approved refunds are ordinarily initiated within 7–10 business days, usually to your original payment method. The time it takes to reach your account depends on your bank or payment provider.",
  },
  {
    category: "Cancellations",
    question: "How can I get more information?",
    answer:
      "For bookings, trip details and help, message us on our official WhatsApp number or visit the Contact page.",
  },
];

/** The homepage FAQ: only what a first-time visitor asks about an evening. */
export const homeFaqItems = faqItems.filter((item) => item.category === "Community Evenings");
