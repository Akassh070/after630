import type { LegalPageContent } from "./types";

/** Owner-supplied Privacy Policy (After 6:30 Website Policies, 18 Nov 2026). Online booking details added 29 Dec 2026. */
export const privacyPolicy: LegalPageContent = {
  title: "Privacy Policy",
  intro:
    "How After630 collects, uses, stores and protects your information when you visit our website, enquire about an event or trip, or make a booking.",
  lastUpdated: "31 December 2026",
  sections: [
    {
      id: "overview",
      heading: "Overview",
      blocks: [
        {
          type: "p",
          text: "At After630, we value your privacy and are committed to protecting the personal information you share with us while exploring our events, travel experiences and services. This Privacy Policy explains how we collect, use, store and protect your information when you visit our website, enquire about our services or make a booking.",
        },
      ],
    },
    {
      id: "information-we-collect",
      heading: "1. Information we collect",
      blocks: [
        { type: "p", text: "We may collect the following information:" },
        {
          type: "list",
          items: [
            "Full name and contact details.",
            "Email address and mobile number.",
            "Age and date of birth, where required for event or travel arrangements.",
            "Profession.",
            "Names and ages of the people you book for.",
            "Emergency contact details.",
            "Government identification details, where necessary for bookings or travel compliance.",
            "Travel preferences, destination preferences and special requests.",
            "Payment transaction details and booking history.",
            "Information shared through website forms, WhatsApp, email or other communication channels.",
          ],
        },
      ],
    },
    {
      id: "how-we-use",
      heading: "2. How we use your information",
      blocks: [
        { type: "p", text: "Your information may be used to:" },
        {
          type: "list",
          items: [
            "Process and confirm event and travel bookings, payments and refunds.",
            "Check age limits for events and trips.",
            "Share itineraries, schedules and travel updates.",
            "Coordinate accommodation, transport and activities.",
            "Respond to enquiries and customer support requests.",
            "Share important announcements about your event or trip.",
            "Improve our website, services and customer experience.",
            "Send promotional offers and travel updates where permitted.",
          ],
        },
      ],
    },
    {
      id: "sharing",
      heading: "3. Sharing of information",
      blocks: [
        {
          type: "p",
          text: "We do not sell your personal information. However, we may share certain information with trusted third parties when it's necessary to deliver our services, including:",
        },
        {
          type: "list",
          items: [
            "Event venues, hotels, homestays and accommodation providers.",
            "Transport and travel partners.",
            "Activity organisers and local experience providers.",
            "Payment gateways and financial service providers.",
            "Technology and website service providers.",
            "Meta, for measuring visits and ads, as explained in section 5.",
            "Government authorities or legal agencies when required by applicable law.",
          ],
        },
        { type: "p", text: "We aim to share only the information reasonably necessary for the relevant purpose." },
      ],
    },
    {
      id: "payment-security",
      heading: "4. Payment security",
      blocks: [
        {
          type: "p",
          text: "Online payments on our website are processed by Cashfree, a third-party payment gateway. To take your payment we send Cashfree your name, mobile number, the amount and what you are booking. You enter your payment details on Cashfree's page, so After630 does not collect or store your complete card numbers, CVV, UPI PIN or banking passwords. Payment processing is subject to the respective payment provider's privacy and security practices.",
        },
      ],
    },
    {
      id: "cookies",
      heading: "5. Cookies and website information",
      blocks: [
        {
          type: "p",
          text: "Our website may use cookies and similar technologies to improve website functionality, understand visitor behaviour and enhance user experience. You can manage cookies through your browser settings. Disabling certain cookies may affect some website features.",
        },
        {
          type: "p",
          text: "We use Meta Pixel, a tool from Meta (Facebook and Instagram), to understand which pages people visit and how our ads perform. It uses cookies and tells Meta which event and trip pages you open and when you tap a WhatsApp link. Meta may link this to your Facebook or Instagram account and use it under its own privacy policy. The pixel is off on our booking forms and booking result pages, so we do not send Meta the details you enter there. You can limit how Meta uses this information in the ad settings of your Facebook or Instagram account.",
        },
        {
          type: "p",
          text: "When you book online, your browser remembers your booking ID so the event or trip page can take you back to your booking. Clearing your browser data removes it.",
        },
      ],
    },
    {
      id: "security",
      heading: "6. Data protection and security",
      blocks: [
        {
          type: "p",
          text: "We take reasonable technical and organisational measures to protect your personal information against unauthorised access, misuse, alteration, disclosure or loss. However, no internet-based transmission or electronic storage system can be guaranteed to be completely secure.",
        },
      ],
    },
    {
      id: "retention",
      heading: "7. Data retention",
      blocks: [
        {
          type: "p",
          text: "We keep personal information only for as long as reasonably necessary to fulfil the purposes for which it was collected, meet legal and regulatory requirements, resolve disputes and maintain business records.",
        },
      ],
    },
    {
      id: "your-rights",
      heading: "8. Your privacy rights",
      blocks: [
        { type: "p", text: "Subject to applicable laws, you may:" },
        {
          type: "list",
          items: [
            "Request access to your personal information.",
            "Request correction of inaccurate information.",
            "Request deletion of personal information where legally permissible.",
            "Withdraw consent for activities based on consent.",
            "Opt out of promotional communications.",
            "Raise concerns about how your information is handled.",
          ],
        },
      ],
    },
    {
      id: "third-party-sites",
      heading: "9. Third-party websites",
      blocks: [
        {
          type: "p",
          text: "Our website may contain links to third-party websites or services, such as WhatsApp and Instagram. We are not responsible for their privacy practices, content or security policies, and we encourage you to review their privacy policies.",
        },
      ],
    },
    {
      id: "children",
      heading: "10. Children's privacy",
      blocks: [
        {
          type: "p",
          text: "Our events and travel services are primarily intended for adults. We do not knowingly collect personal information from children independently without appropriate parental or legal guardian involvement and consent where required.",
        },
      ],
    },
    {
      id: "changes",
      heading: "11. Changes to this policy",
      blocks: [
        {
          type: "p",
          text: "We may update this Privacy Policy from time to time. Any changes will be published on this page with an updated revision date.",
        },
      ],
    },
    {
      id: "contact",
      heading: "12. Contact us",
      blocks: [
        {
          type: "p",
          text: "For privacy-related questions, requests or concerns, email after630community@gmail.com or use the contact details on our Contact page.",
        },
      ],
    },
  ],
};
