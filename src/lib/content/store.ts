import { randomBytes } from "node:crypto";
import type { Db } from "mongodb";
import { bookingsIn } from "@/lib/payments/bookings";
import type { AdminItem } from "@/lib/payments/items";
import { todayInIndia, updateBookedItem } from "@/lib/payments/manage";
import { seatsSold } from "@/lib/payments/seats";
import type { Issue } from "./form";

/**
 * Drafts, publishing and earlier versions for everything the admin panel edits:
 * events, trips and the website's text. `draft` is what the form shows and
 * `live` is what the website shows (null when it isn't on the website).
 * Every save names the `rev` it started from, so an old tab can't overwrite
 * newer work.
 */
export type ContentDoc<T> = {
  _id: string;
  rev: number;
  draft: T;
  live: T | null;
  /** The draft has something the website doesn't. */
  changed: boolean;
  archived: boolean;
  /** Links this had before. They lead to the new one. */
  oldSlugs: string[];
  /** Opens the preview without a login. */
  previewKey: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
};
/** What was published, each time. `eventId` is the event, trip or text it belongs to. */
export type Version<T> = { _id: string; eventId: string; at: Date; by: string; content: T };

type Base = { id: string; slug: string; title: string };
export type Kind<T extends Base> = {
  /** Collection of the documents, and of their versions. */
  docs: string;
  versions: string;
  /** "event", for messages. */
  word: string;
  /** What an empty database starts with. */
  seed: () => { content: T; published: boolean }[];
  /** Never trusts the form. */
  clean: (id: string, form: unknown) => T;
  /** Tidies a draft for publishing. */
  finish: (draft: T) => T;
  issues: (finished: T) => Issue[];
  /** What people can book in it. */
  items: (content: T) => AdminItem[];
  /** Every booking of the thing at this link, also for dates that are gone. */
  bookings: (slug: string) => string | RegExp;
  /** The same thing, called off. Without it, it can't be cancelled. */
  cancelled?: (content: T) => T;
  isCancelled?: (content: T) => boolean;
  copy?: (content: T, id: string) => T;
};

export type Saved = { ok: true; rev: number } | { ok: false; reason: "conflict" | "missing" | "slug_locked" };
export type Published = Saved | { ok: false; reason: "issues"; issues: Issue[] };
export type Removed = Saved | { ok: false; reason: "has_bookings" | "live" };
export type ContentStore<T extends Base> = ReturnType<typeof contentStore<T>>;

const newKey = () => randomBytes(18).toString("base64url");
export const newId = () => randomBytes(9).toString("base64url");
const plain = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

export function contentStore<T extends Base>(kind: Kind<T>) {
  type Doc = ContentDoc<Base>;
  // MongoDB's types can't look inside a generic T, so the queries only see what every kind has.
  const docs = (db: Db) => db.collection<Doc>(kind.docs);
  const versions = (db: Db) => db.collection<Version<Base>>(kind.versions);
  const typed = (doc: Doc | null) => doc as ContentDoc<T> | null;

  /** Copies what's in the code into an empty database. Safe to call any number of times. */
  async function ensure(db: Db): Promise<void> {
    if (await docs(db).findOne({}, { projection: { _id: 1 } })) return;
    const time = new Date();
    await docs(db).createIndex({ "live.slug": 1 }, { unique: true, partialFilterExpression: { "live.slug": { $type: "string" } } });
    await versions(db).createIndex({ eventId: 1, at: -1 });
    await Promise.all(kind.seed().map(async ({ content: source, published }) => {
      const content = plain(source);
      if (published) {
        await versions(db).updateOne({ _id: `${content.id}-first` }, { $setOnInsert: { eventId: content.id, at: time, by: "website", content } }, { upsert: true });
      }
      await docs(db).updateOne({ _id: content.id }, {
        $setOnInsert: {
          rev: 1, draft: content, live: published ? content : null, changed: !published, archived: false, oldSlugs: [],
          previewKey: newKey(), createdAt: time, updatedAt: time, ...(published ? { publishedAt: time } : {}),
        },
      }, { upsert: true });
    }));
  }

  async function list(db: Db): Promise<ContentDoc<T>[]> {
    await ensure(db);
    return (await docs(db).find({}).sort({ createdAt: -1 }).toArray()) as ContentDoc<T>[];
  }
  const get = async (db: Db, id: string) => typed(await docs(db).findOne({ _id: id }));
  const getPreview = async (db: Db, previewKey: string) => typed(await docs(db).findOne({ previewKey }));
  const listVersions = (db: Db, id: string) => versions(db).find({ eventId: id }).sort({ at: -1 }).limit(30).toArray() as Promise<Version<T>[]>;

  const slugOwner = (db: Db, slug: string, exceptId: string) => docs(db).findOne({
    _id: { $ne: exceptId }, $or: [{ "live.slug": slug }, { "draft.slug": slug }, { oldSlugs: slug }],
  });
  async function freeSlug(db: Db, slug: string): Promise<string> {
    for (let n = 1; ; n += 1) {
      const candidate = n === 1 ? slug : `${slug}-${n}`;
      if (!slug || !(await slugOwner(db, candidate, ""))) return candidate;
    }
  }

  async function insert(db: Db, draft: T): Promise<string> {
    await ensure(db);
    const time = new Date();
    await docs(db).insertOne({
      _id: draft.id, rev: 1, draft: { ...draft, slug: await freeSlug(db, draft.slug) }, live: null, changed: true, archived: false, oldSlugs: [],
      previewKey: newKey(), createdAt: time, updatedAt: time,
    });
    return draft.id;
  }
  async function copy(db: Db, id: string): Promise<string | null> {
    const doc = await get(db, id);
    return doc && kind.copy ? insert(db, kind.copy(doc.draft, newId())) : null;
  }

  /** Bookings and taken seats are filed under the link, so it can't change once anyone has booked. */
  async function counts(db: Db, { live, draft }: Pick<ContentDoc<T>, "live" | "draft">): Promise<{ any: number; paid: number; seats: number }> {
    const content = live ?? draft;
    const itemKey = kind.bookings(content.slug);
    const [any, paid, ...seats] = await Promise.all([
      bookingsIn(db).countDocuments({ itemKey }),
      bookingsIn(db).countDocuments({ itemKey, status: "paid" }),
      ...kind.items(content).map(({ key }) => seatsSold(db, key)),
    ]);
    return { any, paid, seats: seats.reduce((sum, taken) => sum + taken, 0) };
  }
  const bookedSlug = ({ live, draft }: ContentDoc<T>) => (live ?? draft).slug;
  /** Events and dates anyone has booked, or tried to. */
  const bookedKeys = (db: Db, doc: ContentDoc<T>): Promise<string[]> => bookingsIn(db).distinct("itemKey", { itemKey: kind.bookings(bookedSlug(doc)) });

  async function save(db: Db, id: string, rev: number, form: unknown): Promise<Saved> {
    const doc = await get(db, id);
    if (!doc) return { ok: false, reason: "missing" };
    let draft = kind.clean(id, form);
    // Only the Cancel button cancels.
    if (kind.isCancelled?.(draft) && !kind.isCancelled(doc.draft)) draft = { ...draft, status: (doc.draft as { status?: unknown }).status };
    if (draft.slug !== doc.draft.slug && (await counts(db, doc)).any > 0) return { ok: false, reason: "slug_locked" };
    return change(db, id, rev, { draft, changed: true });
  }

  async function change(db: Db, id: string, rev: number, set: Partial<Doc>): Promise<Saved> {
    const result = await docs(db).updateOne({ _id: id, rev }, { $set: { ...set, updatedAt: new Date() }, $inc: { rev: 1 } });
    return result.matchedCount === 1 ? { ok: true, rev: rev + 1 } : { ok: false, reason: "conflict" };
  }

  /** What stops this draft from going live. Empty when it can. */
  async function check(db: Db, doc: ContentDoc<T>): Promise<Issue[]> {
    const content = kind.finish(doc.draft);
    const issues = kind.issues(content);
    if (content.slug && (await slugOwner(db, content.slug, doc._id))) issues.push({ at: "basics", text: `Another ${kind.word} already uses this link.` });
    const booked = await bookedKeys(db, doc);
    if (booked.length > 0 && content.slug !== bookedSlug(doc)) {
      issues.push({ at: "basics", text: "People have booked, so the link can't change any more." });
      return issues;
    }
    const items = kind.items(content);
    if (booked.some((key) => !items.some((item) => item.key === key))) issues.push({ at: "booking", text: "People have booked a date that's gone from the form. Put it back (Earlier versions), and set it to Cancelled instead." });
    for (const { key, capacity, detail } of items) {
      const taken = await seatsSold(db, key);
      if (taken > (capacity ?? Infinity)) issues.push({ at: "booking", text: `${taken} ${taken === 1 ? "seat is" : "seats are"} already taken${items.length > 1 ? ` for ${detail}` : ""}, so there can't be fewer seats.` });
    }
    return issues;
  }

  async function tellBooked(db: Db, before: T, after: T): Promise<void> {
    const old = new Map(kind.items(before).map((item) => [item.key, item]));
    for (const item of kind.items(after)) if (old.has(item.key)) await updateBookedItem(db, item, old.get(item.key)!);
  }

  async function publish(db: Db, id: string, rev: number, by: string): Promise<Published> {
    const doc = await get(db, id);
    if (!doc) return { ok: false, reason: "missing" };
    const issues = await check(db, doc);
    if (issues.length > 0) return { ok: false, reason: "issues", issues };
    const content = kind.finish(doc.draft);
    const moved = doc.live && doc.live.slug !== content.slug ? [doc.live.slug] : [];
    const oldSlugs = [...new Set([...doc.oldSlugs, ...moved])].filter((slug) => slug !== content.slug);
    const time = new Date();
    const saved = await change(db, id, rev, { draft: content, live: content, changed: false, archived: false, oldSlugs, publishedAt: time });
    if (!saved.ok) return saved;
    await versions(db).insertOne({ _id: newId(), eventId: id, at: time, by, content });
    if (doc.live) await tellBooked(db, doc.live, content);
    return saved;
  }

  /** Puts an earlier published version back into the form. The website changes only when it's published. */
  async function restore(db: Db, id: string, rev: number, versionId: string): Promise<Saved> {
    const version = await versions(db).findOne({ _id: versionId, eventId: id });
    return version ? save(db, id, rev, version.content) : { ok: false, reason: "missing" };
  }

  /** Takes it off the website. The draft stays. */
  async function unpublish(db: Db, id: string, rev: number): Promise<Removed> {
    const doc = await get(db, id);
    if (!doc?.live) return { ok: false, reason: "missing" };
    // Also a cancelled one stays until its day has passed: late payments and refunds look at it.
    const today = todayInIndia();
    const items = kind.items(doc.live);
    const hasPassed = items.length > 0 && items.every(({ lastDay }) => lastDay && lastDay < today);
    if (!hasPassed && (await counts(db, doc)).any > 0) return { ok: false, reason: "has_bookings" };
    // The link has to stay what people booked under.
    return change(db, id, rev, { live: null, changed: true, draft: { ...doc.draft, slug: doc.live.slug } });
  }

  /** Cancelled on the website right away: the page stays and booking stops. Other unpublished edits stay in the draft. */
  async function cancel(db: Db, id: string, rev: number): Promise<Removed> {
    const doc = await get(db, id);
    if (!doc?.live || !kind.cancelled) return { ok: false, reason: "missing" };
    const live = kind.cancelled(doc.live);
    const saved = await change(db, id, rev, { live, draft: kind.cancelled(doc.draft) });
    if (saved.ok) await tellBooked(db, doc.live, live);
    return saved;
  }

  async function archive(db: Db, id: string, rev: number, archived: boolean): Promise<Removed> {
    const doc = await get(db, id);
    if (!doc) return { ok: false, reason: "missing" };
    if (doc.live) return { ok: false, reason: "live" };
    return change(db, id, rev, { archived });
  }

  /** Only for drafts nobody has seen: never published, never booked. */
  async function remove(db: Db, id: string): Promise<Removed> {
    const doc = await get(db, id);
    if (!doc) return { ok: false, reason: "missing" };
    if (doc.live || doc.publishedAt) return { ok: false, reason: "live" };
    if ((await counts(db, doc)).any > 0) return { ok: false, reason: "has_bookings" };
    const { deletedCount } = await docs(db).deleteOne({ _id: id, live: null, rev: doc.rev });
    return deletedCount === 1 ? { ok: true, rev: 0 } : { ok: false, reason: "conflict" };
  }

  /** Every photo and video used in a draft, on the website or in an earlier version. */
  async function media(db: Db, used: Set<string>): Promise<void> {
    const collect = (value: unknown): void => {
      if (typeof value === "string") { if (value.startsWith("cloudinary:")) used.add(value.slice(11)); }
      else if (Array.isArray(value)) value.forEach(collect);
      else if (value && typeof value === "object") {
        if ("publicId" in value && typeof value.publicId === "string") used.add(value.publicId);
        Object.values(value).forEach(collect);
      }
    };
    for await (const { draft, live } of docs(db).find({}, { projection: { draft: 1, live: 1 } })) collect([draft, live]);
    for await (const { content } of versions(db).find({}, { projection: { content: 1 } })) collect(content);
  }

  return { word: kind.word, items: kind.items, clean: kind.clean, finish: kind.finish, ensure, list, get, getPreview, listVersions, insert, copy, counts, bookedKeys, save, check, publish, restore, unpublish, cancel, archive, remove, media };
}
