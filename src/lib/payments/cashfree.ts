import { createHmac, timingSafeEqual } from "node:crypto";

/** Cashfree PG API: https://www.cashfree.com/docs/api-reference/payments/latest */
const API_VERSION = "2025-01-01";

export type GatewayOrder = { status: string; amount: number; currency: string };
export type NewOrder = {
  orderId: string;
  amountINR: number;
  customerName: string;
  customerPhone: string;
  expiresAt: Date;
  /** Shown next to the payment in the Cashfree dashboard. */
  tags: Record<string, string>;
  returnUrl: string;
  notifyUrl?: string;
};

/** SUCCESS, PENDING, ONHOLD (our Cashfree balance is too low), PENDING_APPROVAL, CANCELLED or REJECTED. */
export type RefundStatus = string;

/** The payment gateway as bookings.ts sees it, so another one can be swapped in. */
export type Gateway = {
  createOrder(order: NewOrder): Promise<{ sessionId: string }>;
  /** Null when Cashfree doesn't know the order. */
  getOrder(orderId: string): Promise<GatewayOrder | null>;
  /** True while a payment attempt could still succeed. */
  hasPendingPayment(orderId: string): Promise<boolean>;
  /** Asks Cashfree to stop taking payment. An attempt already under way can still succeed. */
  closeOrder(orderId: string): Promise<void>;
  /** Null when no refund with this ID exists. */
  getRefund(orderId: string, refundId: string): Promise<RefundStatus | null>;
  /** The same refund ID can never refund twice. */
  createRefund(orderId: string, refund: { refundId: string; amountINR: number; note: string }): Promise<RefundStatus>;
};

/** Cashfree rejects an order with anything but plain ASCII in its tags. */
export function toPlainText(text: string): string {
  return text.replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/₹/g, "Rs ").replace(/\s*·\s*/g, ", ")
    .normalize("NFKD").replace(/[^\x20-\x7e]/g, "").trim();
}

export class GatewayError extends Error {}

export function cashfreeGateway({ apiUrl, clientId, clientSecret }: { apiUrl: string; clientId: string; clientSecret: string }): Gateway {
  async function call(path: string, body?: unknown, method = body ? "POST" : "GET"): Promise<{ status: number; data: unknown }> {
    let response: Response;
    try {
      response = await fetch(`${apiUrl}${path}`, {
        method,
        headers: {
          "x-client-id": clientId,
          "x-client-secret": clientSecret,
          "x-api-version": API_VERSION,
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
    } catch (error) {
      throw new GatewayError(`Cashfree unreachable (${error instanceof Error ? error.name : "unknown"})`);
    }
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok && response.status !== 404) {
      // Only Cashfree's error code: its message can repeat customer details.
      throw new GatewayError(`Cashfree HTTP ${response.status} ${String((data as { code?: unknown } | null)?.code ?? "")}`.trim());
    }
    return { status: response.status, data };
  }

  function refundStatus(data: unknown): RefundStatus {
    const status = (data as { refund_status?: unknown } | null)?.refund_status;
    if (typeof status !== "string") throw new GatewayError("Cashfree returned an unreadable refund");
    return status;
  }

  return {
    async createOrder(order) {
      const { status, data } = await call("/orders", {
        order_id: order.orderId,
        order_amount: order.amountINR,
        order_currency: "INR",
        order_expiry_time: order.expiresAt.toISOString(),
        customer_details: {
          customer_id: `c_${order.customerPhone}`,
          customer_name: toPlainText(order.customerName).replace(/[^A-Za-z .'-]/g, "").trim() || "Guest",
          customer_phone: order.customerPhone,
        },
        order_meta: { return_url: order.returnUrl, ...(order.notifyUrl ? { notify_url: order.notifyUrl } : {}) },
        order_tags: Object.fromEntries(Object.entries(order.tags).map(([key, value]) => [key, toPlainText(value).slice(0, 250) || "-"])),
      });
      const sessionId = (data as { payment_session_id?: unknown } | null)?.payment_session_id;
      if (status === 404 || typeof sessionId !== "string") throw new GatewayError("Cashfree returned no payment session");
      return { sessionId };
    },
    async getOrder(orderId) {
      const { status, data } = await call(`/orders/${encodeURIComponent(orderId)}`);
      if (status === 404) return null;
      const order = data as { order_status?: unknown; order_amount?: unknown; order_currency?: unknown } | null;
      if (typeof order?.order_status !== "string") throw new GatewayError("Cashfree returned an unreadable order");
      return { status: order.order_status, amount: Number(order.order_amount), currency: String(order.order_currency) };
    },
    async hasPendingPayment(orderId) {
      const { data } = await call(`/orders/${encodeURIComponent(orderId)}/payments`);
      return Array.isArray(data) && data.some((p: { payment_status?: unknown }) => p?.payment_status === "PENDING" || p?.payment_status === "SUCCESS");
    },
    async closeOrder(orderId) {
      await call(`/orders/${encodeURIComponent(orderId)}`, { order_status: "TERMINATED" }, "PATCH");
    },
    async getRefund(orderId, refundId) {
      const { status, data } = await call(`/orders/${encodeURIComponent(orderId)}/refunds/${encodeURIComponent(refundId)}`);
      return status === 404 ? null : refundStatus(data);
    },
    async createRefund(orderId, { refundId, amountINR, note }) {
      const { data } = await call(`/orders/${encodeURIComponent(orderId)}/refunds`, {
        refund_id: refundId, refund_amount: amountINR, refund_note: toPlainText(note).slice(0, 100), refund_speed: "STANDARD",
      });
      return refundStatus(data);
    },
  };
}

/** Base64(HMAC-SHA256(timestamp + raw body, client secret)), as Cashfree documents it. */
export function signWebhook(timestamp: string, rawBody: string, clientSecret: string): string {
  return createHmac("sha256", clientSecret).update(timestamp + rawBody).digest("base64");
}

export function isValidWebhook(signature: string | null, timestamp: string | null, rawBody: string, clientSecret: string): boolean {
  if (!signature || !timestamp) return false;
  const expected = Buffer.from(signWebhook(timestamp, rawBody, clientSecret));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
