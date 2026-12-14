import Image from "next/image";
import Button from "@/components/ui/Button";
import type { CommunityEvent } from "@/content/events";
import { eventStatus, publicEvents, upcomingEvents } from "@/lib/events/repository";
import styles from "./events.module.css";

export function EventFacts({ event }: { event: CommunityEvent }) {
  const { startsAt } = event;
  const status = eventStatus(event);
  const hasStartTime = startsAt?.includes("T");
  const startLabel = startsAt && new Date(startsAt).toLocaleString("en-IN", {
    dateStyle: hasStartTime ? "long" : "full",
    timeStyle: hasStartTime ? "short" : undefined,
    timeZone: "Asia/Kolkata",
  });

  return <>
    <p>{event.city} · {event.category}</p>
    {startsAt && <p><time dateTime={startsAt}>{startLabel}{hasStartTime && " IST"}</time></p>}
    {event.venue && <p>{event.venue}</p>}
    {event.priceINR !== undefined && <p>{event.priceINR === 0 ? "Free entry" : "₹" + event.priceINR.toLocaleString("en-IN")}</p>}
    {(status !== "Coming soon" || !startsAt) && <strong className={styles.status}>{status}</strong>}
  </>;
}

export function EventCard({ event }: { event: CommunityEvent }) {
  return <article className={styles.split}>
    <Image {...event.cover} width={720} height={510} className={styles.photo} alt={event.cover.alt} />
    <div>
      <p className="eyebrow">{event.partners.map(([name]) => name).join(" × ")}</p>
      <h3>{event.title}</h3>
      <p>{event.description}</p>
      <EventFacts event={event} />
      <Button href={`/events/${event.slug}`}>View gathering ↗</Button>
    </div>
  </article>;
}

export function UpcomingEvents({ home = false }) {
  const events = upcomingEvents(publicEvents);
  const featured = events.find(event => event.featured) ?? events[0];
  return <section className={styles.band} id="upcoming-events">
    <div className="container">
      <h2>Upcoming community events</h2>
      {featured ? (home ? [featured] : events).map(event => <EventCard key={event.id} event={event} />)
        : <p>Our next gathering is taking shape. Explore the stories behind our community.</p>}
      {home && <Button href="/events" variant="ghost">All community events ↗</Button>}
      {!home && !featured && <Button href="#past-experiences">Explore past gatherings ↓</Button>}
    </div>
  </section>;
}
