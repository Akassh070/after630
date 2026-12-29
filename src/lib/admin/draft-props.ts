import type { Db } from "mongodb";
import type { DraftProps } from "@/components/admin/useDraft";
import type { ContentDoc, ContentStore } from "@/lib/content/store";

/** What every admin form needs to know about its document. */
export async function draftProps<T extends { id: string; slug: string; title: string }>(db: Db, store: ContentStore<T>, doc: ContentDoc<T>): Promise<DraftProps<T>> {
  const [bookings, versions] = await Promise.all([store.counts(db, doc), store.listVersions(db, doc._id)]);
  return {
    id: doc._id, rev: doc.rev, liveSlug: doc.live?.slug ?? null, changed: doc.changed, archived: doc.archived, wasPublished: Boolean(doc.publishedAt), previewKey: doc.previewKey, bookings,
    // Older ones may miss whole parts of the form.
    draft: store.clean(doc._id, doc.draft),
    versions: versions.map(({ _id, at, by }) => ({ id: _id, by, at: at.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) })),
  };
}
