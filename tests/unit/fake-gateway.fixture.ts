import { GatewayError, type Gateway, type GatewayOrder, type NewOrder } from "@/lib/payments/cashfree";

/** A pretend Cashfree whose answers the test sets. */
export function fakeGateway() {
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
