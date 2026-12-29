import { timingSafeEqual } from "node:crypto";
import { checkOpenBookings } from "@/lib/payments/bookings";
import { paymentsService } from "@/lib/payments/service";

/** Run every few minutes by cron, with `Authorization: Bearer <PAYMENTS_CRON_SECRET>`. */
export async function POST(request: Request) {
  const secret = process.env.PAYMENTS_CRON_SECRET?.trim();
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (!secret || expected.length !== received.length || !timingSafeEqual(expected, received)) return new Response(null, { status: 401 });
  try {
    const service = await paymentsService();
    if (!service) return new Response(null, { status: 503 });
    return Response.json(await checkOpenBookings(service));
  } catch (error) {
    console.error("[payments] reconcile", error instanceof Error ? error.message : error);
    return new Response(null, { status: 503 });
  }
}
