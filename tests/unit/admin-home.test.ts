import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { MongoClient, type Db } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { upcomingEvent } from "./upcoming-event.fixture";

let db: Db;
vi.mock("@/lib/db", () => ({ getDb: () => Promise.resolve(db) }));
const { homeFor } = await import("@/lib/admin/home");
const { createEvent, eventStore } = await import("@/lib/events/store");
const { bookingsIn } = await import("@/lib/payments/bookings");
const { addManualBooking } = await import("@/lib/payments/manage");

let server: MongoMemoryServer;
let client: MongoClient;
beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await new MongoClient(server.getUri()).connect();
  db = client.db("home_unit");
}, 60_000);
afterAll(async () => { await client?.close(); await server?.stop(); });

it("shows what's next, what came in today and what's waiting", async () => {
  const empty = await homeFor(db);
  expect(empty).toMatchObject({ todo: [], coming: [], latest: [], month: 0 });
  expect(empty.drafts.map(({ title }) => title)).toEqual(["15 Strangers & Stories"]);

  // Two evenings: one in the future, one that's over without a recap.
  const publish = async (title: string, change: object) => {
    const id = await createEvent(db, title);
    await eventStore.save(db, id, 1, { ...upcomingEvent, title, slug: title.toLowerCase().replace(" ", "-"), ...change });
    expect(await eventStore.publish(db, id, 2, "test")).toMatchObject({ ok: true });
    return id;
  };
  const next = await publish("Evening next", { startsAt: "2035-02-10T18:30:00+05:30", endsAt: "2035-02-10T21:30:00+05:30", onlineBooking: { seats: 10, minAge: 18, maxAge: 60 } });
  const over = await publish("Evening over", { startsAt: "2035-01-10T18:30:00+05:30", endsAt: "2035-01-10T21:30:00+05:30" });
  await db.collection("events").updateOne({ _id: over as never }, { $set: { "live.startsAt": "2026-01-10T18:30:00+05:30", "live.endsAt": "2026-01-10T21:30:00+05:30" } });
  const booked = await addManualBooking(db, { itemKey: "event:evening-next", option: 0, name: "Asha Patel", phone: "9876543210", age: 25, profession: "", others: [{ name: "Ravi", age: 30 }], amountINR: 500, payMethod: "UPI", note: "" });
  expect(booked).toMatchObject({ ok: true });

  let home = await homeFor(db);
  expect(home.coming).toMatchObject([{ key: "event:evening-next", capacity: 10, taken: 2, moneyIn: 500, editHref: `/admin/events/${next}` }]);
  expect(home.coming[0].photo).toBeDefined();
  expect(home.coming[0].days).toBeGreaterThan(300);
  expect(home.latest).toMatchObject([{ name: "Asha Patel", seats: 2, amountINR: 500 }]);
  expect(home.month).toBe(500);
  // A new event says how much is left to fill in.
  const started = await createEvent(db, "Evening started");
  expect((await homeFor(db)).drafts.find(({ href }) => href.endsWith(started))!.left).toBeGreaterThan(3);
  expect(home.todo).toMatchObject([{ href: `/admin/events/${over}#recap` }]);

  await eventStore.cancel(db, next, 3);
  await bookingsIn(db).updateOne({}, { $set: { createdAt: new Date("2026-01-01") } });
  home = await homeFor(db);
  expect(home.coming).toEqual([]);
  expect(home.month).toBe(0);
  expect(home.todo.map(({ title }) => title)).toEqual(["Tell people about a change", "Add photos of Evening over"]);
});
