import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoClient, type Db } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { addHelper, logIn, readSession, removeHelper } from "@/lib/admin/users";
import type { Booking } from "@/lib/payments/bookings";
import { upcomingEvent } from "./upcoming-event.fixture";
import { fakeGateway } from "./fake-gateway.fixture";

let db: Db;
vi.mock("@/lib/db", () => ({ getDb: () => Promise.resolve(db) }));
vi.stubEnv("AFTER630_TRIP_SOURCE", "qa");
const { bookingsIn, checkBooking, checkOpenBookings, createBooking, ensureIndexes, guestsOf } = await import("@/lib/payments/bookings");
const manage = await import("@/lib/payments/manage");
const { bookingsCsv, findBookings, needsAttention } = await import("@/lib/payments/list");
const { heldSeats, seatsSold } = await import("@/lib/payments/seats");
const { getAdminItem } = await import("@/lib/payments/items");
const { refundedAmount } = await import("@/lib/payments/refunds");
const { createEvent, eventStore } = await import("@/lib/events/store");

let server: MongoMemoryServer;
let client: MongoClient;
let fake: ReturnType<typeof fakeGateway>;
beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await new MongoClient(server.getUri()).connect();
}, 60_000);
afterAll(async () => { await client?.close(); await server?.stop(); });
beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  db = client.db("manage_unit");
  await db.dropDatabase();
  await ensureIndexes(db);
  fake = fakeGateway();
});

const KEY = "event:evening-a";
const OTHER = "event:evening-b";
const evening = (slug: string, seats: number) => ({ ...upcomingEvent, slug, title: `Evening ${slug.at(-1)!.toUpperCase()}`, startsAt: "2035-01-17T18:30:00+05:30", endsAt: "2035-01-17T21:30:00+05:30", priceINR: 300, onlineBooking: { seats, minAge: 18, maxAge: 40 } });
async function publish(slug: string, seats: number) {
  const id = await createEvent(db, slug);
  await eventStore.save(db, id, 1, evening(slug, seats));
  expect(await eventStore.publish(db, id, 2, "test")).toMatchObject({ ok: true });
  return id;
}
const manual = (change: Partial<Parameters<typeof manage.addManualBooking>[1]> = {}) => manage.addManualBooking(db, {
  itemKey: KEY, option: 0, name: "Meera Shah", phone: "98765 43210", age: 25, profession: "", others: [{ name: "Ravi", age: 27 }], amountINR: 600, payMethod: "UPI", note: "", ...change,
});
const deps = () => ({ db, gateway: fake.gateway, baseUrl: "https://example.test" });
let click = 0;
async function online(people = 1, slug = "evening-a") {
  const result = await createBooking(deps(), {
    selection: { kind: "event", slug }, requestId: `r-${++click}`,
    form: { name: "Asha Patel", phone: "9876543210", age: 24, profession: "Designer", terms: true, others: Array.from({ length: people - 1 }, () => ({ name: "Friend", age: 25 })) },
  });
  if (!result.ok) throw new Error(result.reason);
  return result.bookingId;
}
const pay = (id: string) => { fake.orders.set(id, { ...fake.orders.get(id)!, status: "PAID" }); return checkBooking(deps(), id); };
async function paid(people = 1) { const id = await online(people); await pay(id); return id; }
const read = async (id: string) => (await bookingsIn(db).findOne({ _id: id })) as Booking;
const rev = async (id: string) => (await read(id)).rev ?? 0;

describe("a booking added by hand", () => {
  it("uses the same seats as the website, also against people paying at the same moment", async () => {
    await publish("evening-a", 5);
    const ids = await Promise.all([online(), online(), online()]);
    const results = await Promise.all([...ids.map(pay), manual(), manual({ others: [] }), manual()]);
    const taken = await seatsSold(db, KEY);
    expect(taken).toBeLessThanOrEqual(5);
    const confirmed = await bookingsIn(db).find({ status: "paid" }).toArray();
    expect(confirmed.reduce((sum, { seats }) => sum + seats, 0)).toBe(taken);
    expect(results).toHaveLength(6);
    // Whoever paid online and got no seat gets the money back.
    expect(fake.refunds.size).toBe(3 - confirmed.filter(({ payMethod }) => !payMethod).length);
  });

  it("works when nobody can pay online, and never goes to Cashfree", async () => {
    const id = await createEvent(db, "x");
    await eventStore.save(db, id, 1, { ...evening("evening-a", 5), onlineBooking: undefined, capacity: 2 });
    await eventStore.publish(db, id, 2, "test");
    const added = await manual();
    expect(added.ok).toBe(true);
    expect(await manual()).toEqual({ ok: false, reason: "full" });
    const ask = vi.spyOn(fake.gateway, "getOrder");
    expect(await checkBooking(deps(), added.id!)).toMatchObject({ state: "confirmed" });
    expect(ask).not.toHaveBeenCalled();
  });

  it("refuses bad details and unknown events", async () => {
    await publish("evening-a", 5);
    expect(await manual({ phone: "12345" })).toEqual({ ok: false, reason: "bad_input" });
    expect(await manual({ amountINR: -5 })).toEqual({ ok: false, reason: "bad_input" });
    expect(await manual({ others: [{ name: "", age: 20 }] })).toEqual({ ok: false, reason: "bad_input" });
    expect(await manual({ itemKey: "event:nope" })).toEqual({ ok: false, reason: "missing" });
    expect(await seatsSold(db, KEY)).toBe(0);
  });

  it("notes a refund without sending any money", async () => {
    await publish("evening-a", 5);
    const { id } = await manual();
    expect(await manage.refundBooking({ db, gateway: null }, id!, 1, 200, "test")).toEqual({ ok: true });
    expect(refundedAmount(await read(id!))).toBe(200);
    expect(fake.refunds.size).toBe(0);
  });
});

describe("seats", () => {
  it("opens the seat of one person, then of everyone", async () => {
    await publish("evening-a", 5);
    const id = await paid(3);
    expect(await manage.cancelSeats(db, id, 0, [1])).toEqual({ ok: true });
    expect(await seatsSold(db, KEY)).toBe(2);
    expect(await read(id)).toMatchObject({ status: "paid", seats: 2 });
    // The same click again, from an old tab.
    expect(await manage.cancelSeats(db, id, 0, [2])).toEqual({ ok: false, reason: "conflict" });
    expect(await manage.cancelSeats(db, id, 1, [0, 2])).toEqual({ ok: true });
    expect(await seatsSold(db, KEY)).toBe(0);
    expect((await checkBooking(deps(), id))!.state).toBe("cancelled");
    expect(await seatsSold(db, KEY)).toBe(0);
  });

  it("moves a booking only when the other date has room", async () => {
    await publish("evening-a", 5);
    await publish("evening-b", 2);
    const big = await paid(3);
    expect(await manage.moveBooking(db, big, 0, OTHER, 0)).toEqual({ ok: false, reason: "full" });
    expect(await read(big)).toMatchObject({ itemKey: KEY });
    expect([await seatsSold(db, KEY), await seatsSold(db, OTHER)]).toEqual([3, 0]);
    const small = await paid(2);
    expect(await manage.moveBooking(db, small, 0, OTHER, 0)).toEqual({ ok: true });
    expect([await seatsSold(db, KEY), await seatsSold(db, OTHER)]).toEqual([3, 2]);
    expect(await read(small)).toMatchObject({ itemKey: OTHER, title: "Evening B", selection: { slug: "evening-b" }, notice: { kind: "changed" } });
    // An old tab must not give up the seats it now has.
    expect(await manage.moveBooking(db, small, 0, KEY, 0)).toEqual({ ok: false, reason: "conflict" });
    expect([await seatsSold(db, KEY), await seatsSold(db, OTHER)]).toEqual([3, 2]);
  });

  it("can be kept back and opened again", async () => {
    await publish("evening-a", 3);
    expect(await manage.holdSeats(db, KEY, 2, "Cafe")).toEqual({ ok: true });
    expect(await manage.holdSeats(db, KEY, 2, "")).toEqual({ ok: false, reason: "full" });
    expect(await manual()).toEqual({ ok: false, reason: "full" });
    const [held] = await heldSeats(db, KEY);
    expect(held).toMatchObject({ seats: 2, note: "Cafe" });
    await manage.releaseHold(db, KEY, held.id);
    expect((await manual()).ok).toBe(true);
    // Only holds can be opened this way, never someone's booking.
    expect(await manage.releaseHold(db, KEY, (await bookingsIn(db).findOne({}))!._id)).toEqual({ ok: false, reason: "not_now" });
  });
});

describe("refunds from the panel", () => {
  it("sends the money once, however often it's clicked", async () => {
    await publish("evening-a", 5);
    const id = await paid(2);
    const create = vi.spyOn(fake.gateway, "createRefund");
    const clicks = await Promise.all([1, 2, 3].map(() => manage.refundBooking(deps(), id, 0, 300, "test")));
    expect(clicks.filter(({ ok }) => ok)).toHaveLength(1);
    expect(create).toHaveBeenCalledTimes(1);
    expect((await read(id)).refunds).toMatchObject([{ amountINR: 300, status: "PENDING", by: "test" }]);
  });

  it("never gives back more than was paid", async () => {
    await publish("evening-a", 5);
    const id = await paid(2);
    expect(await manage.refundBooking(deps(), id, 0, 601, "test")).toEqual({ ok: false, reason: "too_much" });
    await manage.refundBooking(deps(), id, 0, 400, "test");
    expect(await manage.refundBooking(deps(), id, await rev(id), 201, "test")).toEqual({ ok: false, reason: "too_much" });
    expect(await manage.refundBooking(deps(), id, await rev(id), 200, "test")).toEqual({ ok: true });
    expect(await manage.refundBooking(deps(), id, await rev(id), 1, "test")).toEqual({ ok: false, reason: "not_now" });
    expect([...fake.refunds.values()].map(({ amountINR }) => amountINR)).toEqual([400, 200]);
  });

  it("keeps trying when Cashfree is down, with the same refund ID, until the money is back", async () => {
    await publish("evening-a", 5);
    const id = await paid();
    const create = vi.spyOn(fake.gateway, "createRefund").mockRejectedValueOnce(new Error("no answer"));
    expect(await manage.refundBooking(deps(), id, 0, 300, "test")).toEqual({ ok: true });
    expect(needsAttention(await read(id))).toBe(true);
    await checkOpenBookings(deps());
    expect(create.mock.calls.map(([, { refundId }]) => refundId)).toEqual([create.mock.calls[0][1].refundId, create.mock.calls[0][1].refundId]);
    const refundId = create.mock.calls[0][1].refundId;
    expect(refundId.length).toBeLessThanOrEqual(40); // Cashfree's limit
    fake.refunds.get(refundId)!.status = "SUCCESS";
    await checkOpenBookings(deps());
    expect((await read(id)).refunds).toMatchObject([{ status: "SUCCESS" }]);
    expect(needsAttention(await read(id))).toBe(false);
  });

  it("finds out about a refund whose answer got lost instead of sending another", async () => {
    await publish("evening-a", 5);
    const id = await paid();
    const real = fake.gateway.createRefund;
    vi.spyOn(fake.gateway, "createRefund").mockImplementationOnce(async (...args) => { await real(...args); throw new Error("timeout"); });
    await manage.refundBooking(deps(), id, 0, 300, "test");
    const refund = (await read(id)).refunds![0];
    // Giving up isn't possible once Cashfree has it.
    expect(await manage.dropRefund(deps(), id, refund.id)).toEqual({ ok: false, reason: "conflict" });
    expect((await read(id)).refunds).toMatchObject([{ status: "PENDING" }]);
    expect(fake.refunds.size).toBe(1);
  });

  it("can be given up when Cashfree never had it, and sent again with another ID", async () => {
    await publish("evening-a", 5);
    const id = await paid();
    vi.spyOn(fake.gateway, "createRefund").mockRejectedValueOnce(new Error("balance too low"));
    await manage.refundBooking(deps(), id, 0, 300, "test");
    expect(await manage.dropRefund(deps(), id, (await read(id)).refunds![0].id)).toEqual({ ok: true });
    expect(await manage.refundBooking(deps(), id, await rev(id), 300, "test")).toEqual({ ok: true });
    expect([...fake.refunds.keys()]).toEqual([(await read(id)).refunds![1].id]);
  });

  it("settles a payment of the wrong amount", async () => {
    await publish("evening-a", 5);
    const id = await online();
    fake.orders.set(id, { status: "PAID", amount: 250, currency: "INR" });
    expect((await checkBooking(deps(), id))!.state).toBe("refund");
    expect(manage.suggestRefund(await read(id), undefined, 1)).toBe(250);
    fake.refundsWillBe("SUCCESS");
    expect(await manage.refundBooking(deps(), id, 0, 250, "test")).toEqual({ ok: true });
    expect(await read(id)).toMatchObject({ status: "refunded" });
  });

  it("suggests what the refund rules say", async () => {
    await publish("evening-a", 5);
    const booking = await read(await paid(2));
    const item = (await getAdminItem(KEY))!;
    const on = (day: string, seats = 1) => manage.suggestRefund(booking, item, seats, Date.parse(`${day}T23:00:00+05:30`));
    expect([on("2035-01-15"), on("2035-01-15", 2), on("2035-01-16"), on("2035-01-17")]).toEqual([300, 600, 0, 0]);
    expect(manage.suggestRefund(booking, { ...item, cancelled: true }, 0)).toBe(600);
    const trip = { ...item, kind: "trip" as const, firstDay: "2035-03-31" };
    const days = (day: string) => manage.suggestRefund(booking, trip, 2, Date.parse(`${day}T12:00:00+05:30`));
    expect([days("2035-03-01"), days("2035-03-02"), days("2035-03-16"), days("2035-03-17"), days("2035-03-24"), days("2035-03-25")]).toEqual([540, 300, 300, 150, 150, 0]);
  });
});

describe("people to tell", () => {
  it("lists everyone with a seat when the date changes, and again when it's cancelled", async () => {
    const eventId = await publish("evening-a", 5);
    const id = await paid();
    await eventStore.save(db, eventId, 3, { ...evening("evening-a", 5), faq: [["New?", "Yes."]] });
    await eventStore.publish(db, eventId, 4, "test");
    expect((await read(id)).notice).toBeUndefined();
    await eventStore.save(db, eventId, 5, { ...evening("evening-a", 5), startsAt: "2035-01-18T18:30:00+05:30", endsAt: "2035-01-18T21:30:00+05:30" });
    await eventStore.publish(db, eventId, 6, "test");
    expect(await read(id)).toMatchObject({ notice: { kind: "changed" }, detail: expect.stringContaining("18 January 2035") });
    await manage.markTold(db, id);
    await eventStore.cancel(db, eventId, (await eventStore.get(db, eventId))!.rev);
    const after = await read(id);
    expect(after.notice).toMatchObject({ kind: "cancelled" });
    expect(after.notice!.doneAt).toBeUndefined();
    expect((await checkBooking(deps(), id))!.state).toBe("cancelled");
    expect(manage.suggestRefund(after, await getAdminItem(KEY), 0)).toBe(300);
  });
});

describe("guest list and personal details", () => {
  it("ticks people off, also two of the same booking at once", async () => {
    await publish("evening-a", 5);
    const booking = await read(await paid(3));
    await Promise.all([0, 1, 2].map((i) => manage.markArrival(db, booking.code, i, i === 2 ? "refused" : "arrived")));
    expect(guestsOf(await read(booking._id)).map(({ arrival }) => arrival)).toEqual(["arrived", "arrived", "refused"]);
    await manage.markArrival(db, booking.code, 0, null);
    expect(guestsOf(await read(booking._id))[0]).toEqual({ name: "Asha Patel", age: 24 });
    expect(await manage.markArrival(db, booking.code, 9, "arrived")).toEqual({ ok: false, reason: "not_now" });
  });

  it("gives a seat to someone else, and deletes details only when nothing is open", async () => {
    await publish("evening-a", 5);
    const id = await paid(2);
    const form = { name: "Asha Patel", phone: "9876543210", note: "Vegetarian", guests: [{ name: "Asha Patel", age: 24 }, { name: "New Friend", age: 30 }] };
    expect(await manage.editBooking(db, id, 0, form)).toEqual({ ok: true });
    expect(guestsOf(await read(id))[1]).toEqual({ name: "New Friend", age: 30 });
    expect(await manage.eraseBooking(db, id, 1)).toEqual({ ok: false, reason: "not_now" });
    await manage.cancelSeats(db, id, 1, [0, 1]);
    expect(await manage.eraseBooking(db, id, 2)).toEqual({ ok: true });
    const text = JSON.stringify(await read(id));
    for (const personal of ["Asha", "Friend", "9876543210", "Designer", "Vegetarian"]) expect(text).not.toContain(personal);
    expect(await read(id)).toMatchObject({ amountINR: 600 });
  });
});

describe("finding and exporting", () => {
  it("finds by name, friend, number and booking ID, and treats odd characters as text", async () => {
    await publish("evening-a", 9);
    const { id } = await manual();
    await paid();
    const { code } = await read(id!);
    for (const q of ["meera", "RAVI", code, "a630"]) expect((await findBookings(db, { q })).map(({ _id }) => _id), q).toContain(id);
    expect(await findBookings(db, { q: "+91 98765 43210" })).toHaveLength(2);
    expect(await findBookings(db, { q: ".*(" })).toHaveLength(0);
    expect(await findBookings(db, { status: "unpaid" })).toHaveLength(0);
  });

  it("never lets a customer's text run as a formula in Excel", async () => {
    await publish("evening-a", 5);
    await manual({ name: "=HYPERLINK(1)", note: 'say "hi"', others: [] });
    const csv = bookingsCsv(await findBookings(db, {}));
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(1)"`);
    expect(csv).toContain(`"say ""hi"""`);
    expect(csv).toContain(`"600"`);
  });
});

describe("helpers", () => {
  it("get their own login, and lose it at once when removed", async () => {
    expect(await addHelper(db, "Riya", "a long password")).toBe(true);
    expect(await addHelper(db, "riya", "another password")).toBe(false);
    const { token } = (await logIn(db, "riya", "a long password", "test"))!;
    expect(await readSession(db, token)).toMatchObject({ role: "helper" });
    await db.collection<{ _id: string }>("admin_users").insertOne({ _id: "boss", role: "owner" } as never);
    expect(await removeHelper(db, "boss")).toBe(false);
    expect(await removeHelper(db, "riya")).toBe(true);
    expect(await readSession(db, token)).toBeNull();
  });
});
