import { bookingsIn, checkBooking, type Checked } from "@/lib/payments/bookings";
import { GatewayError } from "@/lib/payments/cashfree";
import { isRateLimited } from "@/lib/payments/rate-limit";
import { paymentsService } from "@/lib/payments/service";

const noStore = { "Cache-Control": "no-store" };

/** What the page after payment shows. Never returns names, phone numbers or ages. */
export async function GET(request: Request) {
  if (isRateLimited(request, "status", 120, 60_000)) return Response.json({ reason: "too_many" }, { status: 429, headers: noStore });
  const id = new URL(request.url).searchParams.get("booking") ?? "";
  if (!/^a630_[0-9a-f]{32}$/.test(id)) return Response.json({ reason: "not_found" }, { status: 404, headers: noStore });
  try {
    const service = await paymentsService();
    const result = service && (await checkBooking(service, id).catch(async (error): Promise<Checked | null> => {
      if (!(error instanceof GatewayError)) throw error;
      // Cashfree isn't answering: still show the booking, so they have an ID to ask about.
      console.error("[payments] status", id, error.message);
      const booking = await bookingsIn(service.db).findOne({ _id: id });
      return booking && { booking, state: "checking" };
    }));
    if (!service || !result) return Response.json({ reason: "not_found" }, { status: 404, headers: noStore });
    const { booking, state, canPay } = result;
    return Response.json({
      state,
      code: booking.code,
      title: booking.title,
      detail: booking.detail,
      path: booking.path,
      seats: booking.seats,
      amountINR: booking.amountINR,
      ...(booking.refundReason === "cancelled" ? { cancelled: true } : {}),
      // Lets them finish the same order.
      ...(canPay
        ? { retry: { paymentSessionId: booking.paymentSessionId, mode: service.config.mode } }
        : {}),
    }, { headers: noStore });
  } catch (error) {
    console.error("[payments] status", id, error instanceof Error ? error.message : error);
    return Response.json({ reason: "unavailable" }, { status: 503, headers: noStore });
  }
}
