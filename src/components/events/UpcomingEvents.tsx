import Image from "next/image";
import Button from "@/components/ui/Button";
import type { CommunityEvent } from "@/content/events";
import { getPublicEvents } from "@/lib/events/repository";
import { eventStatus, eventWord, isOver, upcomingEvents } from "@/lib/events/status";
import { EventFactsBox } from "./EventFactsBox";
import NextEveningButton from "./NextEveningButton";
import styles from "./events.module.css";

/** "27 December 2026", in IST, for a date-only or timestamped `startsAt`. */
export function formatEventDay(startsAt: string) {
  return new Date(startsAt).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
}

export function EventFacts({ event }: { event: CommunityEvent }) {
  const { startsAt } = event;
  const status = eventStatus(event);
  const hasStartTime = startsAt?.includes("T");
  const startLabel = startsAt && new Date(startsAt).toLocaleString("en-IN", {
    dateStyle: hasStartTime ? "long" : "full",
    timeStyle: hasStartTime ? "short" : undefined,
    timeZone: "Asia/Kolkata",
  });
  const badges = [
    status !== "Coming soon" || !startsAt ? status : null,
    event.soldOut && status !== "Sold out" ? "Sold out" : null,
  ].filter((badge): badge is string => Boolean(badge));

  return <>
    <p className="sectionText">{event.city} · {event.category}</p>
    {startsAt && <p className="sectionText"><time dateTime={startsAt}>{startLabel}{hasStartTime && " IST"}</time></p>}
    {event.venue && <p className="sectionText">{event.venue}</p>}
    {event.priceINR !== undefined && <p className="sectionText">{event.priceINR === 0 ? "Free entry" : "₹" + event.priceINR.toLocaleString("en-IN")}</p>}
    {badges.length > 0 && <p className={styles.statusRow}>
      {badges.map(badge => <strong key={badge} className={styles.status}>{badge}</strong>)}
    </p>}
  </>;
}

export function EventCard({ event }: { event: CommunityEvent }) {
  const isUpcoming = !isOver(event);
  const hasRecap = Boolean(event.recap) && eventStatus(event) === "Completed";
  return <article className={styles.split}>
    <Image
      src={event.cover.src}
      style={{ objectPosition: event.cover.position }}
      width={720}
      height={480}
      sizes="(max-width: 850px) 100vw, 50vw"
      className={`${styles.photo} ${styles.cover}`}
      alt={event.cover.alt}
    />
    <div>
      <p className="eyebrow">{event.partners.map(([name]) => name).join(" × ")}</p>
      <h3 className={styles.cardTitle}>{event.title}</h3>
      <p className="sectionText">{hasRecap ? event.recap!.text : event.details?.summary ?? event.description}</p>
      {isUpcoming ? <EventFactsBox event={event} /> : <EventFacts event={event} />}
      <Button href={`/events/${event.slug}${hasRecap ? "#recap" : ""}`}>
        {!hasRecap ? "See details" : event.recap!.video ? "See the photos & video ↗" : "See the photos ↗"}
      </Button>
    </div>
  </article>;
}

/** Shown when no date is fixed: says so, and points people to WhatsApp to hear first. */
function NextGatheringSoon() {
  return <div className={styles.comingSoon}>
    <h3 className={styles.cardTitle}>The next date isn’t fixed yet</h3>
    <p className="sectionText">We plan to meet every month in Ahmedabad. Message us and we’ll tell you first.</p>
    <NextEveningButton />
  </div>;
}

export async function UpcomingEvents({ home = false }) {
  const events = upcomingEvents(await getPublicEvents());
  const featured = events.find(event => event.featured) ?? events[0];
  return <section className={styles.band} id="upcoming-events">
    <div className="container">
      <h2 className="sectionTitle">{home ? `The next ${featured ? eventWord(featured) : "evening"}` : "Upcoming community events"}</h2>
      {featured ? (home ? [featured] : events).map(event => <EventCard key={event.id} event={event} />)
        : <NextGatheringSoon />}
      <div className={styles.actions}>
        {home && <Button href="/events" variant="ghost">All community events ↗</Button>}
        {!home && !featured && <Button href="#past-experiences" variant="ghost">Explore past gatherings ↓</Button>}
      </div>
    </div>
  </section>;
}
