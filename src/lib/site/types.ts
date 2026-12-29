import type { FaqCategory } from "@/content/faq";
import type { Photo } from "@/lib/content/form";

export type Question = { id: string; category: FaqCategory; question: string; answer: string };
type Chapter = { label: string; title: string; text: string; photo: Photo };

/** The website's own words: everything outside events, trips and the legal pages. Edited in /admin/website. */
export type SiteText = {
  /** One document only, so these three never change. */
  id: "site"; slug: "website"; title: "Website text";
  /** Digits only, with country code. */
  whatsappNumber: string;
  instagramUrl: string;
  /** In the footer. */
  tagline: string;
  /** The band at the top of the homepage. */
  announcement: { on: boolean; title: string; text: string };
  /** Shown on the homepage and /trips while no trip is open. */
  plan: { title: string; text: string };
  events: {
    planNote: string;
    steps: [string, string][];
    /** "What we want to do next". Empty: not shown. */
    next: string;
    first: { title: string; text: string; photo: Photo; caption: string };
  };
  about: {
    title: string; intro: string;
    photos: [Photo, Photo];
    /** The second part is blue. */
    opening: [string, string];
    chaptersTitle: string; chaptersText: string;
    now: Chapter; next: Chapter;
    expectTitle: string; expectText: string;
    promises: [string, string][];
    closing: string;
  };
  faq: Question[];
  /** IDs of the questions on the homepage, in order. */
  homeFaq: string[];
};
