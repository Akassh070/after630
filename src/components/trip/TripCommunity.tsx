import Image from "next/image";
import Button from "@/components/ui/Button";
import { formatEventDay } from "@/components/events/UpcomingEvents";
import { getPublicEvents } from "@/lib/events/repository";
import { eventWord, lastGathering } from "@/lib/events/status";
import styles from "./trip.module.css";

/** Real community photo on the trip page, clearly labelled as an event and not a trip. */
export default async function TripCommunity() {
  const event = lastGathering(await getPublicEvents());
  if (!event) return null;
  return (
    <section id="community" className={styles.section}>
      <h2>Come on your own</h2>
      <p>You don&apos;t need to know anyone in the group. If you’d like to meet us first, come to an evening in Ahmedabad. This photo is from our last one.</p>
      <figure className={styles.communityPhoto}>
        <Image src={event.cover.src} alt={event.cover.alt} width={960} height={640} sizes="(max-width: 840px) 100vw, 55vw" />
        <figcaption>
          {event.title}, {event.city.split(",")[0]}
          {event.startsAt && `, ${formatEventDay(event.startsAt)}`}. Not a trip photo.
        </figcaption>
      </figure>
      <Button href={`/events/${event.slug}`} variant="ghost">See the {eventWord(event)}</Button>
    </section>
  );
}
