import type { Db } from "mongodb";
import { eventStatus } from "@/lib/events/status";
import { listEvents } from "@/lib/events/store";
import { listAdminItems } from "@/lib/payments/items";
import { bookingsNeedingAttention, bookingsToday, bookingsToTell } from "@/lib/payments/list";
import { todayInIndia } from "@/lib/payments/manage";
import { seatsSold } from "@/lib/payments/seats";
import { siteStore } from "@/lib/site/store";
import { tripStore } from "@/lib/trips/store";

type Todo = { href: string; title: string; text: string };

/** What the owner sees first: what's waiting, what's next, and what came in today. */
export async function homeFor(db: Db) {
  const [events, trips, site, items, refunds, toTell, todays] = await Promise.all([
    listEvents(db), tripStore.list(db), siteStore.list(db), listAdminItems(), bookingsNeedingAttention(db), bookingsToTell(db), bookingsToday(db),
  ]);
  const today = todayInIndia();
  const next = items.filter(({ cancelled, lastDay }) => !cancelled && lastDay >= today).slice(0, 6);
  const people = (n: number) => (n === 1 ? "1 booking" : `${n} bookings`);

  const todo: Todo[] = [];
  if (refunds.length > 0) todo.push({ href: "/admin/bookings?status=attention", title: "A refund is stuck", text: `${people(refunds.length)}. Open it to see what to do.` });
  if (toTell.length > 0) todo.push({ href: "/admin/bookings#tell", title: "Tell people about a change", text: `${people(toTell.length)}. The WhatsApp messages are ready.` });
  for (const { _id, draft, live } of events) {
    if (live && eventStatus(live) === "Completed" && !draft.recap?.gallery.length) todo.push({ href: `/admin/events/${_id}#recap`, title: `Add photos of ${live.title}`, text: "The event is over and its page has no recap yet." });
  }

  const drafts = ([["events", events], ["trips", trips], ["website", site]] as const).flatMap(([path, docs]) => docs
    .filter(({ archived, live, changed }) => !archived && (!live || changed))
    .map(({ _id, draft, live }) => ({ href: path === "website" ? "/admin/website" : `/admin/${path}/${_id}`, title: draft.title || "Untitled", live: Boolean(live) })));

  return {
    todo, drafts,
    coming: await Promise.all(next.map(async ({ key, title, detail, capacity }) => ({ key, title, detail, capacity, taken: await seatsSold(db, key) }))),
    today: todays.map(({ _id, customer, title, seats }) => ({ id: _id, name: customer.name, title, seats })),
  };
}
