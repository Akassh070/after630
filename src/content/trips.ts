import type { Trip } from "@/lib/trips/types";
import { img, video } from "@/lib/images";

// Real photos from the After630 Mountain House. The first four fill the trip
// page's gallery grid; all of them rotate in the trip-card slideshows.
const himachalPhotos = [
  img("himachal-village-trail"),
  img("himachal-traditional-house"),
  img("himachal-hillside-village"),
  img("himachal-stay-exterior"),
  img("himachal-mountain-house-sign"),
  img("himachal-log-wall-sign"),
];

/** Starting trips for an empty database. After that, trips are edited in the admin panel and this file does nothing. */
export const realTrips: Trip[] = [
  {
    id: "15-strangers-and-stories",
    slug: "15-strangers-and-stories",
    title: "15 Strangers & Stories",
    tagline: "Sainj Valley, Himachal Pradesh",
    subtitle: "Three days in Sainj Valley from Delhi",
    seoTitle: "15 Strangers & Stories · Sainj Valley from Delhi",
    seoDescription: "Explore Sainj Valley with After630. Three days in Himachal, two nights near Raila and overnight travel from Delhi both ways. January 2027 departures.",
    audience: [
      "Come solo or bring a friend. Meet the group over village challenges, music and a movie under one roof.",
      "Plan for two overnight drives and a day on foot near Pundrik Lake. Ask us about the trail before you decide.",
    ],
    destinations: ["Sainj Valley", "Himachal Pradesh", "Raila", "Deohri", "Shangarh", "Shenshar"],
    place: "Sainj Valley, Himachal Pradesh",
    category: "mountain",
    region: "north",
    tone: "Mountain group trip",
    announcement: {
      title: "This is our first trip.",
      text: "We’ve spent evenings together in the city. Now we’re going to the mountains for the first time, and you can be in the first group.",
    },
    status: "draft",
    priceINR: 9999,
    duration: { days: 3, nights: 2 },
    blurb: "Three days in Sainj Valley, two nights near Raila. Follow village trails, share stories by the bonfire and settle in for Tamasha Night. Overnight travel from Delhi both ways.",
    description:
      "Leave Delhi in the evening and wake up in the hills of Himachal. Over three days, walk the meadows above Raila, team up for challenges in Deohri and explore the trail towards Pundrik Lake. The first evening brings live music by the fire. On the second, we’ll watch Tamasha together.\n\nThe plan includes two nights near Raila plus two nights on the road. The stops below may change with weather, road access and the pace of the group.",
    images: himachalPhotos.map((photo) => ({ ...photo, licensedForUse: true })),
    videos: [
      { ...video("himachal-sunset-dog"), caption: "Sunset from the meadow" },
      { ...video("himachal-meadow-dogs"), caption: "Morning with the mountain dogs" },
    ],
    fallbackImage: "/brand/after630-og-square.png",
    itinerary: [
      {
        day: 0,
        label: "Departure evening",
        title: "Overnight from Delhi to Raila",
        description: "We plan to leave Delhi at 6 pm. Joining in Chandigarh? Expect a pickup between midnight and 2 am the following morning. We’ll confirm the meeting points and times before departure.",
      },
      {
        day: 1,
        title: "Raila meadows, waterfall and bonfire",
        description: "Arrive near Raila around 7 am, freshen up and have breakfast. Walk out to the meadows for sweeping mountain views, then return for lunch at your own expense. Visit Rupi Raila Waterfall and Laxmi Narayan Temple, with a village walk if time allows. After dinner, gather for live music, games and a bonfire.",
      },
      {
        day: 2,
        title: "Deohri village and the Pundrik Lake trek",
        description: "After breakfast, get to know Deohri through small team challenges. In the afternoon, trek towards Pundrik Lake and the waterfall if trail conditions allow. Return for dinner and Tamasha Night, our group movie screening.",
      },
      {
        day: 3,
        title: "Shangarh, Shenshar and the road home",
        description: "Pack up after breakfast and explore Shangarh’s meadows. If the roads and timing allow, continue to Shenshar village and Manurishi Temple. Have dinner before the overnight drive back to Delhi.",
      },
      {
        day: 4,
        label: "Return morning",
        title: "Morning arrival in Delhi",
        description: "We expect to reach Delhi in the morning. Wait for the confirmed arrival window before arranging onward travel.",
      },
    ],
    inclusions: [
      "Two nights near Raila.",
      "Three breakfasts and three dinners, including dinner before the return drive.",
      "Group travel from Delhi and back, with local transfers.",
    ],
    exclusions: [
      "Lunches, snacks, drinks and personal expenses.",
      "Entry, guide and activity fees unless listed in the final package.",
    ],
    pending: [
      "The exact stay and room arrangement.",
      "Vehicle and route.",
      "Return drop in Chandigarh.",
    ],
    travelStay: [
      { label: "Delhi", value: "Planned departure at 6 pm. You’re back in the morning, after the last overnight drive." },
      { label: "Chandigarh", value: "Pickup planned between midnight and 2 am, the night we leave Delhi." },
    ],
    packing: [
      { label: "Warm layers", value: "Thermal wear, fleece or sweater, warm jacket, cap, gloves and warm socks." },
      { label: "Rain protection", value: "Raincoat or poncho, plus a waterproof cover for your backpack and phone." },
      { label: "Footwear", value: "Comfortable, sturdy trekking shoes with good grip. Avoid new or slippery shoes." },
      { label: "Personal essentials", value: "Reusable water bottle, personal medicines, toiletries, power bank and valid photo ID." },
    ],
    faq: [
      {
        question: "Can I join solo?",
        answer: "Yes. The village challenges, games and shared evenings are designed to help everyone meet.",
      },
      {
        question: "How difficult is the Pundrik Lake trek?",
        answer: "We’re checking the route, distance, walking time and guide requirements with the local host. We may change the walk if conditions are unsuitable.",
      },
      {
        question: "Can I get dropped off in Chandigarh?",
        answer: "Only the pickup is planned so far. Please check with us before arranging your return connection.",
      },
      {
        question: "When can I book?",
        answer: "Choose your preferred January departure and message us on WhatsApp to check availability. An enquiry does not reserve a seat.",
      },
    ],
    departures: [
      {
        id: "sainj-2027-01-14",
        localDate: "2027-01-14",
        endDate: "2027-01-18",
        note: "Leave Thursday evening, back Monday morning",
        status: "available",
        origins: [],
      },
      {
        id: "sainj-2027-01-22",
        localDate: "2027-01-22",
        endDate: "2027-01-26",
        note: "Leave Friday evening, back Tuesday morning (Republic Day)",
        status: "available",
        origins: [],
      },
    ],
    // Not running: the January 2027 departures were called off (Dec 2026) to build
    // the Ahmedabad community first. Kept as a starting point for a later trip.
    published: false,
    featured: true,
  },
];
