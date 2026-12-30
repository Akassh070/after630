import type { Db } from "mongodb";
import type { Issue } from "@/lib/content/form";
import { finishEvent, publishIssues } from "@/lib/events/form";
import { eventStatus } from "@/lib/events/status";
import { listEvents } from "@/lib/events/store";
import { listAdminItems } from "@/lib/payments/items";
import { bookingsNeedingAttention, bookingsSince, bookingsToTell, findBookings, moneyFor, moneyIn, wasPaid } from "@/lib/payments/list";
import { paidAmount } from "@/lib/payments/refunds";
import { daysBetween, todayInIndia } from "@/lib/payments/manage";
import { seatsSold } from "@/lib/payments/seats";
import { siteStore } from "@/lib/site/store";
import { finishSite, siteIssues } from "@/lib/site/form";
import { finishTrip, tripIssues } from "@/lib/trips/form";
import { tripStore } from "@/lib/trips/store";

type Todo = { href: string; title: string; text: string; action: string };
type Unfinished = { href: string; title: string; live: boolean; left: number };

/** What the owner sees first: what's waiting, what's next, and what came in. */
export async function homeFor(db: Db) {
  const today = todayInIndia();
  const [events, trips, site, items, refunds, toTell, latest, thisMonth] = await Promise.all([
    listEvents(db), tripStore.list(db), siteStore.list(db), listAdminItems(), bookingsNeedingAttention(db), bookingsToTell(db),
    findBookings(db, {}, 5), bookingsSince(db, `${today.slice(0, 7)}-01`),
  ]);
  const next = items.filter(({ cancelled, lastDay }) => !cancelled && lastDay >= today).slice(0, 4);
  const people = (n: number) => (n === 1 ? "1 booking" : `${n} bookings`);

  const todo: Todo[] = [];
  if (refunds.length > 0) todo.push({ href: "/admin/bookings?status=attention", title: "A refund is stuck", text: `${people(refunds.length)}. Open it to see what to do.`, action: "See refund" });
  if (toTell.length > 0) todo.push({ href: "/admin/bookings#tell", title: "Tell people about a change", text: `${people(toTell.length)}. The WhatsApp messages are ready.`, action: "Send messages" });
  for (const { _id, draft, live } of events) {
    if (live && eventStatus(live) === "Completed" && !draft.recap?.gallery.length) todo.push({ href: `/admin/events/${_id}#recap`, title: `Add photos of ${live.title}`, text: "The event is over and its page has no photos yet.", action: "Add photos" });
  }

  const drafts: Unfinished[] = [
    ...unfinished("events", events, (event) => publishIssues(finishEvent(event))),
    ...unfinished("trips", trips, (trip) => tripIssues(finishTrip(trip))),
    ...unfinished("website", site, (text) => siteIssues(finishSite(text))),
  ];

  const coming = await Promise.all(next.map(async (item) => {
    const slug = item.path.split("/").pop();
    const event = item.kind === "event" ? events.find(({ live }) => live?.slug === slug) : undefined;
    const trip = item.kind === "trip" ? trips.find(({ live }) => live?.slug === slug) : undefined;
    const [taken, money] = await Promise.all([seatsSold(db, item.key), moneyFor(db, item.key)]);
    return {
      key: item.key, title: item.title, detail: item.detail, capacity: item.capacity, taken,
      moneyIn: money.online + money.byHand - money.refunded,
      photo: item.photo,
      editHref: event ? `/admin/events/${event._id}` : trip ? `/admin/trips/${trip._id}` : undefined,
      /** 0 on the day itself, below 0 while a trip is under way. */
      days: daysBetween(today, item.firstDay),
    };
  }));

  return {
    todo, drafts, coming,
    latest: latest.map((booking) => ({ id: booking._id, name: booking.customer.name, title: booking.title, seats: booking.seats, amountINR: moneyIn([booking]), isRefunded: paidAmount(booking) > 0 && moneyIn([booking]) === 0, at: booking.createdAt })),
    /** Kept from bookings made this month. */
    month: moneyIn(thisMonth.filter(wasPaid)),
  };
}

/** What isn't on the website yet, or has changes that aren't. */
function unfinished<T extends { title: string }>(path: string, docs: { _id: string; draft: T; live?: T | null; archived?: boolean; changed?: boolean }[], check: (draft: T) => Issue[]): Unfinished[] {
  return docs.filter(({ archived, live, changed }) => !archived && (!live || changed)).map(({ _id, draft, live }) => ({
    href: path === "website" ? "/admin/website" : `/admin/${path}/${_id}`, title: draft.title || "Untitled", live: Boolean(live), left: check(draft).length,
  }));
}
