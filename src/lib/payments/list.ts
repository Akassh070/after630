import type { Db, Filter } from "mongodb";
import { bookingsIn, guestsOf, isAutoRefund, REFUND_FAILED, type Booking } from "./bookings";
import { activeGuests } from "./manage";
import { paidAmount, refundedAmount } from "./refunds";

/** Finding and reading bookings in the admin panel. */

export const FILTERS = { "": "Confirmed", attention: "Refund stuck", cancelled: "Cancelled or refunded", unpaid: "Not paid" } as const;
export type StatusFilter = keyof typeof FILTERS;
export const isFilter = (value: string): value is StatusFilter => value in FILTERS;

/** Money that should go back but is stuck, so the owner has to look. */
export function needsAttention(booking: Booking): boolean {
  if (booking.status === "needs_refund" && !isAutoRefund(booking) && refundedAmount(booking) < paidAmount(booking)) return true;
  const last = booking.refunds?.at(-1);
  return Boolean(last && !last.dropped && (last.error ? last.status === "SENDING" : REFUND_FAILED.includes(last.status)));
}
export async function bookingsNeedingAttention(db: Db): Promise<Booking[]> {
  const found = await bookingsIn(db).find({ $or: [{ status: "needs_refund" }, { "refunds.0": { $exists: true } }] }).sort({ createdAt: -1 }).toArray();
  return found.filter(needsAttention);
}

/** People with a seat who don't know yet that something changed or was cancelled. */
export const bookingsToTell = (db: Db) => bookingsIn(db).find({ status: "paid", notice: { $exists: true }, "notice.doneAt": { $exists: false } }).sort({ itemKey: 1 }).toArray();
/** Everything booked since that day (YYYY-MM-DD) began in India, whatever became of it. */
export const bookingsSince = (db: Db, day: string) => bookingsIn(db).find({ createdAt: { $gte: new Date(`${day}T00:00:00+05:30`) } }).toArray();
/** What you keep: paid, less what went back. */
export const moneyIn = (bookings: Booking[]) => bookings.reduce((sum, booking) => sum + paidAmount(booking) - refundedAmount(booking), 0);

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function findBookings(db: Db, { itemKey = "", status = "", q = "" }: { itemKey?: string; status?: StatusFilter; q?: string }, limit = 300): Promise<Booking[]> {
  const where: Filter<Booking>[] = [];
  if (itemKey) where.push({ itemKey });
  const text = q.trim().slice(0, 80);
  if (text) {
    const pattern = new RegExp(escape(text), "i");
    const digits = text.replace(/\D/g, "").slice(-10);
    where.push({ $or: [
      { code: pattern }, { "customer.name": pattern }, { "others.name": pattern }, { "guests.name": pattern },
      ...(digits.length >= 4 ? [{ "customer.phone": new RegExp(digits) }] : []),
    ] });
  }
  // A search looks everywhere, unless one kind was chosen.
  if (status === "cancelled") where.push({ status: { $in: ["cancelled", "refunded"] } });
  else if (status === "unpaid") where.push({ status: { $in: ["pending", "expired"] } });
  else if (status === "" && !text) where.push({ status: "paid" });
  const filter = where.length > 0 ? { $and: where } : {};
  if (status === "attention") return (await bookingsIn(db).find(filter).sort({ createdAt: -1 }).toArray()).filter(needsAttention).slice(0, limit);
  return bookingsIn(db).find(filter).sort({ createdAt: -1 }).limit(limit).toArray();
}

export const PAID_STATUSES = ["paid", "cancelled", "needs_refund", "refunded"];
export const wasPaid = ({ status }: Booking) => PAID_STATUSES.includes(status);

/** What came in and what stayed, for one event or trip date. */
export async function moneyFor(db: Db, itemKey: string) {
  const all = (await bookingsIn(db).find({ itemKey }).toArray()).filter(wasPaid);
  const sum = (items: Booking[], of: (booking: Booking) => number) => items.reduce((total, item) => total + of(item), 0);
  return {
    people: sum(all.filter(({ status }) => status === "paid"), ({ seats }) => seats),
    online: sum(all.filter(({ payMethod }) => !payMethod), paidAmount),
    byHand: sum(all.filter(({ payMethod }) => payMethod), paidAmount),
    refunded: sum(all, refundedAmount),
  };
}

export const STATUS_NAMES: Record<Booking["status"], string> = {
  paid: "Confirmed", pending: "Not paid yet", expired: "Not paid", needs_refund: "Refund due", refunded: "Refunded", cancelled: "Cancelled",
};

/** Opens in Excel. Text a customer typed must never run there as a formula. */
export function bookingsCsv(bookings: Booking[]): string {
  const cell = (value: unknown) => {
    const text = String(value ?? "");
    const safe = typeof value === "string" && /^\s*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const time = (at?: Date) => at?.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) ?? "";
  const rows = bookings.map((booking) => [
    booking.code, STATUS_NAMES[booking.status], booking.title, booking.detail, booking.customer.name, booking.customer.phone, booking.customer.profession,
    booking.status === "cancelled" ? 0 : booking.seats,
    (booking.status === "cancelled" ? guestsOf(booking) : activeGuests(booking)).map(({ name, age }) => `${name} (${age})`).join(", "),
    booking.payMethod ?? "Online", wasPaid(booking) ? paidAmount(booking) : 0, refundedAmount(booking), time(booking.createdAt), booking.note,
  ]);
  const head = ["Booking ID", "Status", "Event or trip", "Date", "Name", "Phone", "Profession", "Seats", "People and ages", "Paid by", "Paid ₹", "Refunded ₹", "Booked on", "Note"];
  // The first character tells Excel it's Unicode, so Hindi and Gujarati names stay readable.
  return `\uFEFF${[head, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
