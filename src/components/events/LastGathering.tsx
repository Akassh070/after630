import Image from "next/image";
import Button from "@/components/ui/Button";
import { lastGathering, publicEvents } from "@/lib/events/repository";
import EventVideo from "./EventVideo";
import { formatEventDay } from "./UpcomingEvents";
import styles from "./events.module.css";

/** Homepage: the highlight video and a few photos from the latest gathering. */
export default function LastGathering() {
  const event = lastGathering(publicEvents);
  if (!event?.recap) return null;
  const { recap } = event;

  return (
    <section className={`${styles.band} ${styles.soft}`} id="last-gathering" aria-labelledby="last-gathering-title">
      <div className={`container ${styles.lastGathering}`}>
        <div>
          <p className="eyebrow">Last gathering</p>
          <h2 className="sectionTitle" id="last-gathering-title">{event.title}</h2>
          <p className="sectionText">
            {event.city.split(",")[0]}
            {event.startsAt && <> · <time dateTime={event.startsAt}>{formatEventDay(event.startsAt)}</time></>}
          </p>
          {event.soldOut && <p className={styles.statusRow}><strong className={styles.status}>Sold out</strong></p>}
          <p className="sectionText">{recap.text}</p>
          <Button href={`/events/${event.slug}#recap`}>See the photos &amp; video ↗</Button>
        </div>
        <EventVideo clip={recap.video} />
        <ul className={styles.lastGatheringPhotos}>
          {recap.highlights.map((photo) => (
            <li key={photo.src}>
              <Image
                src={photo.src}
                alt={photo.alt}
                width={1200}
                height={2133}
                sizes="(max-width: 900px) 25vw, 170px"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
