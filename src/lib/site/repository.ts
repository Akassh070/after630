import { cache } from "react";
import { siteText } from "@/content/site-text";
import { readLive } from "@/lib/content/read";
import { instagramFrom, whatsappFrom } from "@/lib/config";
import { getDb } from "@/lib/db";
import { withRules } from "./form";
import type { SiteText } from "./types";

export type Site = Omit<SiteText, "whatsappNumber" | "instagramUrl"> & {
  /** Null when it isn't a real number: the pages then link to Contact instead. */
  whatsappNumber: string | null;
  instagramUrl: string | null;
};

const ready = (text: SiteText): Site => ({
  ...text, faq: withRules(text.faq), whatsappNumber: whatsappFrom(text.whatsappNumber), instagramUrl: instagramFrom(text.instagramUrl),
});

/** What the website shows. See lib/events/repository.ts for how pages are refreshed. */
export const getLiveSite = cache(async (): Promise<Site> =>
  // Parts added to the code later aren't in the database until the next publish.
  ready({ ...siteText, ...(await readLive<SiteText>(await getDb(), "site"))?.live[0] }));

/** One per request, so a preview can't reach anyone else's page. */
const preview = cache((): { site?: Site } => ({}));
export function showDraft(draft: SiteText) {
  preview().site = ready(draft);
}

/** The website's text and contact details, for everything inside a page. */
export const getSite = async (): Promise<Site> => preview().site ?? getLiveSite();
