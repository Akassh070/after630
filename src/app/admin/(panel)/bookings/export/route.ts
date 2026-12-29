import { requireOwner } from "@/lib/admin/auth";
import { bookingsCsv, findBookings, isFilter } from "@/lib/payments/list";
import { todayInIndia } from "@/lib/payments/manage";

export async function GET(request: Request) {
  const { db } = await requireOwner();
  const params = new URL(request.url).searchParams;
  const status = params.get("status") ?? "";
  const bookings = await findBookings(db, { itemKey: params.get("item") ?? "", status: isFilter(status) ? status : "", q: params.get("q") ?? "" }, 10_000);
  return new Response(bookingsCsv(bookings), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="after630-bookings-${todayInIndia()}.csv"`, "Cache-Control": "no-store" },
  });
}
