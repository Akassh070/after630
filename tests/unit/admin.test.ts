import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoClient, type Db } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { events } from "@/content/events";
import { addMedia, listMedia, sign, uploadTicket } from "@/lib/admin/media";
import { hashPassword, verifyPassword } from "@/lib/admin/password";
import { changePassword, logIn, logOut, readSession } from "@/lib/admin/users";
import { cleanEvent, finishEvent, publishIssues } from "@/lib/events/form";
import { slugFrom } from "@/lib/content/form";
import { mediaInUse } from "@/lib/admin/stores";
import { createEvent, listEvents, eventStore } from "@/lib/events/store";
import { takeSeats } from "@/lib/payments/seats";
import { upcomingEvent } from "./upcoming-event.fixture";

let server: MongoMemoryServer;
let client: MongoClient;
let db: Db;
beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await new MongoClient(server.getUri()).connect();
}, 60_000);
afterAll(async () => { await client?.close(); await server?.stop(); });
beforeEach(async () => { db = client.db("admin_unit"); await db.dropDatabase(); });

const complete = { ...upcomingEvent, slug: "new-evening", title: "New evening", startsAt: "2035-01-17T18:30:00+05:30", endsAt: "2035-01-17T21:30:00+05:30", onlineBooking: { seats: 20, minAge: 18, maxAge: 40 } };
const book = (slug: string, status = "paid") => db.collection<{ _id: string }>("bookings").insertOne({ _id: `b-${slug}-${status}`, itemKey: `event:${slug}`, status } as never);
async function ready(form: object = complete) {
  const id = await createEvent(db, "New evening");
  expect(await eventStore.save(db, id, 1, form)).toEqual({ ok: true, rev: 2 });
  return id;
}
async function live(form?: object) {
  const id = await ready(form);
  expect(await eventStore.publish(db, id, 2, "test")).toEqual({ ok: true, rev: 3 });
  return id;
}

describe("moving events into the database", () => {
  it("copies what's in the code once, and can publish it again unchanged", async () => {
    await Promise.all([eventStore.ensure(db), eventStore.ensure(db)]);
    const docs = await listEvents(db);
    expect(docs).toHaveLength(events.length);
    expect(docs[0].live).toEqual(JSON.parse(JSON.stringify(events[0])));
    // The form and the publish check must not lose or refuse anything that's already public.
    expect(await eventStore.save(db, docs[0]._id, 1, docs[0].draft)).toEqual({ ok: true, rev: 2 });
    expect(await eventStore.publish(db, docs[0]._id, 2, "test")).toEqual({ ok: true, rev: 3 });
    expect((await eventStore.get(db, docs[0]._id))!.live).toEqual(JSON.parse(JSON.stringify(events[0])));
  });
});

describe("the form", () => {
  it("drops anything it doesn't know or trust", () => {
    const event = cleanEvent("x", {
      id: "other", title: { $ne: 1 }, priceINR: "299", capacity: -4, startsAt: "2027-02-31", endsAt: "tomorrow", evil: true, mapUrl: "javascript:alert(1)",
      cover: { src: "https://evil.example/x.png", alt: "x" }, faq: [["Q"], null, 7],
      recap: { video: { publicId: "after630/clip", src: "https://evil.example/x.mp4", alt: "Clip" }, gallery: [{ src: "javascript:1" }], highlights: null },
    });
    expect(event).toMatchObject({ id: "x", title: "", cover: { src: "" }, faq: [["Q", ""], ["", ""], ["", ""]] });
    for (const key of ["priceINR", "capacity", "startsAt", "endsAt", "mapUrl", "evil"]) expect(event).not.toHaveProperty(key);
    expect(event.recap?.gallery).toEqual([]);
    expect(event.recap?.video?.src).toMatch(/^https:\/\/res\.cloudinary\.com\/test-cloud\/video\/upload\/.*after630\/clip\.mp4$/);
  });

  it("accepts a complete event and names what's wrong otherwise", () => {
    const now = Date.parse("2030-01-01");
    const issues = (change: object) => publishIssues(finishEvent(cleanEvent("x", { ...complete, ...change }), now), now).map(({ text }) => text);
    expect(issues({})).toEqual([]);
    expect(issues({ title: " " })).toEqual(["Add a title."]);
    expect(issues({ slug: "Not OK" })).toHaveLength(1);
    expect(issues({ endsAt: "2035-01-17T18:00:00+05:30" })).toEqual(["The end time must be after the start time."]);
    expect(issues({ priceINR: 0 })).toEqual(["Online payment needs a price above ₹0."]);
    expect(issues({ priceINR: 0, onlineBooking: undefined })).toEqual([]);
    expect(issues({ onlineBooking: { seats: 90, minAge: 18, maxAge: 40 } })).toHaveLength(1);
    expect(issues({ faq: [["Same?", "a"], ["Same?", "b"]] })).toEqual(["The same question is there twice."]);
    expect(issues({ faq: [["Only a question", ""], ["", ""]] })).toEqual(["Every question needs an answer."]);
    expect(issues({ game: { situations: ["a"], moods: [] } })).toHaveLength(1);
    expect(issues({ recap: { text: "Great", gallery: [], highlights: [] } })).toContain("The recap can only go live once the event is over.");
  });

  it("makes links from titles", () => {
    expect(slugFrom("Strangers & Stories 3.0")).toBe("strangers-and-stories-3-0");
    expect(slugFrom("  Café — Night! ")).toBe("cafe-night");
  });
});

describe("editing", () => {
  it("keeps the website as it was until publishing", async () => {
    const id = await live();
    await eventStore.save(db, id, 3, { ...complete, title: "Changed" });
    expect((await eventStore.get(db, id))).toMatchObject({ changed: true, live: { title: "New evening" }, draft: { title: "Changed" } });
    await eventStore.publish(db, id, 4, "test");
    expect((await eventStore.get(db, id))).toMatchObject({ changed: false, live: { title: "Changed" } });
  });

  it("won't let an old tab overwrite newer work", async () => {
    const id = await ready();
    const [a, b] = await Promise.all([eventStore.save(db, id, 2, complete), eventStore.save(db, id, 2, complete)]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    expect(await eventStore.publish(db, id, 2, "test")).toEqual({ ok: false, reason: "conflict" });
  });

  it("refuses to publish an unfinished event or a link that's taken", async () => {
    const id = await createEvent(db, "Unfinished");
    expect(await eventStore.publish(db, id, 1, "test")).toMatchObject({ ok: false, reason: "issues" });
    const second = await ready({ ...complete, slug: "strangers-and-stories-2" });
    expect(await eventStore.publish(db, second, 2, "test")).toMatchObject({ issues: [{ at: "basics", text: "Another event already uses this link." }] });
  });

  it("remembers the old link after a change, and locks it once someone booked", async () => {
    const id = await live();
    await eventStore.save(db, id, 3, { ...complete, slug: "better-name" });
    await eventStore.publish(db, id, 4, "test");
    expect(await eventStore.get(db, id)).toMatchObject({ oldSlugs: ["new-evening"], live: { slug: "better-name" } });
    await book("better-name", "expired"); // even an unpaid one: a late payment may still arrive
    expect(await eventStore.save(db, id, 5, { ...complete, slug: "third" })).toEqual({ ok: false, reason: "slug_locked" });
  });

  it("won't publish a changed link when a booking came in meanwhile", async () => {
    const id = await live();
    await eventStore.save(db, id, 3, { ...complete, slug: "better-name" });
    await book("new-evening");
    expect(await eventStore.publish(db, id, 4, "test")).toMatchObject({ issues: [{ at: "basics" }] });
  });

  it("never offers fewer seats than were sold", async () => {
    const id = await live();
    await takeSeats(db, "event:new-evening", 20, { id: "b1", seats: 6 });
    const seats = (n: number) => ({ ...complete, onlineBooking: { seats: n, minAge: 18, maxAge: 40 } });
    await eventStore.save(db, id, 3, seats(5));
    expect(await eventStore.publish(db, id, 4, "test")).toMatchObject({ issues: [{ at: "booking" }] });
    await eventStore.save(db, id, 4, seats(6));
    expect(await eventStore.publish(db, id, 5, "test")).toMatchObject({ ok: true });
  });

  it("copies an event without its date, recap or link", async () => {
    await eventStore.ensure(db);
    const copy = (await eventStore.get(db, (await eventStore.copy(db, events[0].id))!))!;
    expect(copy.live).toBeNull();
    expect(copy.draft).toMatchObject({ status: "Coming soon", soldOut: false, title: "Strangers & Stories 2.0 (copy)" });
    expect(copy.draft.slug).not.toBe(events[0].slug);
    expect(copy.draft).not.toHaveProperty("startsAt");
    expect(copy.draft).not.toHaveProperty("recap");
    expect(copy.draft.game).toEqual(events[0].game);
  });

  it("brings an earlier version back into the form only", async () => {
    const id = await live();
    await eventStore.save(db, id, 3, { ...complete, title: "Second" });
    await eventStore.publish(db, id, 4, "test");
    const versions = await eventStore.listVersions(db, id);
    expect(versions).toHaveLength(2);
    await eventStore.restore(db, id, 5, versions[1]._id);
    expect(await eventStore.get(db, id)).toMatchObject({ draft: { title: "New evening" }, live: { title: "Second" }, changed: true });
  });
});

describe("taking an event down", () => {
  it("can't hide a coming event people booked, but can cancel it", async () => {
    const id = await live();
    await book("new-evening");
    expect(await eventStore.unpublish(db, id, 3)).toEqual({ ok: false, reason: "has_bookings" });
    expect(await eventStore.cancel(db, id, 3)).toMatchObject({ ok: true });
    expect(await eventStore.get(db, id)).toMatchObject({ live: { status: "Cancelled" }, draft: { status: "Cancelled" } });
  });

  it("only the cancel button can cancel", async () => {
    const id = await live();
    await eventStore.save(db, id, 3, { ...complete, status: "Cancelled" });
    expect((await eventStore.get(db, id))?.draft.status).toBe("Coming soon");
  });

  it("archives and deletes only what isn't public", async () => {
    const id = await live();
    expect(await eventStore.archive(db, id, 3, true)).toEqual({ ok: false, reason: "live" });
    expect(await eventStore.remove(db, id)).toEqual({ ok: false, reason: "live" });
    await eventStore.unpublish(db, id, 3);
    expect(await eventStore.remove(db, id)).toEqual({ ok: false, reason: "live" }); // it was public once
    expect(await eventStore.archive(db, id, 4, true)).toMatchObject({ ok: true });
    expect(await eventStore.remove(db, await createEvent(db, "Never public"))).toMatchObject({ ok: true });
  });
});

describe("login", () => {
  const PASSWORD = "a long test password";
  beforeEach(async () => {
    await db.collection<{ _id: string }>("admin_users").insertOne({ _id: "akash", role: "owner", passwordHash: await hashPassword(PASSWORD) } as never);
  });

  it("stores only a salted hash", async () => {
    const [a, b] = await Promise.all([hashPassword(PASSWORD), hashPassword(PASSWORD)]);
    expect(a).not.toBe(b);
    expect(a).not.toContain(PASSWORD);
    expect(await verifyPassword(PASSWORD, a)).toBe(true);
    expect(await verifyPassword(`${PASSWORD} `, a)).toBe(false);
    for (const broken of [undefined, "", "scrypt$$", "scrypt$abc$"]) expect(await verifyPassword("", broken)).toBe(false);
  });

  it("opens a session that ends on logout, and keeps its key out of the database", async () => {
    expect(await logIn(db, "akash", "wrong", "")).toBeNull();
    expect(await logIn(db, "nobody", PASSWORD, "")).toBeNull();
    const { token } = (await logIn(db, " Akash ", PASSWORD, "Test"))!;
    expect(JSON.stringify(await db.collection("admin_sessions").find().toArray())).not.toContain(token);
    const session = (await readSession(db, token))!;
    expect(session).toMatchObject({ user: "akash", role: "owner" });
    expect(await readSession(db, "made-up")).toBeNull();
    await logOut(db, session.id);
    expect(await readSession(db, token)).toBeNull();
  });

  it("logs other devices out when the password changes, and ends old sessions", async () => {
    const [phone, laptop] = [(await logIn(db, "akash", PASSWORD, ""))!.token, (await logIn(db, "akash", PASSWORD, ""))!.token];
    const session = (await readSession(db, laptop))!;
    expect(await changePassword(db, session, "wrong", "another long password")).toBe(false);
    expect(await changePassword(db, session, PASSWORD, "another long password")).toBe(true);
    expect(await readSession(db, phone)).toBeNull();
    expect(await readSession(db, laptop)).not.toBeNull();
    expect(await logIn(db, "akash", PASSWORD, "")).toBeNull();
    await db.collection("admin_sessions").updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await readSession(db, laptop)).toBeNull();
  });
});

describe("photos", () => {
  it("signs uploads the way Cloudinary's guide does", () => {
    // The worked example from cloudinary.com/documentation/authentication_signatures
    expect(sign({ timestamp: "1315060510", public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" }, "abcd")).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("accepts only files Cloudinary confirms, and knows what's in use", async () => {
    vi.stubEnv("CLOUDINARY_API_KEY", "key");
    vi.stubEnv("CLOUDINARY_API_SECRET", "secret");
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "test-cloud");
    expect(uploadTicket("image")?.url).toBe("https://api.cloudinary.com/v1_1/test-cloud/image/upload");
    expect(JSON.stringify(uploadTicket("image"))).not.toContain("secret");
    const publicId = "after630/uploads/abc";
    const signature = sign({ public_id: publicId, version: "1" }, "secret");
    expect(await addMedia(db, "image", { publicId, version: "1", signature: "0".repeat(40) }, "")).toBeNull();
    expect(await addMedia(db, "image", { publicId, version: "1", signature }, "")).toMatchObject({ publicId });
    expect((await listMedia(db))[0]).toMatchObject({ publicId, uploaded: true });
    expect((await mediaInUse(db)).has(publicId)).toBe(false);
    await ready({ ...complete, cover: { src: `cloudinary:${publicId}`, alt: "x" } });
    expect((await mediaInUse(db)).has(publicId)).toBe(true);
    vi.stubEnv("CLOUDINARY_CLOUD_NAME", "someone-else");
    expect(uploadTicket("image")).toBeNull();
    vi.unstubAllEnvs();
  });
});
