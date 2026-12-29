import { resolveSeats } from "@/lib/payments/items";
import { seatsSold } from "@/lib/payments/seats";
import { paymentsService } from "@/lib/payments/service";

/** How many online seats are left. `seatsLeft: null` means it can't be paid for online right now. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const now = new Date();
  const item = resolveSeats(params.get("kind") ?? "", params.get("slug") ?? "", params.get("departure") ?? "", now.getTime());
  let seatsLeft: number | null = null;
  if (item) {
    try {
      const service = await paymentsService();
      if (service) seatsLeft = Math.max(0, item.seats - (await seatsSold(service.db, item.key)));
    } catch (error) {
      console.error("[payments] availability", error instanceof Error ? error.message : error);
    }
  }
  return Response.json({ seatsLeft }, { headers: { "Cache-Control": "no-store" } });
}
