import type { Db } from "mongodb";
import { bookingsIn, type Booking } from "./bookings";
import type { Gateway, RefundStatus } from "./cashfree";

/**
 * Refunds sent from the admin panel. Each is written to the booking first, with
 * its own ID, and only then sent. If anything stops in between, the same ID is
 * looked up and sent again, and Cashfree never accepts one ID twice.
 */
export type Refund = {
  id: string;
  amountINR: number;
  /** Cashfree's status, or SENDING until it has answered. Money given back by hand is SUCCESS right away. */
  status: RefundStatus;
  at: Date;
  by: string;
  /** Why Cashfree hasn't accepted it yet. */
  error?: string;
  /** Never reached Cashfree, and the owner gave up on it. */
  dropped?: boolean;
};

export const REFUND_DONE = ["SUCCESS", "CANCELLED", "REJECTED"];
const FAILED = ["CANCELLED", "REJECTED"];

export const hasOpenRefunds = ({ refunds = [] }: Booking) => refunds.some(({ status }) => !REFUND_DONE.includes(status));
const total = (refunds: Refund[]) => refunds.reduce((sum, { amountINR }) => sum + amountINR, 0);
export const paidAmount = ({ paidINR, amountINR }: Booking) => paidINR ?? amountINR;
/** Money that went back or is on its way. */
export function refundedAmount(booking: Booking): number {
  if (booking.refundStatus && !FAILED.includes(booking.refundStatus)) return paidAmount(booking);
  return total((booking.refunds ?? []).filter(({ status }) => !FAILED.includes(status)));
}

type Deps = { db: Db; gateway: Gateway; now?: () => Date };

/** Asks Cashfree about every refund that isn't finished, and sends those it never got. */
export async function settleRefunds({ db, gateway, now = () => new Date() }: Deps, booking: Booking): Promise<Booking> {
  for (const refund of booking.refunds ?? []) {
    if (REFUND_DONE.includes(refund.status)) continue;
    const where = { _id: booking._id, refunds: { $elemMatch: { id: refund.id, status: refund.status } } };
    try {
      const status = (await gateway.getRefund(booking._id, refund.id))
        ?? (await gateway.createRefund(booking._id, { refundId: refund.id, amountINR: refund.amountINR, note: `Refund for booking ${booking.code}` }));
      await bookingsIn(db).updateOne(where, { $set: { "refunds.$.status": status, updatedAt: now(), checkedAt: now() }, $unset: { "refunds.$.error": "" } });
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown";
      console.error("[payments] refund not started yet", booking._id, refund.id, message);
      await bookingsIn(db).updateOne(where, { $set: { "refunds.$.error": message.slice(0, 200), checkedAt: now() } });
    }
  }
  const saved = (await bookingsIn(db).findOne({ _id: booking._id }))!;
  // Money we should never have had is all back.
  if (saved.status === "needs_refund" && total((saved.refunds ?? []).filter(({ status }) => status === "SUCCESS")) >= paidAmount(saved)) {
    await bookingsIn(db).updateOne({ _id: saved._id, status: "needs_refund" }, { $set: { status: "refunded" } });
    return { ...saved, status: "refunded" };
  }
  return saved;
}
