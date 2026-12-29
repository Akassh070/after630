import { randomBytes, randomInt } from "node:crypto";
import type { Db } from "mongodb";
import type { Gateway, RefundStatus } from "./cashfree";
import { isCancelled, resolveItem, type Selection } from "./items";
import { hasOpenRefunds, REFUND_DONE, settleRefunds, type Refund } from "./refunds";
import { releaseSeats, seatsSold, takeSeats } from "./seats";
import { validateBooking, type BookingInput, type FieldErrors } from "./validation";

/** How long an order can be paid. Cashfree only accepts more than 15 minutes. */
export const PAY_MINUTES = 16;

/**
 * needs_refund: the money arrived but there was no seat left, the event had been
 * cancelled, or the amount was wrong. The first two are refunded by themselves
 * and then become "refunded"; a wrong amount, or a refund Cashfree turned down,
 * needs a person. cancelled: it was confirmed, and nobody in it is coming any more.
 */
export type BookingStatus = "pending" | "paid" | "expired" | "needs_refund" | "refunded" | "cancelled";

/** One seat. `arrival` is ticked on the day; "refused" is an ID outside the age limit. */
export type Guest = { name: string; age: number; cancelled?: boolean; arrival?: "arrived" | "refused" };
/** Something the people in a booking still have to be told, on WhatsApp by hand. */
export type Notice = { kind: "cancelled" | "changed"; at: Date; doneAt?: Date };
export const PAY_METHODS = ["UPI", "Cash", "Bank transfer", "Free"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

export type Booking = {
  /** Also the Cashfree order ID. Random, because the result page is open to anyone with it. */
  _id: string;
  /** Short ID people can read out. */
  code: string;
  /** One per "Pay" click, so a double click makes one booking. */
  requestId: string;
  status: BookingStatus;
  itemKey: string;
  selection: Selection;
  title: string;
  detail: string;
  path: string;
  seats: number;
  amountINR: number;
  /** Seats on sale when this was booked. */
  capacity: number;
  customer: Omit<BookingInput, "others">;
  others: BookingInput["others"];
  /** Set by the admin panel's first change; until then it's the customer and the others. Use guestsOf(). */
  guests?: Guest[];
  /** Added by hand in the admin panel, for people who paid another way. Missing means it was paid online. */
  payMethod?: PayMethod;
  note?: string;
  notice?: Notice;
  /** Goes up with every change in the admin panel, so two people can't undo each other's work. */
  rev?: number;
  /** Refunds sent from the admin panel. The automatic one is `refundStatus` below. */
  refunds?: Refund[];
  /** What Cashfree received, when that isn't `amountINR`. */
  paidINR?: number;
  /** Names, ages and the phone number were removed on request. */
  erasedAt?: Date;
  paymentSessionId?: string;
  /** The order can be paid until then. No seat is kept meanwhile. */
  payBefore?: Date;
  createdAt: Date;
  updatedAt: Date;
  checkedAt?: Date;
  paidAt?: Date;
  refundReason?: "no_seat" | "wrong_amount" | "cancelled";
  /** Cashfree's own status of an automatic refund. */
  refundStatus?: RefundStatus;
};

export type BookingDeps = { db: Db; gateway: Gateway; baseUrl: string; now?: () => Date };

export type CreateResult =
  | { ok: true; bookingId: string; paymentSessionId: string }
  | { ok: false; reason: "closed" | "try_again" | "gateway" }
  | { ok: false; reason: "sold_out"; seatsLeft: number }
  | { ok: false; reason: "invalid"; errors: FieldErrors };

export const guestsOf = ({ guests, customer, others }: Pick<Booking, "guests" | "customer" | "others">): Guest[] =>
  guests ?? [{ name: customer.name, age: customer.age }, ...others];

export const bookingsIn = (db: Db) => db.collection<Booking>("bookings");

export async function ensureIndexes(db: Db): Promise<void> {
  await bookingsIn(db).createIndexes([
    { key: { requestId: 1 }, unique: true },
    { key: { code: 1 }, unique: true },
    { key: { itemKey: 1, status: 1 } },
    { key: { status: 1, checkedAt: 1 } },
  ]);
}

export async function createBooking(
  { db, gateway, baseUrl, now = () => new Date() }: BookingDeps,
  { selection, requestId, form }: { selection: Selection; requestId: string; form: unknown },
): Promise<CreateResult> {
  const time = now();
  const item = await resolveItem(selection, time.getTime());
  if (!item) return { ok: false, reason: "closed" };
  const checked = validateBooking(form, item);
  if ("errors" in checked) return { ok: false, reason: "invalid", errors: checked.errors };
  const { others, ...customer } = checked.value;
  const seats = others.length + 1;

  const bookings = bookingsIn(db);
  const repeat = await bookings.findOne({ requestId });
  if (repeat) return repeatResult(repeat, time);

  // Only a first look: the seat is taken when the payment arrives.
  const seatsLeft = Math.max(0, item.seats - (await seatsSold(db, item.key)));
  if (seats > seatsLeft) return { ok: false, reason: "sold_out", seatsLeft };

  const booking: Booking = {
    _id: `a630_${randomBytes(16).toString("hex")}`,
    code: bookingCode(),
    requestId,
    status: "pending",
    itemKey: item.key,
    selection,
    title: item.title,
    detail: item.detail,
    path: item.path,
    seats,
    amountINR: item.priceINR * seats,
    capacity: item.seats,
    customer,
    others,
    payBefore: new Date(time.getTime() + PAY_MINUTES * 60_000),
    createdAt: time,
    updatedAt: time,
  };
  try {
    await bookings.insertOne(booking);
  } catch (error) {
    // The same click arrived twice at the same moment.
    if ((error as { code?: number }).code === 11000) return { ok: false, reason: "try_again" };
    throw error;
  }

  try {
    const { sessionId } = await gateway.createOrder({
      orderId: booking._id,
      amountINR: booking.amountINR,
      customerName: customer.name,
      customerPhone: customer.phone,
      expiresAt: booking.payBefore!,
      tags: { booking: booking.code, item: item.title, details: item.detail, seats: String(seats) },
      returnUrl: `${baseUrl}/booking/${booking._id}`,
      ...(baseUrl.startsWith("https://") ? { notifyUrl: `${baseUrl}/api/payments/webhook` } : {}),
    });
    await bookings.updateOne({ _id: booking._id }, { $set: { paymentSessionId: sessionId } });
    return { ok: true, bookingId: booking._id, paymentSessionId: sessionId };
  } catch (error) {
    // The customer never got a way to pay.
    await bookings.updateOne({ _id: booking._id }, { $set: { status: "expired", updatedAt: time } });
    console.error("[payments] order not created", booking._id, error instanceof Error ? error.message : error);
    return { ok: false, reason: "gateway" };
  }
}

function repeatResult(booking: Booking, time: Date): CreateResult {
  return booking.status === "pending" && booking.paymentSessionId && booking.payBefore! > time
    ? { ok: true, bookingId: booking._id, paymentSessionId: booking.paymentSessionId }
    : { ok: false, reason: "try_again" };
}

/** No 0/O or 1/I, so it's easy to read out. */
export function bookingCode(): string {
  const letters = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return `A630-${Array.from({ length: 7 }, () => letters[randomInt(letters.length)]).join("")}`;
}

export type BookingState = "confirmed" | "checking" | "not_completed" | "expired" | "refund" | "refunding" | "refunded" | "cancelled";
export type Checked = { booking: Booking; state: BookingState; canPay?: boolean };
type Deps = Pick<BookingDeps, "db" | "gateway" | "now">;

/** Cashfree won't move these on, so a person has to. */
export const REFUND_FAILED = ["CANCELLED", "REJECTED"];
const AUTO_REFUND: Booking["refundReason"][] = ["no_seat", "cancelled"];
export const isAutoRefund = (booking: Booking) => AUTO_REFUND.includes(booking.refundReason) && !REFUND_FAILED.includes(booking.refundStatus ?? "");

function settledState(booking: Booking): BookingState {
  if (booking.status === "paid") return "confirmed";
  if (booking.status === "refunded" || booking.status === "cancelled") return booking.status;
  if (booking.status === "needs_refund") return isAutoRefund(booking) ? "refunding" : "refund";
  return "expired";
}

/**
 * Asks Cashfree what happened to a booking's payment and saves the answer. The
 * return page, the webhook and the cron job all come through here, in any
 * order and any number of times. Null when there's no such booking.
 */
export async function checkBooking(deps: Deps, bookingId: string): Promise<Checked | null> {
  const { db, gateway, now = () => new Date() } = deps;
  let booking = await bookingsIn(db).findOne({ _id: bookingId });
  if (!booking) return null;
  if (hasOpenRefunds(booking)) booking = await settleRefunds(deps, booking);
  if (booking.status === "needs_refund") return refund(deps, booking);
  if (booking.status === "paid" && (await isCancelled(booking.selection))) return { booking, state: "cancelled" };
  // Added by hand: Cashfree has never heard of it.
  if (booking.payMethod || ["paid", "refunded", "cancelled"].includes(booking.status)) return { booking, state: settledState(booking) };
  // Never reached Cashfree: nothing to ask about.
  if (!booking.paymentSessionId && booking.status === "expired") return { booking, state: "expired" };

  const order = await gateway.getOrder(bookingId);
  const time = now();
  if (order?.status === "PAID") return settlePaid(deps, booking, order, time);

  // An attempt started before the deadline can still go through after it.
  if (order && (await gateway.hasPendingPayment(bookingId))) {
    await bookingsIn(db).updateOne({ _id: bookingId }, { $set: { checkedAt: time } });
    return { booking, state: "checking" };
  }
  if (order?.status === "ACTIVE" || order?.status === "TERMINATION_REQUESTED") {
    await bookingsIn(db).updateOne({ _id: bookingId }, { $set: { checkedAt: time } });
    const hasSeats = booking.seats <= (await capacityOf(booking)) - (await seatsSold(db, booking.itemKey));
    if (order.status === "ACTIVE" && !hasSeats) await closeOrder(gateway, bookingId);
    return { booking, state: "not_completed", canPay: order.status === "ACTIVE" && hasSeats && booking.payBefore! > time };
  }
  // A booking whose order is still being created isn't expired yet.
  if (!order && booking.payBefore! > time) return { booking, state: "checking" };

  const saved = await finish(db, booking, { status: "expired" }, time);
  return { booking: saved, state: settledState(saved) };
}

/** Seats on sale now, or when it was booked if the item has since closed. None once it's cancelled. */
async function capacityOf(booking: Booking): Promise<number> {
  if (await isCancelled(booking.selection)) return 0;
  return (await resolveItem(booking.selection, booking.createdAt.getTime()))?.seats ?? booking.capacity;
}

async function settlePaid(deps: Deps, booking: Booking, order: { amount: number; currency: string }, time: Date): Promise<Checked> {
  const { db } = deps;
  if (order.currency !== "INR" || Math.abs(order.amount - booking.amountINR) > 0.001) {
    const saved = await finish(db, booking, { status: "needs_refund", refundReason: "wrong_amount", paidINR: order.amount }, time);
    return saved.status === "needs_refund" ? refund(deps, saved) : { booking: saved, state: settledState(saved) };
  }
  const gotSeats = await takeSeats(db, booking.itemKey, await capacityOf(booking), { id: booking._id, seats: booking.seats });
  const saved = await finish(db, booking, gotSeats ? { status: "paid", paidAt: time } : { status: "needs_refund", refundReason: (await isCancelled(booking.selection)) ? "cancelled" : "no_seat" }, time);
  if (saved.status === "needs_refund") return refund(deps, saved);
  if (gotSeats) await closeOrdersThatNoLongerFit(deps, saved);
  return { booking: saved, state: settledState(saved) };
}

/** Saves the outcome. Only the first final answer counts; a check running at the same time reads that one back. */
async function finish(db: Db, { _id }: Booking, change: Pick<Booking, "status"> & Partial<Booking>, time: Date): Promise<Booking> {
  await bookingsIn(db).updateOne(
    { _id, status: { $in: ["pending", "expired"] } },
    { $set: { ...change, updatedAt: time, checkedAt: time } },
  );
  return (await bookingsIn(db).findOne({ _id }))!;
}

/** Gives the money back when there was no seat. Whatever fails here is tried again by the cron job. */
async function refund({ db, gateway, now = () => new Date() }: Deps, booking: Booking): Promise<Checked> {
  // A check running at the same time may have taken seats after this was decided.
  await releaseSeats(db, booking.itemKey, booking._id);
  if (!isAutoRefund(booking)) {
    console.error("[payments] refund by hand", booking._id, booking.refundReason, booking.refundStatus ?? "");
    return { booking, state: "refund" };
  }
  // One fixed ID per booking: Cashfree refuses to use it twice.
  const refundId = booking._id.replace("a630_", "rf_");
  try {
    const refundStatus = (await gateway.getRefund(booking._id, refundId))
      ?? (await gateway.createRefund(booking._id, { refundId, amountINR: booking.amountINR, note: `${booking.refundReason === "cancelled" ? "Event cancelled" : "No seat left"}, booking ${booking.code}` }));
    const time = now();
    const change = { refundStatus, updatedAt: time, checkedAt: time, ...(refundStatus === "SUCCESS" ? { status: "refunded" as const } : {}) };
    await bookingsIn(db).updateOne({ _id: booking._id, status: "needs_refund" }, { $set: change });
    const saved = { ...booking, ...change };
    return { booking: saved, state: settledState(saved) };
  } catch (error) {
    console.error("[payments] refund not started yet", booking._id, error instanceof Error ? error.message : error);
    return { booking, state: "refunding" };
  }
}

async function closeOrder(gateway: Gateway, id: string): Promise<void> {
  await gateway.closeOrder(id).catch((error: unknown) => {
    console.error("[payments] order not closed", id, error instanceof Error ? error.message : error);
  });
}

/** Stops people from paying for seats that just went. Best effort: a late payment is refunded. */
async function closeOrdersThatNoLongerFit({ db, gateway }: Deps, sold: Booking): Promise<void> {
  const left = (await capacityOf(sold)) - (await seatsSold(db, sold.itemKey));
  const open = await bookingsIn(db)
    .find({ itemKey: sold.itemKey, status: "pending", paymentSessionId: { $exists: true }, seats: { $gt: left } })
    .limit(30).project<{ _id: string }>({ _id: 1 }).toArray();
  await Promise.all(open.map(({ _id }) => closeOrder(gateway, _id)));
}

/** Stops payments for something that was just cancelled. */
export async function closeOpenOrders({ db, gateway }: Pick<Deps, "db" | "gateway">, itemKey: string): Promise<void> {
  const open = await bookingsIn(db)
    .find({ itemKey, status: "pending", paymentSessionId: { $exists: true } }).project<{ _id: string }>({ _id: 1 }).toArray();
  await Promise.all(open.map(({ _id }) => closeOrder(gateway, _id)));
}

/** For the cron job: settles bookings whose customer never came back to the site, and refunds under way. */
export async function checkOpenBookings(deps: Deps, limit = 50) {
  const time = (deps.now ?? (() => new Date()))();
  const ago = (minutes: number) => new Date(time.getTime() - minutes * 60_000);
  const open = await bookingsIn(deps.db)
    .find({
      $or: [
        { status: "pending", createdAt: { $lt: ago(2) } },
        { status: "needs_refund", refundReason: { $in: AUTO_REFUND }, refundStatus: { $nin: REFUND_FAILED } },
        { refunds: { $elemMatch: { status: { $nin: REFUND_DONE } } } },
        // A bank can confirm late, so look at expired ones a few more times.
        { status: "expired", paymentSessionId: { $exists: true }, createdAt: { $gt: ago(180) }, checkedAt: { $lt: ago(30) } },
      ],
    })
    .sort({ checkedAt: 1 }).limit(limit).project<{ _id: string }>({ _id: 1 }).toArray();
  const result = { checked: 0, failed: 0 };
  for (const { _id } of open) {
    try {
      await checkBooking(deps, _id);
      result.checked += 1;
    } catch (error) {
      result.failed += 1;
      console.error("[payments] check failed", _id, error instanceof Error ? error.message : error);
    }
  }
  return result;
}
