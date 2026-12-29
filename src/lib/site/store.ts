import { siteText } from "@/content/site-text";
import { contentStore, type ContentDoc } from "@/lib/content/store";
import { cleanSite, finishSite, siteIssues } from "./form";
import type { SiteText } from "./types";

/** The website's text as the admin panel edits it: always one document. How drafts and publishing work: lib/content/store.ts. */
export type SiteDoc = ContentDoc<SiteText>;

export const siteStore = contentStore<SiteText>({
  docs: "site", versions: "site_versions", word: "website text",
  seed: () => [{ published: true, content: siteText }],
  clean: (_, form) => cleanSite(form),
  finish: (draft) => finishSite(draft),
  issues: (site) => siteIssues(site),
  // Nobody books it.
  items: () => [],
  bookings: () => "none",
});
