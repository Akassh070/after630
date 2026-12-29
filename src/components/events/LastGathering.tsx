import Image from "next/image";
import Button from "@/components/ui/Button";
import { getPublicEvents } from "@/lib/events/repository";
import { eventWord, lastGathering } from "@/lib/events/status";
import EventVideo from "./EventVideo";
import { formatEventDay } from "./UpcomingEvents";
import styles from "./events.module.css";

/** Homepage: the highlight video and a few photos from the latest gathering. */
export default async function LastGathering() {
  const event = lastGathering(await getPublicEvents());
  if (!event?.recap) return null;
  const { recap } = event;

  return (
    <section className={styles.night} id="last-gathering" aria-labelledby="last-gathering-title">
      <div className={`container ${styles.lastGathering}`}>
        <div>
          <h2 className="sectionTitle" id="last-gathering-title">Who will you meet?</h2>
          <p className="sectionText">
            People like these. They came to {event.title}, our {event.soldOut && "sold-out "}community {eventWord(event)} in{" "}
            {event.city.split(",")[0]}
            {event.startsAt && <> on <time dateTime={event.startsAt}>{formatEventDay(event.startsAt)}</time></>}.
          </p>
          {recap.short && <p className="sectionText">{recap.short}</p>}
          <Button href={`/events/${event.slug}#recap`} variant="ghost" inverted>{recap.video ? "See the photos & video" : "See the photos"}</Button>
        </div>
        {recap.video && <EventVideo clip={recap.video} />}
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
