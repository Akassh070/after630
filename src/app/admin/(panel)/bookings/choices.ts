import type { Db } from "mongodb";
import { listAdminItems } from "@/lib/payments/items";
import { todayInIndia } from "@/lib/payments/manage";
import { seatsSold } from "@/lib/payments/seats";

/** Every event, and trip date with its cities and packages, that a booking can still go into. */
export async function bookingChoices(db: Db) {
  const today = todayInIndia();
  const open = (await listAdminItems()).filter(({ cancelled, lastDay }) => !cancelled && (!lastDay || lastDay >= today));
  return (await Promise.all(open.map(async ({ key, title, detail, capacity, ages, kind, options }) => {
    const left = capacity ? Math.max(0, capacity - (await seatsSold(db, key))) : undefined;
    return options.map(({ label, priceINR }, index) => ({
      value: `${key}|${index}`, priceINR, ages,
      label: `${title} · ${detail}${kind === "trip" && label !== title ? ` · ${label}` : ""} (${left === undefined ? "no seats set" : `${left} left`})`,
    }));
  }))).flat();
}
