import { randomBytes } from "node:crypto";
import type { Db } from "mongodb";
import { events as codeEvents, type CommunityEvent } from "@/content/events";
import { bookingsIn } from "@/lib/payments/bookings";
import { eventAdminItem, eventKey } from "@/lib/payments/items";
import { updateBookedItem } from "@/lib/payments/manage";
import { seatsSold } from "@/lib/payments/seats";
import { cleanEvent, copyOf, emptyEvent, finishEvent, publishIssues, type Issue } from "./form";

/**
 * Events as the admin panel edits them. `draft` is what the form shows and
 * `live` is what the website shows (null when it isn't on the website).
 * Every save names the `rev` it started from, so an old tab can't overwrite
 * newer work.
 */
export type EventDoc = {
  _id: string;
  rev: number;
  draft: CommunityEvent;
  live: CommunityEvent | null;
  /** The draft has something the website doesn't. */
  changed: boolean;
  archived: boolean;
  /** Links this event had before. They lead to the new one. */
  oldSlugs: string[];
  /** Opens the preview without a login. */
  previewKey: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt?: Date;
};
/** What was published, each time. */
export type EventVersion = { _id: string; eventId: string; at: Date; by: string; content: CommunityEvent };

export const eventDocs = (db: Db) => db.collection<EventDoc>("events");
const versionsIn = (db: Db) => db.collection<EventVersion>("event_versions");
const newId = () => randomBytes(9).toString("base64url");
const newKey = () => randomBytes(18).toString("base64url");

/** Copies the events from the code into an empty database. Safe to call any number of times. */
export async function ensureEvents(db: Db): Promise<void> {
  if (await eventDocs(db).findOne({}, { projection: { _id: 1 } })) return;
  const time = new Date();
  await eventDocs(db).createIndex({ "live.slug": 1 }, { unique: true, partialFilterExpression: { "live.slug": { $type: "string" } } });
  await versionsIn(db).createIndex({ eventId: 1, at: -1 });
  await Promise.all(codeEvents.map(async ({ published, ...event }) => {
    const content = JSON.parse(JSON.stringify({ ...event, published: true })) as CommunityEvent;
    if (published) {
      await versionsIn(db).updateOne({ _id: `${event.id}-first` }, { $setOnInsert: { eventId: event.id, at: time, by: "website", content } }, { upsert: true });
    }
    await eventDocs(db).updateOne({ _id: event.id }, {
      $setOnInsert: {
        rev: 1, draft: content, live: published ? content : null, changed: !published, archived: false, oldSlugs: [],
        previewKey: newKey(), createdAt: time, updatedAt: time, ...(published ? { publishedAt: time } : {}),
      },
    }, { upsert: true });
  }));
}

export async function listEvents(db: Db): Promise<EventDoc[]> {
  await ensureEvents(db);
  const time = ({ draft: { startsAt } }: EventDoc) => (startsAt ? Date.parse(startsAt) : Infinity);
  return (await eventDocs(db).find({}).toArray()).sort((a, b) => time(b) - time(a) || b.createdAt.getTime() - a.createdAt.getTime());
}

export const getEventDoc = (db: Db, id: string) => eventDocs(db).findOne({ _id: id });
export const getPreviewDoc = (db: Db, previewKey: string) => eventDocs(db).findOne({ previewKey });
export const listVersions = (db: Db, eventId: string) => versionsIn(db).find({ eventId }).sort({ at: -1 }).limit(30).toArray();

async function insert(db: Db, draft: CommunityEvent): Promise<string> {
  await ensureEvents(db);
  const time = new Date();
  await eventDocs(db).insertOne({
    _id: draft.id, rev: 1, draft: { ...draft, slug: await freeSlug(db, draft.slug) }, live: null, changed: true, archived: false, oldSlugs: [],
    previewKey: newKey(), createdAt: time, updatedAt: time,
  });
  return draft.id;
}

export const createEvent = (db: Db, title: string) => insert(db, emptyEvent(newId(), title));

export async function copyEvent(db: Db, id: string): Promise<string | null> {
  const doc = await getEventDoc(db, id);
  return doc && insert(db, copyOf(doc.draft, newId()));
}

const slugOwner = (db: Db, slug: string, exceptId: string) => eventDocs(db).findOne({
  _id: { $ne: exceptId }, $or: [{ "live.slug": slug }, { "draft.slug": slug }, { oldSlugs: slug }],
});
async function freeSlug(db: Db, slug: string): Promise<string> {
  for (let n = 1; ; n += 1) {
    const candidate = n === 1 ? slug : `${slug}-${n}`;
    if (!slug || !(await slugOwner(db, candidate, ""))) return candidate;
  }
}

/** Bookings and sold seats are filed under the link, so it can't change once anyone has booked. */
export async function bookingCounts(db: Db, slug: string): Promise<{ any: number; paid: number; seats: number }> {
  const itemKey = eventKey(slug);
  const [any, paid, seats] = await Promise.all([
    bookingsIn(db).countDocuments({ itemKey }),
    bookingsIn(db).countDocuments({ itemKey, status: "paid" }),
    seatsSold(db, itemKey),
  ]);
  return { any, paid, seats };
}
const bookedSlug = ({ live, draft }: EventDoc) => (live ?? draft).slug;

export type Saved = { ok: true; rev: number } | { ok: false; reason: "conflict" | "missing" | "slug_locked" };

export async function saveDraft(db: Db, id: string, rev: number, form: unknown): Promise<Saved> {
  const doc = await getEventDoc(db, id);
  if (!doc) return { ok: false, reason: "missing" };
  const draft = cleanEvent(id, form);
  // Only the Cancel button cancels.
  if (draft.status === "Cancelled" && doc.draft.status !== "Cancelled") draft.status = doc.draft.status;
  if (draft.slug !== doc.draft.slug && (await bookingCounts(db, bookedSlug(doc))).any > 0) return { ok: false, reason: "slug_locked" };
  return change(db, id, rev, { draft, changed: true });
}

async function change(db: Db, id: string, rev: number, set: Partial<EventDoc>): Promise<Saved> {
  const result = await eventDocs(db).updateOne({ _id: id, rev }, { $set: { ...set, updatedAt: new Date() }, $inc: { rev: 1 } });
  return result.matchedCount === 1 ? { ok: true, rev: rev + 1 } : { ok: false, reason: "conflict" };
}

/** What stops this draft from going live. Empty when it can. */
export async function checkEvent(db: Db, doc: EventDoc): Promise<Issue[]> {
  const event = finishEvent(doc.draft);
  const issues = publishIssues(event);
  if (event.slug && (await slugOwner(db, event.slug, doc._id))) issues.push({ at: "basics", text: "Another event already uses this link." });
  const { any, seats } = await bookingCounts(db, bookedSlug(doc));
  if (any > 0 && event.slug !== bookedSlug(doc)) issues.push({ at: "basics", text: "People have booked, so the link can't change any more." });
  if (seats > (event.onlineBooking?.seats ?? event.capacity ?? Infinity)) {
    issues.push({ at: "booking", text: `${seats} ${seats === 1 ? "seat is" : "seats are"} already taken, so there can't be fewer seats.` });
  }
  return issues;
}

export type Published = Saved | { ok: false; reason: "issues"; issues: Issue[] };

export async function publishEvent(db: Db, id: string, rev: number, by: string): Promise<Published> {
  const doc = await getEventDoc(db, id);
  if (!doc) return { ok: false, reason: "missing" };
  const issues = await checkEvent(db, doc);
  if (issues.length > 0) return { ok: false, reason: "issues", issues };
  const event = finishEvent(doc.draft);
  const moved = doc.live && doc.live.slug !== event.slug ? [doc.live.slug] : [];
  const oldSlugs = [...new Set([...doc.oldSlugs, ...moved])].filter((slug) => slug !== event.slug);
  const time = new Date();
  const saved = await change(db, id, rev, { draft: event, live: event, changed: false, archived: false, oldSlugs, publishedAt: time });
  if (!saved.ok) return saved;
  await versionsIn(db).insertOne({ _id: newId(), eventId: id, at: time, by, content: event });
  if (doc.live) await updateBookedItem(db, eventAdminItem(event), eventAdminItem(doc.live));
  return saved;
}

/** Puts an earlier published version back into the form. The website changes only when it's published. */
export async function restoreVersion(db: Db, id: string, rev: number, versionId: string): Promise<Saved> {
  const version = await versionsIn(db).findOne({ _id: versionId, eventId: id });
  return version ? saveDraft(db, id, rev, version.content) : { ok: false, reason: "missing" };
}

export type Removed = Saved | { ok: false; reason: "has_bookings" | "live" };

/** Takes it off the website. The draft stays. */
export async function unpublishEvent(db: Db, id: string, rev: number): Promise<Removed> {
  const doc = await getEventDoc(db, id);
  if (!doc?.live) return { ok: false, reason: "missing" };
  // Also a cancelled one stays until its day has passed: late payments and refunds look at it.
  const { startsAt, endsAt = startsAt } = doc.live;
  const hasPassed = endsAt !== undefined && Date.parse(endsAt) < Date.now();
  if (!hasPassed && (await bookingCounts(db, doc.live.slug)).any > 0) return { ok: false, reason: "has_bookings" };
  // The link has to stay what people booked under.
  return change(db, id, rev, { live: null, changed: true, draft: { ...doc.draft, slug: doc.live.slug } });
}

/** Cancelled on the website right away: the page stays and booking stops. Other unpublished edits stay in the draft. */
export async function cancelEvent(db: Db, id: string, rev: number): Promise<Removed> {
  const doc = await getEventDoc(db, id);
  if (!doc?.live) return { ok: false, reason: "missing" };
  const live: CommunityEvent = { ...doc.live, status: "Cancelled" };
  const saved = await change(db, id, rev, { live, draft: { ...doc.draft, status: "Cancelled" } });
  if (saved.ok) await updateBookedItem(db, eventAdminItem(live), eventAdminItem(doc.live));
  return saved;
}

export async function archiveEvent(db: Db, id: string, rev: number, archived: boolean): Promise<Removed> {
  const doc = await getEventDoc(db, id);
  if (!doc) return { ok: false, reason: "missing" };
  if (doc.live) return { ok: false, reason: "live" };
  return change(db, id, rev, { archived });
}

/** Only for drafts nobody has seen: never published, never booked. */
export async function deleteEvent(db: Db, id: string): Promise<Removed> {
  const doc = await getEventDoc(db, id);
  if (!doc) return { ok: false, reason: "missing" };
  if (doc.live || doc.publishedAt) return { ok: false, reason: "live" };
  if ((await bookingCounts(db, doc.draft.slug)).any > 0) return { ok: false, reason: "has_bookings" };
  const { deletedCount } = await eventDocs(db).deleteOne({ _id: id, live: null, rev: doc.rev });
  return deletedCount === 1 ? { ok: true, rev: 0 } : { ok: false, reason: "conflict" };
}

/** Every photo and video any event uses, in its draft, on the website or in an earlier version. */
export async function mediaInUse(db: Db): Promise<Set<string>> {
  const used = new Set<string>();
  const collect = (event: CommunityEvent | null) => {
    if (!event) return;
    for (const { src } of [event.cover, ...(event.recap?.gallery ?? []), ...(event.recap?.highlights ?? [])]) used.add(src.replace(/^cloudinary:/, ""));
    if (event.recap?.video?.publicId) used.add(event.recap.video.publicId);
  };
  for (const { draft, live } of await eventDocs(db).find({}).toArray()) { collect(draft); collect(live); }
  for (const { content } of await versionsIn(db).find({}).toArray()) collect(content);
  return used;
}
