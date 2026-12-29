import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoClient, type Db } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { cashfreeGateway, signWebhook, isValidWebhook, GatewayError, type Gateway, type GatewayOrder, type NewOrder } from "@/lib/payments/cashfree";
import type { Booking } from "@/lib/payments/bookings";

vi.stubEnv("AFTER630_TRIP_SOURCE", "qa");
const { bookingsIn, checkBooking, checkOpenBookings, closeOpenOrders, createBooking, ensureIndexes } = await import("@/lib/payments/bookings");
const { parseSelection, resolveItem } = await import("@/lib/payments/items");
const { seatsSold, takeSeats } = await import("@/lib/payments/seats");
const { normalizePhone, validateBooking } = await import("@/lib/payments/validation");
const { getPublicEvents } = await import("@/lib/events/repository");
const { missingDetails } = await import("@/lib/events/status");
const { cancelEvent, createEvent, publishEvent, saveDraft } = await import("@/lib/events/store");
const { qaEvents } = await import("@/content/events.qa");

const event = { kind: "event", slug: "qa-pay-event" } as const;
const lastSeat = { kind: "event", slug: "qa-last-seat-event" } as const;
const trip = { kind: "trip", slug: "qa-published-trip", departureId: "dep-1", originCity: "Test City A", packageId: "pkg-premium" } as const;
const form = { name: "Asha Patel", phone: "+91 98765 43210", age: "24", profession: "Designer", others: [] as unknown[], terms: true };
const rules = { minAge: 18, maxAge: 35, maxPerBooking: 6 };

let server: MongoMemoryServer;
let client: MongoClient;
let db: Db;
let clock: Date;

/** A pretend Cashfree whose answers the test sets. */
function fakeGateway() {
  const orders = new Map<string, GatewayOrder>();
  const created: NewOrder[] = [];
  const pending = new Set<string>();
  const closed: string[] = [];
  const refunds = new Map<string, { status: string; amountINR: number }>();
  let nextRefund = "PENDING";
  const gateway: Gateway = {
    async createOrder(order) {
      created.push(order);
      orders.set(order.orderId, { status: "ACTIVE", amount: order.amountINR, currency: "INR" });
      return { sessionId: `session_${order.orderId}` };
    },
    async getOrder(id) { return orders.get(id) ?? null; },
    async hasPendingPayment(id) { return pending.has(id); },
    async closeOrder(id) { closed.push(id); },
    async getRefund(_, refundId) { return refunds.get(refundId)?.status ?? null; },
    async createRefund(_, { refundId, amountINR }) {
      if (refunds.has(refundId)) throw new GatewayError("refund_already_exists");
      refunds.set(refundId, { status: nextRefund, amountINR });
      return nextRefund;
    },
  };
  return { gateway, orders, created, pending, closed, refunds, refundsWillBe(status: string) { nextRefund = status; } };
}

let fake: ReturnType<typeof fakeGateway>;
const deps = () => ({ db, gateway: fake.gateway, baseUrl: "https://example.test", now: () => clock });
let click = 0;
const phoneNumber = (n: number) => `9${String(n).padStart(9, "0")}`;

async function book(selection: Parameters<typeof createBooking>[1]["selection"] = event, change: object = {}, requestId = `click-${++click}`) {
  return createBooking(deps(), { selection, requestId, form: { ...form, phone: phoneNumber(click), ...change } });
}
async function bookOk(...args: Parameters<typeof book>) {
  const result = await book(...args);
  if (!result.ok) throw new Error(`expected a booking, got ${result.reason}`);
  return result;
}
const saved = async (id: string) => (await bookingsIn(db).findOne({ _id: id })) as Booking;
const pay = (id: string, change: Partial<GatewayOrder> = {}) => fake.orders.set(id, { ...fake.orders.get(id)!, status: "PAID", ...change });
const later = (minutes: number) => { clock = new Date(clock.getTime() + minutes * 60_000); };

beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await new MongoClient(server.getUri()).connect();
}, 60_000);
afterAll(async () => { await client?.close(); await server?.stop(); });
beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  db = client.db("payments_unit");
  await db.dropDatabase();
  await ensureIndexes(db);
  clock = new Date("2027-01-05T10:00:00Z");
  fake = fakeGateway();
});

describe("what can be booked", () => {
  it("takes price, seats and age limits from the content files only", async () => {
    expect(await resolveItem(parseSelection({ ...event, priceINR: 1, seats: 999 })!, clock.getTime())).toMatchObject({ priceINR: 299, seats: 20, minAge: 18, maxAge: 35 });
    expect(await resolveItem(trip, clock.getTime())).toMatchObject({ priceINR: 14999, seats: 8, minAge: 18, maxAge: 45, maxPerBooking: 12 });
  });

  it("closes once it starts, is sold out, or was never opened for online payment", async () => {
    expect(await resolveItem(event, Date.parse("2030-01-20T18:30:00+05:30"))).toBeNull();
    expect(await resolveItem(trip, Date.parse("2027-03-13T23:59:00+05:30"))).not.toBeNull();
    expect(await resolveItem(trip, Date.parse("2027-03-14T00:00:00+05:30"))).toBeNull();
    expect(await resolveItem({ ...trip, departureId: "dep-2", packageId: "pkg-basic-2" }, clock.getTime())).toBeNull();
    expect(await resolveItem({ ...trip, slug: "qa-announced-trip", departureId: "qa-2027-05-13" }, clock.getTime())).toBeNull();
    expect(await resolveItem({ ...trip, packageId: "pkg-basic-b" }, clock.getTime())).toBeNull(); // another city's package
    expect(await resolveItem({ kind: "event", slug: "strangers-and-stories-2" }, clock.getTime())).toBeNull();
  });

  it("rejects malformed selections", () => {
    for (const bad of [null, "x", {}, { kind: "event" }, { kind: "trip", slug: "a" }, { kind: "event", slug: { $ne: 1 } }]) {
      expect(parseSelection(bad)).toBeNull();
    }
  });

  it("never lists test events, and refuses a broken online booking setup", async () => {
    expect((await getPublicEvents()).some(({ slug }) => slug.startsWith("qa-"))).toBe(false);
    expect(missingDetails(qaEvents[0])).toEqual([]);
    expect(missingDetails({ ...qaEvents[0], onlineBooking: { seats: 5, minAge: 40, maxAge: 20 } })).toHaveLength(1);
  });
});

describe("the form", () => {
  it("accepts Indian mobile numbers however they're typed", () => {
    for (const phone of ["9876543210", "+91 98765 43210", "919876543210", "098765-43210", "\u202a+91 98765 43210\u202c", "98765.43210", "+91\u00a098765\u201343210"]) expect(normalizePhone(phone)).toBe("9876543210");
    for (const phone of ["", "12345", "5876543210", "98765432101", "+1 987654321"]) expect(normalizePhone(phone)).toBeNull();
  });

  it("checks everyone's age, both limits included", () => {
    const ages = (age: unknown, other: unknown) => validateBooking({ ...form, age, others: [{ name: "Ravi", age: other }] }, rules);
    expect(ages(18, "35")).toHaveProperty("value");
    expect(ages(17, 36)).toMatchObject({ errors: { age: "Only ages 18 to 35 can book this.", "others.0.age": "Only ages 18 to 35 can book this." } });
    expect(ages("", "2e1")).toMatchObject({ errors: { age: "Enter the age in years.", "others.0.age": "Enter the age in years." } });
  });

  it("needs every detail, the terms, and no more seats than allowed", () => {
    expect(Object.keys((validateBooking({}, rules) as { errors: object }).errors).sort()).toEqual(["age", "name", "phone", "profession", "terms"]);
    expect(validateBooking({ ...form, name: "आशा पटेल" }, rules)).toHaveProperty("value.name", "आशा पटेल");
    expect(validateBooking({ ...form, name: "लक्ष्\u200dमी" }, rules)).toHaveProperty("value");
    expect(validateBooking({ ...form, name: "<b>x</b>" }, rules)).toHaveProperty("errors.name");
    expect(validateBooking({ ...form, others: Array(6).fill({ name: "Ravi", age: 20 }) }, rules)).toHaveProperty("errors.seats");
  });
});

describe("an event from the admin panel", () => {
  afterEach(() => { vi.stubEnv("MONGODB_URI", ""); });

  it("can be booked once it's published, and refunds a payment that arrives after it was cancelled", async () => {
    vi.stubEnv("MONGODB_URI", server.getUri());
    vi.stubEnv("MONGODB_DB", "payments_unit");
    const selection = { kind: "event", slug: "panel-event" } as const;
    const id = await createEvent(db, "Panel event");
    await saveDraft(db, id, 1, { ...qaEvents[0], title: "Panel event", slug: "panel-event", intro: "x", cover: { ...qaEvents[0].cover } });
    expect(await book(selection)).toMatchObject({ reason: "closed" });
    expect(await publishEvent(db, id, 2, "test")).toMatchObject({ ok: true });
    const [early, late] = [await bookOk(selection), await bookOk(selection)];
    pay(early.bookingId);
    expect(await checkBooking(deps(), early.bookingId)).toMatchObject({ state: "confirmed" });

    await cancelEvent(db, id, 3);
    await closeOpenOrders(deps(), "event:panel-event");
    expect(fake.closed).toEqual([late.bookingId]);
    expect(await checkBooking(deps(), late.bookingId)).toMatchObject({ canPay: false });
    pay(late.bookingId);
    expect(await checkBooking(deps(), late.bookingId)).toMatchObject({ state: "refunding", booking: { refundReason: "cancelled" } });
    expect(fake.refunds.size).toBe(1);
    expect(await seatsSold(db, "event:panel-event")).toBe(1);
    expect(await saved(early.bookingId)).toMatchObject({ status: "paid" });
    expect(await book(selection)).toMatchObject({ reason: "closed" });
  });
});

describe("booking", () => {
  it("creates the order with the server's price, without taking a seat", async () => {
    const { bookingId } = await bookOk(event, { priceINR: 1, amountINR: 1, others: [{ name: "Ravi", age: 20 }] });
    expect(fake.created[0]).toMatchObject({ orderId: bookingId, amountINR: 598, returnUrl: `https://example.test/booking/${bookingId}`, notifyUrl: "https://example.test/api/payments/webhook" });
    expect(fake.created[0].expiresAt.getTime() - clock.getTime()).toBe(16 * 60_000);
    expect(await seatsSold(db, "event:qa-pay-event")).toBe(0);
  });

  it("refuses a wrong age before anything is saved", async () => {
    expect(await book(event, { age: 40 })).toMatchObject({ ok: false, reason: "invalid" });
    expect(await bookingsIn(db).countDocuments()).toBe(0);
    expect(fake.created).toHaveLength(0);
  });

  it("can't be blocked by people who never pay", async () => {
    for (let i = 0; i < 30; i++) await bookOk(lastSeat, { phone: "9111111111" });
    const { bookingId } = await bookOk(lastSeat);
    pay(bookingId);
    expect(await checkBooking(deps(), bookingId)).toMatchObject({ state: "confirmed" });
  });

  it("gives the last seat to exactly one of 20 people who paid at once, and refunds the rest", async () => {
    const all = await Promise.all(Array.from({ length: 20 }, () => bookOk(lastSeat)));
    all.forEach(({ bookingId }) => pay(bookingId));
    // Return page and webhook arrive together for everyone.
    const checks = await Promise.all([...all, ...all].map(({ bookingId }) => checkBooking(deps(), bookingId)));
    expect(checks.filter((check) => check?.state === "confirmed")).toHaveLength(2);
    expect(checks.filter((check) => check?.state === "refunding")).toHaveLength(38);
    expect(await seatsSold(db, "event:qa-last-seat-event")).toBe(1);
    expect(await bookingsIn(db).countDocuments({ status: "paid" })).toBe(1);
    expect(fake.refunds.size).toBe(19);
    expect([...fake.refunds.values()].every(({ amountINR }) => amountINR === 299)).toBe(true);
  });

  it("never oversells when groups of different sizes compete", async () => {
    const sizes = [3, 2, 1, 3, 2, 1, 3, 2, 1, 3];
    const taken = await Promise.all(sizes.map((seats, i) => takeSeats(db, "k", 8, { id: `b${i}`, seats })));
    const sold = sizes.filter((_, i) => taken[i]).reduce((a, b) => a + b, 0);
    expect(sold).toBeLessThanOrEqual(8);
    expect(await seatsSold(db, "k")).toBe(sold);
  });

  it("makes one booking from a double click", async () => {
    const both = await Promise.all([book(event, { phone: "9000000001" }, "same"), book(event, { phone: "9000000001" }, "same")]);
    expect(both.some(({ ok }) => ok)).toBe(true);
    expect(await bookingsIn(db).countDocuments()).toBe(1);
    const again = await book(event, { phone: "9000000001" }, "same");
    expect(again).toMatchObject({ ok: true, bookingId: (await bookingsIn(db).findOne())!._id });
  });

  it("says so when Cashfree can't create the order", async () => {
    fake.gateway.createOrder = async () => { throw new GatewayError("down"); };
    expect(await book(lastSeat)).toEqual({ ok: false, reason: "gateway" });
  });

  it("refuses a group bigger than the seats left", async () => {
    await takeSeats(db, "event:qa-pay-event", 20, { id: "x", seats: 19 });
    expect(await book(event, { others: [{ name: "Ravi", age: 20 }] })).toEqual({ ok: false, reason: "sold_out", seatsLeft: 1 });
    await bookOk();
  });
});

describe("after payment", () => {
  it("confirms only what Cashfree says is paid, and keeps the seat for good", async () => {
    const { bookingId } = await bookOk(lastSeat);
    expect(await checkBooking(deps(), bookingId)).toMatchObject({ state: "not_completed", canPay: true });
    pay(bookingId);
    // Webhook, return page and cron can all arrive together, more than once.
    const checks = await Promise.all(Array.from({ length: 5 }, () => checkBooking(deps(), bookingId)));
    expect(checks.every((check) => check?.state === "confirmed")).toBe(true);
    later(60 * 24);
    expect(await seatsSold(db, "event:qa-last-seat-event")).toBe(1);
    expect(await book(lastSeat)).toMatchObject({ reason: "sold_out", seatsLeft: 0 });
  });

  it("asks for a refund when the amount or currency is wrong", async () => {
    for (const wrong of [{ amount: 1 }, { currency: "USD" }]) {
      const { bookingId } = await bookOk();
      pay(bookingId, wrong);
      expect(await checkBooking(deps(), bookingId)).toMatchObject({ state: "refund", booking: { refundReason: "wrong_amount" } });
    }
    // The amount is unclear, so a person decides.
    expect(fake.refunds.size).toBe(0);
    expect(await seatsSold(db, "event:qa-pay-event")).toBe(0);
  });

  it("waits for a payment still in progress, then confirms it late if a seat is free", async () => {
    const { bookingId } = await bookOk(lastSeat);
    fake.pending.add(bookingId);
    fake.orders.get(bookingId)!.status = "EXPIRED";
    later(16);
    expect(await checkBooking(deps(), bookingId)).toMatchObject({ state: "checking" });
    expect((await saved(bookingId)).status).toBe("pending");
    pay(bookingId);
    expect(await checkBooking(deps(), bookingId)).toMatchObject({ state: "confirmed" });
  });

  it("refunds a late payment once, and follows it until the money is back", async () => {
    const late = await bookOk(lastSeat);
    const winner = await bookOk(lastSeat);
    pay(winner.bookingId);
    expect(await checkBooking(deps(), winner.bookingId)).toMatchObject({ state: "confirmed" });
    expect(fake.closed).toEqual([late.bookingId]);
    expect(await checkBooking(deps(), late.bookingId)).toMatchObject({ state: "not_completed", canPay: false });
    pay(late.bookingId);
    expect(await checkBooking(deps(), late.bookingId)).toMatchObject({ state: "refunding", booking: { refundReason: "no_seat", refundStatus: "PENDING" } });
    const [refund] = [...fake.refunds.values()];
    refund.status = "SUCCESS";
    later(5);
    expect(await checkOpenBookings(deps())).toEqual({ checked: 1, failed: 0 });
    expect((await saved(late.bookingId)).status).toBe("refunded");
    expect(await checkBooking(deps(), late.bookingId)).toMatchObject({ state: "refunded" });
    expect(fake.refunds.size).toBe(1);
    expect(await seatsSold(db, "event:qa-last-seat-event")).toBe(1);
  });

  it("tries a refund again when Cashfree was down, and asks for a person when it's turned down", async () => {
    const late = await bookOk(lastSeat);
    await takeSeats(db, "event:qa-last-seat-event", 1, { id: "other", seats: 1 });
    pay(late.bookingId);
    const createRefund = fake.gateway.createRefund;
    fake.gateway.createRefund = async () => { throw new GatewayError("down"); };
    expect(await checkBooking(deps(), late.bookingId)).toMatchObject({ state: "refunding", booking: { status: "needs_refund" } });
    fake.gateway.createRefund = createRefund;
    fake.refundsWillBe("REJECTED");
    await checkOpenBookings(deps());
    expect((await saved(late.bookingId))).toMatchObject({ status: "needs_refund", refundStatus: "REJECTED" });
    expect(await checkBooking(deps(), late.bookingId)).toMatchObject({ state: "refund" });
    expect(await checkOpenBookings(deps())).toEqual({ checked: 0, failed: 0 });
  });

  it("looks at expired bookings again for a while, in case the bank confirms late", async () => {
    const { bookingId } = await bookOk();
    later(17);
    fake.orders.get(bookingId)!.status = "EXPIRED";
    await checkOpenBookings(deps());
    pay(bookingId);
    expect(await checkOpenBookings(deps())).toEqual({ checked: 0, failed: 0 });
    later(31);
    expect(await checkOpenBookings(deps())).toEqual({ checked: 1, failed: 0 });
    expect((await saved(bookingId)).status).toBe("paid");
  });

  it("expires an unpaid order, but still honours money that arrives afterwards", async () => {
    const { bookingId } = await bookOk();
    later(16);
    fake.orders.get(bookingId)!.status = "EXPIRED";
    expect(await checkBooking(deps(), bookingId)).toMatchObject({ state: "expired" });
    pay(bookingId);
    expect(await checkBooking(deps(), bookingId)).toMatchObject({ state: "confirmed" });
  });

  it("the cron job settles bookings nobody came back to, and survives one that fails", async () => {
    const paid = await bookOk();
    const unpaid = await bookOk();
    const broken = await bookOk();
    pay(paid.bookingId);
    fake.orders.get(unpaid.bookingId)!.status = "EXPIRED";
    const getOrder = fake.gateway.getOrder;
    fake.gateway.getOrder = async (id) => { if (id === broken.bookingId) throw new GatewayError("down"); return getOrder(id); };
    later(16);
    expect(await checkOpenBookings(deps())).toEqual({ checked: 2, failed: 1 });
    expect((await saved(paid.bookingId)).status).toBe("paid");
    expect((await saved(unpaid.bookingId)).status).toBe("expired");
    expect((await saved(broken.bookingId)).status).toBe("pending");
  });

  it("knows nothing about unknown bookings", async () => {
    expect(await checkBooking(deps(), "a630_missing")).toBeNull();
  });
});

describe("Cashfree requests", () => {
  const gateway = cashfreeGateway({ apiUrl: "https://cashfree.test/pg", clientId: "id", clientSecret: "secret" });
  const order: NewOrder = {
    orderId: "a630_1", amountINR: 598, customerName: "आशा", customerPhone: "9876543210", expiresAt: new Date("2027-01-05T10:16:00Z"),
    tags: { item: "Café – it’s on", details: "12–16 May · from Pune", empty: "आ" }, returnUrl: "https://example.test/booking/a630_1",
  };
  afterEach(() => vi.unstubAllGlobals());

  it("sends plain-text tags and names, which is all Cashfree accepts", async () => {
    const send = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json({ payment_session_id: "s1" }));
    vi.stubGlobal("fetch", send);
    expect(await gateway.createOrder(order)).toEqual({ sessionId: "s1" });
    const body = JSON.parse(send.mock.calls[0][1].body as string);
    expect(body).toMatchObject({ order_amount: 598, order_currency: "INR", customer_details: { customer_name: "Guest" } });
    expect(body.order_tags).toEqual({ item: "Cafe - it's on", details: "12-16 May, from Pune", empty: "-" });
  });

  it("tells an unknown order apart from a failed request", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ code: "order_not_found" }, { status: 404 }));
    expect(await gateway.getOrder("x")).toBeNull();
    vi.stubGlobal("fetch", async () => Response.json({ code: "authentication_error" }, { status: 401 }));
    await expect(gateway.getOrder("x")).rejects.toThrow("Cashfree HTTP 401 authentication_error");
  });
});

describe("webhook signature", () => {
  it("accepts only the exact body signed with our secret", () => {
    const body = '{"data":{"order":{"order_id":"a","order_amount":170.00}}}';
    const signature = signWebhook("1746427759733", body, "secret");
    expect(isValidWebhook(signature, "1746427759733", body, "secret")).toBe(true);
    expect(isValidWebhook(signature, "1746427759733", body.replace("170.00", "170"), "secret")).toBe(false);
    expect(isValidWebhook(signature, "1746427759734", body, "secret")).toBe(false);
    expect(isValidWebhook(signature, "1746427759733", body, "other")).toBe(false);
    expect(isValidWebhook(null, null, body, "secret")).toBe(false);
  });
});
