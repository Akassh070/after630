import { faqCategories, faqItems } from "@/content/faq";
import { both, cleanPhoto, list, pairs, record, text, trim, type Issue } from "@/lib/content/form";
import type { Question, SiteText } from "./types";

export type SiteSection = "contact" | "announcement" | "faq" | "home-faq" | "plan" | "events" | "about";

/** Answers about refunds and ages say the same as the Terms, so they only change in the code, together. */
const RULES = new Map(faqItems.flatMap(({ rule, category, question, answer }): [string, Question][] => (rule ? [[rule, { id: rule, category, question, answer }]] : [])));
export const isRule = (id: string) => RULES.has(id);

/** Always the rules' own words, and never without them. */
export function withRules(faq: Question[]): Question[] {
  const all = faq.map((item) => RULES.get(item.id) ?? item);
  for (const rule of RULES.values()) if (!all.some(({ id }) => id === rule.id)) all.push(rule);
  // In the order of the categories, as the page shows them.
  return faqCategories.flatMap((category) => all.filter((item) => item.category === category));
}

export function cleanSite(form: unknown): SiteText {
  const site = record(form);
  const [announcement, plan, events, about] = [record(site.announcement), record(site.plan), record(site.events), record(site.about)];
  const first = record(events.first);
  const [photoA, photoB] = list(about.photos);
  const [openingA, openingB] = list(about.opening);
  const chapter = (value: unknown) => {
    const { label, title, text: words, photo } = record(value);
    return { label: text(label, 120), title: text(title, 200), text: text(words), photo: cleanPhoto(photo) };
  };
  const seen = new Set<string>();
  return {
    id: "site", slug: "website", title: "Website text",
    whatsappNumber: text(site.whatsappNumber, 30),
    instagramUrl: text(site.instagramUrl, 200),
    tagline: text(site.tagline, 200),
    announcement: { on: announcement.on === true, title: text(announcement.title, 120), text: text(announcement.text, 500) },
    plan: { title: text(plan.title, 200), text: text(plan.text) },
    events: {
      planNote: text(events.planNote), steps: pairs(events.steps), next: text(events.next),
      first: { title: text(first.title, 200), text: text(first.text), photo: cleanPhoto(first.photo), caption: text(first.caption, 200) },
    },
    about: {
      title: text(about.title, 200), intro: text(about.intro),
      photos: [cleanPhoto(photoA), cleanPhoto(photoB)],
      opening: [text(openingA, 300), text(openingB, 300)],
      chaptersTitle: text(about.chaptersTitle, 200), chaptersText: text(about.chaptersText),
      now: chapter(about.now), next: chapter(about.next),
      expectTitle: text(about.expectTitle, 200), expectText: text(about.expectText),
      promises: pairs(about.promises), closing: text(about.closing, 200),
    },
    faq: withRules(list(site.faq).flatMap((value): Question[] => {
      const item = record(value);
      const id = text(item.id, 80);
      const category = faqCategories.find((name) => name === item.category);
      if (!/^[\w-]+$/.test(id) || seen.has(id) || !category) return [];
      seen.add(id);
      return [{ id, category, question: text(item.question, 300), answer: text(item.answer) }];
    })),
    homeFaq: list(site.homeFaq).map((id) => text(id, 80)),
  };
}

/** "+91 70166 17715" or "7016617715" → "917016617715" */
export function whatsappDigits(value: string): string {
  const digits = value.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length === 10 ? `91${digits}` : digits;
}
/** "@after630club" or a link → the link */
export function instagramLink(value: string): string {
  const name = value.trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  return /^[\w.]{1,30}$/.test(name) ? `https://www.instagram.com/${name}` : value.trim();
}

const deepTrim = <T,>(value: T): T => (
  typeof value === "string" ? trim(value)
  : Array.isArray(value) ? value.map(deepTrim)
  : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, deepTrim(item)]))
  : value) as T;

export function finishSite(draft: SiteText): SiteText {
  const site = deepTrim(draft);
  const faq = site.faq.filter(({ question, answer }) => question || answer);
  return {
    ...site,
    whatsappNumber: whatsappDigits(site.whatsappNumber),
    instagramUrl: instagramLink(site.instagramUrl),
    events: { ...site.events, steps: both(site.events.steps) },
    about: { ...site.about, promises: both(site.about.promises) },
    faq,
    homeFaq: site.homeFaq.filter((id) => faq.some((item) => item.id === id)),
  };
}

export function siteIssues(site: SiteText): Issue[] {
  const { about, events } = site;
  const issues: Issue[] = [];
  const need = (ok: unknown, at: SiteSection, words: string) => { if (!ok) issues.push({ at, text: words }); };

  need(/^\d{11,15}$/.test(site.whatsappNumber), "contact", "The WhatsApp number isn't right. Write it with the country code, like +91 98765 43210.");
  need(/^https:\/\/www\.instagram\.com\/[\w.]{1,30}$/.test(site.instagramUrl), "contact", "The Instagram name isn't right. Write it like @after630club.");
  need(site.tagline, "contact", "Add the line in the footer.");
  need(!site.announcement.on || (site.announcement.title && site.announcement.text), "announcement", "The announcement needs a title and a text, or turn it off.");

  need(site.faq.every(({ question, answer }) => question && answer), "faq", "Every question needs an answer.");
  const names = site.faq.map(({ question }) => question.toLowerCase());
  need(new Set(names).size === names.length, "faq", "The same question is there twice.");
  need(site.homeFaq.length >= 3 && site.homeFaq.length <= 10, "home-faq", "Choose 3 to 10 questions for the homepage.");
  need(new Set(site.homeFaq).size === site.homeFaq.length, "home-faq", "The same question is on the homepage twice.");

  need(site.plan.title && site.plan.text, "plan", "The travel plan needs a title and a text.");
  need(events.planNote && events.steps.length > 0 && events.steps.every(([title, words]) => title && words), "events", "The evening needs an introduction, and a title and a text for every step.");
  need(events.first.title && events.first.text && events.first.photo.src && events.first.photo.alt, "events", "The first evening needs a title, a text, and a photo with its description.");

  need([about.title, about.intro, ...about.opening, about.chaptersTitle, about.chaptersText, about.expectTitle, about.expectText, about.closing, ...[about.now, about.next].flatMap(({ label, title, text: words }) => [label, title, words])].every(Boolean), "about", "Something on Our Story is empty.");
  need(about.promises.length > 0 && about.promises.every(([title, words]) => title && words), "about", "Everything under “What to expect” needs a title and a text.");
  need([...about.photos, about.now.photo, about.next.photo].every(({ src, alt }) => src && alt), "about", "Every photo on Our Story needs to be chosen and described.");
  return issues;
}
