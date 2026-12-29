import { checkBooking } from "@/lib/payments/bookings";
import { isValidWebhook } from "@/lib/payments/cashfree";
import { paymentsConfig } from "@/lib/payments/config";
import { paymentsService } from "@/lib/payments/service";

/**
 * Cashfree calls this when a payment changes. It only tells us which order to
 * look at: checkBooking then asks Cashfree for the real status, so repeated or
 * out-of-order calls are harmless. Any answer but 200 makes Cashfree retry.
 */
export async function POST(request: Request) {
  const config = paymentsConfig();
  if (!config) return new Response(null, { status: 503 });
  // The signature covers the exact bytes, so read the raw text, not JSON.
  const rawBody = await request.text();
  if (!isValidWebhook(request.headers.get("x-webhook-signature"), request.headers.get("x-webhook-timestamp"), rawBody, config.clientSecret)) {
    return new Response(null, { status: 401 });
  }
  let orderId: unknown;
  try {
    const data = JSON.parse(rawBody)?.data;
    orderId = data?.order?.order_id ?? data?.refund?.order_id;
  } catch { /* signed, but nothing we can use */ }
  if (typeof orderId !== "string") return new Response(null, { status: 200 });
  try {
    await checkBooking((await paymentsService())!, orderId);
    return new Response(null, { status: 200 });
  } catch (error) {
    console.error("[payments] webhook", orderId, error instanceof Error ? error.message : error);
    return new Response(null, { status: 500 });
  }
}
