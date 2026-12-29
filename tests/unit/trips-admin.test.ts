import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoClient, type Db } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { realTrips } from "@/content/trips";
import { qaTrips } from "@/content/trips.qa";
import type { Trip } from "@/lib/trips/types";
import { fakeGateway } from "./fake-gateway.fixture";

let db: Db;
vi.mock("@/lib/db", () => ({ getDb: () => Promise.resolve(db) }));
const { mediaInUse } = await import("@/lib/admin/stores");
const { bookingsIn, checkBooking, createBooking, ensureIndexes } = await import("@/lib/payments/bookings");
const { getAdminItem } = await import("@/lib/payments/items");
const { addManualBooking, moveBooking } = await import("@/lib/payments/manage");
const { seatsSold } = await import("@/lib/payments/seats");
const { getAvailableDepartures, getEnquiryMode, isTripOver } = await import("@/lib/trips/availability");
const { cleanTrip, finishTrip, tripIssues } = await import("@/lib/trips/form");
const { getMovedTrip, getOpenTrips, getPublicTrips } = await import("@/lib/trips/repository");
const { createTrip, tripStore } = await import("@/lib/trips/store");

let server: MongoMemoryServer;
let client: MongoClient;
beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await new MongoClient(server.getUri()).connect();
}, 60_000);
afterAll(async () => { await client?.close(); await server?.stop(); });
beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  db = client.db("trips_unit");
  await db.dropDatabase();
  await ensureIndexes(db);
});

const date = (id: string, localDate: string, change: object = {}) => ({
  id, localDate, status: "available", onlineSeats: 4, origins: [{ city: "Ahmedabad", packages: [{ id: "basic", name: "Standard", priceINR: 4000 }] }], ...change,
});
const complete = {
  title: "Polo Weekend", slug: "polo-weekend", place: "Polo Forest", tone: "Weekend trip", blurb: "Two days.", status: "published", duration: { days: 2, nights: 1 },
  destinations: ["Polo Forest"], images: [1, 2, 3, 4].map((n) => ({ src: `cloudinary:after630/${n}`, alt: `Photo ${n}` })), ageLimit: { min: 18, max: 40 },
  departures: [date("a", "2035-02-10", { endDate: "2035-02-11" }), date("b", "2035-03-10")],
};
const issues = (change: object, now = Date.parse("2030-01-01")) => tripIssues(finishTrip(cleanTrip("x", { ...complete, ...change })), now).map(({ text }) => text);
async function live(form: object = complete) {
  const id = await createTrip(db, "Polo Weekend");
  await tripStore.save(db, id, 1, form);
  expect(await tripStore.publish(db, id, 2, "test")).toEqual({ ok: true, rev: 3 });
  return id;
}
const selection = (departureId: string) => ({ kind: "trip" as const, slug: "polo-weekend", departureId, originCity: "Ahmedabad", packageId: "basic" });
let click = 0;
async function order(fake: ReturnType<typeof fakeGateway>, departureId = "a") {
  const result = await createBooking({ db, gateway: fake.gateway, baseUrl: "https://example.test" }, {
    selection: selection(departureId), requestId: `t-${++click}`, form: { name: "Asha Patel", phone: "9876543210", age: 24, profession: "Designer", terms: true, others: [] },
  });
  if (!result.ok) throw new Error(result.reason);
  return result.bookingId;
}

describe("the trip form", () => {
  it("keeps everything of the trips that came with the website", () => {
    for (const trip of [...realTrips, ...qaTrips]) {
      const { status, ...rest } = JSON.parse(JSON.stringify(trip)) as Trip;
      const cleaned = finishTrip(cleanTrip(trip.id, trip));
      expect(cleaned.status).toBe(status === "draft" ? "coming-soon" : status);
      for (const key of ["title", "subtitle", "blurb", "description", "destinations", "itinerary", "inclusions", "pending", "travelStay", "packing", "faq", "ageLimit"] as const) {
        expect(cleaned[key], `${trip.id} ${key}`).toEqual(rest[key]);
      }
      expect(cleaned.departures.map(({ id, localDate, onlineSeats, origins }) => ({ id, localDate, onlineSeats, cities: origins.map(({ city }) => city) })))
        .toEqual(rest.departures.map(({ id, localDate, onlineSeats, origins }) => ({ id, localDate, onlineSeats, cities: origins.map(({ city }) => city) })));
      expect(cleaned.images.map(({ src }) => src)).toEqual(rest.images.map(({ src }) => src));
      expect(cleaned.videos?.map(({ src, poster }) => [src, poster])).toEqual(rest.videos?.map(({ src, poster }) => [src, poster]));
    }
  });

  it("drops anything it doesn't know or trust", () => {
    const trip = cleanTrip("x", {
      id: "other", status: { $ne: 1 }, category: "evil", images: [{ src: "https://evil.example/x.png" }], videos: [{ publicId: "../x y" }], brochure: { href: "javascript:alert(1)" },
      departures: [{ id: "a b", localDate: "2027-02-31" }, { id: "ok", localDate: "2027-02-31", status: "x", onlineSeats: -1, origins: [{ city: 7, packages: [{ id: "p", priceINR: "9" }] }] }],
    });
    expect(trip).toMatchObject({ id: "x", status: "coming-soon", category: "weekend", images: [], videos: [], departures: [{ id: "ok", localDate: "", status: "available", origins: [{ city: "", packages: [{ id: "p", name: "" }] }] }] });
    expect(trip).not.toHaveProperty("brochure");
    expect(JSON.stringify(trip)).not.toContain("null");
  });

  it("accepts a complete trip and names what's wrong otherwise", () => {
    expect(issues({})).toEqual([]);
    expect(issues({ status: "coming-soon", departures: [] })).toEqual([]);
    expect(issues({ departures: [] })).toEqual(["Add an open date that's still to come, or choose “Dates coming soon”."]);
    expect(issues({ departures: [date("a", "2035-02-10", { endDate: "2035-02-09" })] })).toHaveLength(1);
    expect(issues({ departures: [date("a", "2035-02-10", { origins: [] })] })).toHaveLength(1);
    expect(issues({ status: "dates-announced", departures: [date("a", "2035-02-10", { origins: [] })] })).toEqual([]);
    expect(issues({ ageLimit: undefined })).toEqual(["Online payment needs an age limit."]);
    expect(issues({ departures: [date("a", "2035-02-10", { origins: [{ city: "Delhi", packages: [{ id: "p", name: "Basic" }] }] })] })[0]).toContain("needs a price");
    expect(issues({ departures: [date("a", "2035-02-10", { onlineSeats: undefined, origins: [{ city: "Delhi", packages: [{ id: "p", name: "Basic" }] }] })] })).toEqual([]);
    expect(issues({ images: complete.images.slice(1) })).toEqual(["Choose at least 4 photos."]);
  });
});

describe("dates that pass", () => {
  const trip = cleanTrip("x", complete);
  it("leave the page on the day itself, and complete the trip after the last one", () => {
    const at = (day: string) => Date.parse(`${day}T12:00:00+05:30`);
    expect(getAvailableDepartures(trip, at("2035-02-09")).map(({ id }) => id)).toEqual(["a", "b"]);
    expect(getAvailableDepartures(trip, at("2035-02-10")).map(({ id }) => id)).toEqual(["b"]);
    expect(getEnquiryMode(trip, at("2035-02-12"))).toBe("enquire");
    expect(getEnquiryMode(trip, at("2035-03-10"))).toBe("future-dates");
    expect(getEnquiryMode(trip, at("2035-03-11"))).toBe("completed");
    expect(isTripOver(trip, at("2035-03-11"))).toBe(true);
    // Dates that were called off don't make it look like the trip happened.
    expect(getEnquiryMode({ ...trip, departures: trip.departures.map((d) => ({ ...d, status: "cancelled" })) }, at("2036-01-01"))).toBe("future-dates");
  });
});

describe("trips on the website", () => {
  it("start as a draft, so nothing appears by itself, and old links go to the list", async () => {
    expect(await getPublicTrips()).toEqual([]);
    expect((await tripStore.list(db)).map(({ live, publishedAt }) => [live, publishedAt])).toEqual([[null, undefined]]);
    expect(await getPublicTrips()).toEqual([]);
    expect(await getMovedTrip("15-strangers-and-stories")).toBe("/trips");
    expect(await getMovedTrip("made-up")).toBeUndefined();
    const id = await live();
    expect((await getOpenTrips()).map(({ slug }) => slug)).toEqual(["polo-weekend"]);
    await tripStore.save(db, id, 3, { ...complete, slug: "polo-two" });
    await tripStore.publish(db, id, 4, "test");
    expect(await getMovedTrip("polo-weekend")).toBe("/trips/polo-two");
    await tripStore.unpublish(db, id, 5);
    expect([await getMovedTrip("polo-weekend"), await getMovedTrip("polo-two")]).toEqual(["/trips", "/trips"]);
    // A draft nobody has seen gives nothing away.
    await createTrip(db, "Secret Plan");
    expect(await getMovedTrip("secret-plan")).toBeUndefined();
  });

  it("protects its photos from being deleted", async () => {
    await live();
    expect((await mediaInUse(db)).has("after630/3")).toBe(true);
  });
});

describe("a date people have booked", () => {
  it("can't be removed or get fewer seats, and its price stays for those who booked", async () => {
    const id = await live();
    const fake = fakeGateway();
    const bookingId = await order(fake);
    fake.orders.set(bookingId, { ...fake.orders.get(bookingId)!, status: "PAID" });
    await checkBooking({ db, gateway: fake.gateway }, bookingId);
    const added = await addManualBooking(db, { itemKey: "trip:polo-weekend:a", option: 0, name: "Meera", phone: "9876543211", age: 25, profession: "", others: [], amountINR: 4000, payMethod: "Cash", note: "" });
    expect(added.ok).toBe(true);
    expect(await tripStore.save(db, id, 3, { ...complete, slug: "new-link" })).toEqual({ ok: false, reason: "slug_locked" });
    await tripStore.save(db, id, 3, { ...complete, departures: [complete.departures[1]] });
    expect(await tripStore.publish(db, id, 4, "test")).toMatchObject({ reason: "issues", issues: [{ at: "booking" }] });
    await tripStore.save(db, id, 4, { ...complete, departures: [{ ...complete.departures[0], onlineSeats: 1 }] });
    expect(await tripStore.publish(db, id, 5, "test")).toMatchObject({ reason: "issues", issues: [{ text: expect.stringContaining("2 seats are already taken") }] });
    await tripStore.save(db, id, 5, { ...complete, departures: [date("a", "2035-02-17", { origins: [{ city: "Ahmedabad", packages: [{ id: "basic", name: "Standard", priceINR: 5000 }] }] })] });
    expect(await tripStore.publish(db, id, 6, "test")).toMatchObject({ ok: true });
    const booking = (await bookingsIn(db).findOne({ _id: bookingId }))!;
    expect(booking).toMatchObject({ amountINR: 4000, notice: { kind: "changed" } });
    expect(booking.detail).toBe("17 February 2035 · from Ahmedabad · Standard");
    expect(await tripStore.unpublish(db, id, 7)).toEqual({ ok: false, reason: "has_bookings" });
  });

  it("is refunded when a payment arrives after just that date was cancelled", async () => {
    const id = await live();
    const fake = fakeGateway();
    const [late, fine] = [await order(fake, "a"), await order(fake, "b")];
    await tripStore.save(db, id, 3, { ...complete, departures: [{ ...complete.departures[0], status: "cancelled" }, complete.departures[1]] });
    expect(await tripStore.publish(db, id, 4, "test")).toMatchObject({ ok: true });
    expect(await getAdminItem("trip:polo-weekend:a")).toMatchObject({ cancelled: true });
    for (const bookingId of [late, fine]) fake.orders.set(bookingId, { ...fake.orders.get(bookingId)!, status: "PAID" });
    expect((await checkBooking({ db, gateway: fake.gateway }, late))!.state).toBe("refunding");
    expect((await checkBooking({ db, gateway: fake.gateway }, fine))!.state).toBe("confirmed");
    expect([await seatsSold(db, "trip:polo-weekend:a"), await seatsSold(db, "trip:polo-weekend:b")]).toEqual([0, 1]);
  });

  it("can move to another date of the same trip", async () => {
    await live();
    const fake = fakeGateway();
    const bookingId = await order(fake);
    fake.orders.set(bookingId, { ...fake.orders.get(bookingId)!, status: "PAID" });
    await checkBooking({ db, gateway: fake.gateway }, bookingId);
    expect(await moveBooking(db, bookingId, 0, "trip:polo-weekend:b", 0)).toEqual({ ok: true });
    expect([await seatsSold(db, "trip:polo-weekend:a"), await seatsSold(db, "trip:polo-weekend:b")]).toEqual([0, 1]);
    expect((await bookingsIn(db).findOne({ _id: bookingId }))!.detail).toContain("10 March 2035");
  });

  it("tells everyone when the whole trip is cancelled", async () => {
    const id = await live();
    await addManualBooking(db, { itemKey: "trip:polo-weekend:b", option: 0, name: "Meera", phone: "9876543211", age: 25, profession: "", others: [], amountINR: 4000, payMethod: "UPI", note: "" });
    expect(await tripStore.cancel(db, id, 3)).toMatchObject({ ok: true });
    expect(await bookingsIn(db).findOne({})).toMatchObject({ notice: { kind: "cancelled" }, status: "paid" });
    expect(await getOpenTrips()).toEqual([]);
    expect(await getPublicTrips()).toHaveLength(1);
  });
});
