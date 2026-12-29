import { createBooking } from "@/lib/payments/bookings";
import { parseSelection } from "@/lib/payments/items";
import { isRateLimited } from "@/lib/payments/rate-limit";
import { paymentsService } from "@/lib/payments/service";

const MAX_BODY = 20_000;
const STATUS = { invalid: 400, closed: 409, sold_out: 409, try_again: 409, gateway: 502 } as const;

/** Starts a Cashfree order. The seat is only taken once it is paid. The price always comes from the server. */
export async function POST(request: Request) {
  if (isRateLimited(request, "create", 60, 10 * 60_000)) return Response.json({ reason: "too_many" }, { status: 429 });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return Response.json({ reason: "bad_request" }, { status: 415 });

  const text = await request.text();
  let body: Record<string, unknown> | null = null;
  if (text.length <= MAX_BODY) {
    try { body = JSON.parse(text); } catch { /* answered below */ }
  }
  const selection = parseSelection(body?.selection);
  const requestId = body?.requestId;
  if (!body || !selection || typeof requestId !== "string" || !/^[0-9a-f-]{36}$/.test(requestId)) {
    return Response.json({ reason: "bad_request" }, { status: 400 });
  }

  try {
    const service = await paymentsService();
    if (!service) return Response.json({ reason: "closed" }, { status: 409 });
    const { ok, ...result } = await createBooking(service, { selection, requestId, form: body.form });
    if (ok) return Response.json({ ...result, mode: service.config.mode });
    return Response.json(result, { status: STATUS[(result as { reason: keyof typeof STATUS }).reason] });
  } catch (error) {
    console.error("[payments] create", error instanceof Error ? error.message : error);
    return Response.json({ reason: "gateway" }, { status: 503 });
  }
}
