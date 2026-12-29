import type { Db } from "mongodb";
import type { ContentDoc } from "./store";

/** What the website shows, straight from the database. Null while the admin panel hasn't been used yet. */
export async function readLive<T extends { slug: string }>(db: Db | null, collection: string) {
  const docs = db
    ? ((await db.collection(collection).find({}, { projection: { live: 1, oldSlugs: 1 } }).toArray()) as unknown as Pick<ContentDoc<T>, "live" | "oldSlugs">[])
    : [];
  if (docs.length === 0) return null;
  const shown = docs.flatMap(({ live, oldSlugs }) => (live ? [{ live, oldSlugs }] : []));
  return {
    live: shown.map(({ live }) => live),
    /** Old link → new link. */
    moved: Object.fromEntries(shown.flatMap(({ live, oldSlugs }) => oldSlugs.map((slug) => [slug, live.slug]))) as Record<string, string>,
  };
}
