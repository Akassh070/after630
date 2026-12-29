import { randomBytes } from "node:crypto";
import type { Db } from "mongodb";
import { refundTiers } from "@/content/legal/cancellation";
import {
  bookingCode, bookingsIn, guestsOf, isAutoRefund, PAY_METHODS, type Booking, type Guest, type Notice, type PayMethod,
} from "./bookings";
import type { Gateway } from "./cashfree";
import { getAdminItem, type AdminItem } from "./items";
import { paidAmount, refundedAmount, settleRefunds, type Refund } from "./refunds";
import { isHold, newHoldId, releaseSeats, takeSeats } from "./seats";
import { normalizePhone } from "./validation";

/** What the owner does with bookings in the admin panel. The website's own booking flow is in bookings.ts. */

export type Done = { ok: true } | { ok: false; reason: keyof typeof PROBLEMS };
export const PROBLEMS = {
  conflict: "This booking was changed a moment ago. Look at it again, then repeat what you wanted to do.",
  missing: "This booking or date isn’t there any more.",
  full: "Not enough seats are left. Raise the number of seats first, or choose fewer people.",
  no_capacity: "Set the number of seats for this event or date first.",
  cancelled: "This event or date is cancelled.",
  not_now: "That isn’t possible for this booking.",
  bad_input: "Check the names, ages, phone number and amount.",
  too_much: "That’s more than what’s left to refund.",
};
const fail = (reason: keyof typeof PROBLEMS): Done => ({ ok: false, reason });

const cleanName = (value: unknown) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 60) : "");
const cleanNote = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 1_000) : "");
const isAge = (age: unknown): age is number => Number.isInteger(age) && (age as number) > 0 && (age as number) < 120;
const isAmount = (amount: unknown): amount is number => Number.isInteger(amount) && (amount as number) >= 0 && (amount as number) < 10_000_000;

export const activeGuests = (booking: Booking) => guestsOf(booking).filter(({ cancelled }) => !cancelled);

/** Changes a booking only if nobody else did since it was read. */
async function change(db: Db, booking: Booking, set: Partial<Booking>): Promise<Done> {
  const { matchedCount } = await bookingsIn(db).updateOne(
    { _id: booking._id, status: booking.status, rev: booking.rev === undefined ? { $exists: false } : booking.rev },
    { $set: { ...set, updatedAt: new Date() }, $inc: { rev: 1 } },
  );
  return matchedCount === 1 ? { ok: true } : fail("conflict");
}
async function read(db: Db, id: string, rev: number): Promise<Booking | null> {
  const booking = await bookingsIn(db).findOne({ _id: id });
  return booking && (booking.rev ?? 0) === rev ? booking : null;
}

export type ManualForm = { itemKey: string; option: number; name: string; phone: string; age: number; profession: string; others: { name: string; age: number }[]; amountINR: number; payMethod: PayMethod; note: string };

/** Someone who paid on WhatsApp, in cash or not at all. Takes seats from the same count as the website. */
export async function addManualBooking(db: Db, form: ManualForm): Promise<Done & { id?: string }> {
  const item = await getAdminItem(form.itemKey);
  const option = item?.options[form.option];
  if (!item || !option) return fail("missing");
  if (item.cancelled) return fail("cancelled");
  if (!item.capacity) return fail("no_capacity");
  const name = cleanName(form.name);
  const phone = normalizePhone(form.phone);
  const others = form.others.slice(0, 30).map((person) => ({ name: cleanName(person.name), age: person.age }));
  if (!name || !phone || ![form.age, ...others.map(({ age }) => age)].every(isAge) || others.some((person) => !person.name)
    || !isAmount(form.amountINR) || !PAY_METHODS.includes(form.payMethod)) return fail("bad_input");
  const id = `a630m_${randomBytes(12).toString("hex")}`;
  const seats = others.length + 1;
  if (!(await takeSeats(db, item.key, item.capacity, { id, seats }))) return fail("full");
  const time = new Date();
  try {
    await bookingsIn(db).insertOne({
      _id: id, code: bookingCode(), requestId: id, status: "paid", itemKey: item.key, selection: option.selection,
      title: item.title, detail: item.kind === "trip" ? `${item.detail} · ${option.label}` : item.detail, path: item.path,
      seats, amountINR: form.payMethod === "Free" ? 0 : form.amountINR, capacity: item.capacity,
      customer: { name, phone, age: form.age, profession: cleanName(form.profession) }, others,
      payMethod: form.payMethod, note: cleanNote(form.note), rev: 1, createdAt: time, updatedAt: time, paidAt: time,
    });
  } catch (error) {
    await releaseSeats(db, item.key, id);
    throw error;
  }
  return { ok: true, id };
}

export type EditForm = { name: string; phone: string; note: string; guests: { name: string; age: number }[] };

/** Fixes names, ages and the phone number, or gives a seat to someone else. */
export async function editBooking(db: Db, id: string, rev: number, form: EditForm): Promise<Done> {
  const booking = await read(db, id, rev);
  if (!booking) return fail("conflict");
  if (booking.erasedAt) return change(db, booking, { note: cleanNote(form.note) });
  const guests = guestsOf(booking);
  const name = cleanName(form.name);
  const phone = normalizePhone(form.phone);
  if (!name || !phone || form.guests.length !== guests.length || form.guests.some((guest) => !cleanName(guest.name) || !isAge(guest.age))) return fail("bad_input");
  return change(db, booking, {
    customer: { ...booking.customer, name, phone },
    guests: guests.map((guest, i) => ({ ...guest, name: cleanName(form.guests[i].name), age: form.guests[i].age })),
    note: cleanNote(form.note),
  });
}

/** Takes people out of a booking and opens their seats again. Money is a separate step. */
export async function cancelSeats(db: Db, id: string, rev: number, who: number[]): Promise<Done> {
  const booking = await read(db, id, rev);
  if (!booking) return fail("conflict");
  if (booking.status !== "paid") return fail("not_now");
  const guests = guestsOf(booking).map((guest, i): Guest => (who.includes(i) ? { ...guest, cancelled: true } : guest));
  const left = guests.filter(({ cancelled }) => !cancelled).length;
  if (left === activeGuests(booking).length) return fail("bad_input");
  const result = await change(db, booking, { guests, seats: left, ...(left === 0 ? { status: "cancelled" } : {}) });
  if (!result.ok) return result;
  if (left === 0) await releaseSeats(db, booking.itemKey, id);
  // Fewer seats always fit, whatever the limit is now.
  else await takeSeats(db, booking.itemKey, Number.MAX_SAFE_INTEGER, { id, seats: left });
  return result;
}

/** To another event, date, city or package. The new seats are taken before the old ones are given up. */
export async function moveBooking(db: Db, id: string, rev: number, itemKey: string, optionIndex: number): Promise<Done> {
  const booking = await read(db, id, rev);
  if (!booking) return fail("conflict");
  if (booking.status !== "paid") return fail("not_now");
  const item = await getAdminItem(itemKey);
  const option = item?.options[optionIndex];
  if (!item || !option) return fail("missing");
  if (item.cancelled) return fail("cancelled");
  const isNew = item.key !== booking.itemKey;
  if (isNew) {
    if (!item.capacity) return fail("no_capacity");
    if (!(await takeSeats(db, item.key, item.capacity, { id, seats: booking.seats }))) return fail("full");
  }
  const result = await change(db, booking, {
    itemKey: item.key, selection: option.selection, title: item.title, path: item.path,
    detail: item.kind === "trip" ? `${item.detail} · ${option.label}` : item.detail,
    notice: { kind: "changed", at: new Date() },
    guests: guestsOf(booking).map(({ name, age, cancelled }) => ({ name, age, ...(cancelled ? { cancelled } : {}) })),
  });
  if (isNew) await releaseSeats(db, result.ok ? booking.itemKey : item.key, id);
  return result;
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
export const todayInIndia = (now = Date.now()) => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
/** Two days ago: how long something that's over stays on the guest list. */
export const recentDay = () => todayInIndia(Date.now() - 2 * 86_400_000);

/** What the refund policy still owes for `seats` people who cancel today. Everything that's left when we called it off. */
export function suggestRefund(booking: Booking, item: AdminItem | undefined, seats: number, now = Date.now()): number {
  const left = paidAmount(booking) - refundedAmount(booking);
  if (booking.status === "needs_refund" || item?.cancelled) return left;
  if (!item?.firstDay) return 0;
  const share = (paidAmount(booking) / guestsOf(booking).length) * seats;
  const days = daysBetween(todayInIndia(now), item.firstDay);
  // Kept next to the texts they come from: refundTiers and eveningRefundRule in content/legal/cancellation.ts.
  const percent = item.kind === "event" ? (days >= 2 ? 100 : 0)
    : parseInt(refundTiers[days >= 30 ? 0 : days >= 15 ? 1 : days >= 7 ? 2 : 3][1], 10) || 0;
  return Math.max(0, Math.min(left, Math.round((share * percent) / 100) - refundedAmount(booking)));
}

/** Whether the owner can send money back for this booking now. */
export function canRefund(booking: Booking): boolean {
  if (!["paid", "cancelled", "needs_refund"].includes(booking.status)) return false;
  // This one is on its way by itself.
  if (booking.status === "needs_refund" && isAutoRefund(booking)) return false;
  return paidAmount(booking) > refundedAmount(booking);
}

/** Sends money back through Cashfree. For a booking added by hand it only notes that the owner did. */
export async function refundBooking({ db, gateway }: { db: Db; gateway: Gateway | null }, id: string, rev: number, amountINR: number, by: string): Promise<Done> {
  const booking = await read(db, id, rev);
  if (!booking) return fail("conflict");
  if (!canRefund(booking) || (!booking.payMethod && !gateway)) return fail("not_now");
  if (!isAmount(amountINR) || amountINR === 0) return fail("bad_input");
  if (amountINR > paidAmount(booking) - refundedAmount(booking)) return fail("too_much");
  const refunds = booking.refunds ?? [];
  const refund: Refund = {
    id: `${id.replace(/^a630m?_/, "rf_")}_${refunds.length + 1}`, amountINR, status: booking.payMethod ? "SUCCESS" : "SENDING", at: new Date(), by,
  };
  // Written down first. A second click finds a newer rev and stops here.
  const result = await change(db, booking, { refunds: [...refunds, refund] });
  if (result.ok && !booking.payMethod) await settleRefunds({ db, gateway: gateway! }, (await bookingsIn(db).findOne({ _id: id }))!);
  return result;
}

/** Gives up on a refund Cashfree never accepted, so another amount can be tried. */
export async function dropRefund({ db, gateway }: { db: Db; gateway: Gateway }, id: string, refundId: string): Promise<Done> {
  const where = { _id: id, refunds: { $elemMatch: { id: refundId, status: "SENDING" } } };
  if (!(await bookingsIn(db).findOne(where))) return fail("conflict");
  // It may have arrived after all. If Cashfree can't say, this throws and nothing changes.
  const status = await gateway.getRefund(id, refundId);
  await bookingsIn(db).updateOne(where, { $set: { "refunds.$.status": status ?? "CANCELLED", ...(status ? {} : { "refunds.$.dropped": true }) }, $inc: { rev: 1 } });
  return status ? fail("conflict") : { ok: true };
}

/** Removes who they were, on request. What was paid and refunded stays, for the accounts. */
export async function eraseBooking(db: Db, id: string, rev: number): Promise<Done> {
  const booking = await read(db, id, rev);
  if (!booking) return fail("conflict");
  const item = await getAdminItem(booking.itemKey);
  const isComing = booking.status === "paid" && item && !item.cancelled && item.lastDay >= todayInIndia();
  if (isComing || booking.status === "pending" || booking.status === "needs_refund") return fail("not_now");
  const gone = { name: "Deleted", age: 0 };
  return change(db, booking, {
    customer: { ...gone, phone: "", profession: "" }, others: booking.others.map(() => gone),
    guests: guestsOf(booking).map((guest) => ({ ...guest, ...gone })), note: "", erasedAt: new Date(),
  });
}

/** By booking code, not by its ID: helpers use this, and the ID opens the customer's payment page. */
export async function markArrival(db: Db, code: string, index: number, arrival: Guest["arrival"] | null): Promise<Done> {
  // Two helpers may tick two people of the same booking at once.
  for (let tries = 0; tries < 5; tries += 1) {
    const booking = await bookingsIn(db).findOne({ code, status: "paid" });
    if (!booking) return fail("not_now");
    const guests = guestsOf(booking);
    if (!guests[index] || guests[index].cancelled) return fail("not_now");
    const result = await change(db, booking, { guests: guests.map((guest, i) => (i === index ? { name: guest.name, age: guest.age, ...(arrival ? { arrival } : {}) } : guest)) });
    if (result.ok) return result;
  }
  return fail("conflict");
}

export async function holdSeats(db: Db, itemKey: string, seats: number, note: string): Promise<Done> {
  const item = await getAdminItem(itemKey);
  if (!item) return fail("missing");
  if (!item.capacity) return fail("no_capacity");
  if (!Number.isInteger(seats) || seats < 1 || seats > 500) return fail("bad_input");
  return (await takeSeats(db, itemKey, item.capacity, { id: newHoldId(), seats, note: cleanNote(note).slice(0, 100) })) ? { ok: true } : fail("full");
}
export async function releaseHold(db: Db, itemKey: string, holdId: string): Promise<Done> {
  if (!isHold(holdId)) return fail("not_now");
  await releaseSeats(db, itemKey, holdId);
  return { ok: true };
}

/** Puts new details on everyone's booking, and on the list of people to tell. */
export async function updateBookedItem(db: Db, item: AdminItem, before: AdminItem): Promise<void> {
  const kind: Notice["kind"] | null = item.cancelled && !before.cancelled ? "cancelled"
    : item.cancelled ? null
    : before.cancelled || item.detail !== before.detail ? "changed" : null;
  if (!kind && item.title === before.title && item.path === before.path) return;
  const notice = kind ? { notice: { kind, at: new Date() } } : {};
  if (item.kind === "event") {
    await bookingsIn(db).updateMany({ itemKey: item.key }, { $set: { title: item.title, detail: item.detail, path: item.path } });
  } else {
    // A trip booking's detail also names its city and package.
    await bookingsIn(db).updateMany({ itemKey: item.key }, [{ $set: {
      title: { $literal: item.title }, path: { $literal: item.path },
      detail: { $replaceOne: { input: "$detail", find: { $literal: before.detail }, replacement: { $literal: item.detail } } },
    } }]);
  }
  if (kind) await bookingsIn(db).updateMany({ itemKey: item.key, status: "paid" }, { $set: notice, $inc: { rev: 1 } });
}

export async function markTold(db: Db, id: string): Promise<Done> {
  const { matchedCount } = await bookingsIn(db).updateOne({ _id: id, notice: { $exists: true } }, { $set: { "notice.doneAt": new Date() } });
  return matchedCount === 1 ? { ok: true } : fail("missing");
}
