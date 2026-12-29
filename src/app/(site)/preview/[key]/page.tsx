import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AboutPage from "@/app/(site)/about/page";
import ContactPage from "@/app/(site)/contact/page";
import EventsPage from "@/app/(site)/events/page";
import FaqPage from "@/app/(site)/faq/page";
import HomePage from "@/app/(site)/page";
import TripsPage from "@/app/(site)/trips/page";
import EventView from "@/components/events/EventView";
import TripView from "@/components/trip/TripView";
import styles from "@/components/admin/admin.module.css";
import { getDb } from "@/lib/db";
import { finishEvent } from "@/lib/events/form";
import { isOver, missingDetails } from "@/lib/events/status";
import { eventStore } from "@/lib/events/store";
import { finishSite } from "@/lib/site/form";
import { showDraft } from "@/lib/site/repository";
import { siteStore } from "@/lib/site/store";
import { finishTrip } from "@/lib/trips/form";
import { tripStore } from "@/lib/trips/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** The pages with text from the Website form. */
const PAGES: [string, string, () => Promise<React.ReactNode>][] = [
  ["home", "Home", HomePage], ["events", "Community", EventsPage], ["trips", "Trips", TripsPage], ["about", "Our Story", AboutPage], ["faq", "FAQs", FaqPage], ["contact", "Contact", ContactPage],
];

/** How an event, a trip or the website's text will look once it's published. Opens for anyone with the link, so it can be shared before then. */
export default async function PreviewPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ page?: string }> }) {
  const db = await getDb();
  const { key } = await params;
  const [eventDoc, tripDoc, siteDoc] = db ? await Promise.all([eventStore.getPreview(db, key), tripStore.getPreview(db, key), siteStore.getPreview(db, key)]) : [];
  if (eventDoc) {
    const event = finishEvent(eventDoc.draft);
    // The page can't be drawn without these.
    return page([
      ...(event.cover.src ? [] : ["cover photo"]),
      ...(event.startsAt || isOver(event) ? [] : ["date"]),
      ...missingDetails(event).filter((name) => ["start time", "end time", "venue", "price"].includes(name)),
    ], () => <EventView event={event} />);
  }
  if (tripDoc) {
    const trip = finishTrip(tripDoc.draft);
    return page([
      ...(trip.place ? [] : ["place"]),
      ...(trip.departures.every(({ localDate }) => localDate) ? [] : ["start day of every date"]),
    ], () => <TripView trip={trip} />);
  }
  if (siteDoc) {
    const { page: name } = await searchParams;
    const [current, , Page] = PAGES.find(([key]) => key === name) ?? PAGES[0];
    showDraft(finishSite(siteDoc.draft));
    return <>
      <nav className={styles.previewNote} aria-label="Preview">
        <strong>Preview.</strong> The header and footer change once it’s published.
        <span className={styles.row}>{PAGES.map(([key, label]) => <Link key={key} href={`?page=${key}`} aria-current={key === current ? "page" : undefined}>{label}</Link>)}</span>
      </nav>
      <Page />
    </>;
  }
  notFound();
}

const page = (missing: string[], draw: () => React.ReactNode) => <>
  <p className={styles.previewNote} role="status">
    <strong>Preview.</strong>{" "}
    {missing.length > 0 ? `Add this first to see the page: ${missing.join(", ")}.` : "This isn’t the public page. “Pay online” starts working once it’s published."}
  </p>
  {missing.length === 0 && draw()}
</>;
