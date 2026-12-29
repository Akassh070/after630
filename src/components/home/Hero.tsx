import Button from "@/components/ui/Button";
import NextEveningButton from "@/components/events/NextEveningButton";
import { formatEventDate, formatEventPrice, formatEventTime } from "@/components/events/EventFactsBox";
import { getPublicEvents } from "@/lib/events/repository";
import { eventWord, lastGathering, upcomingEvents } from "@/lib/events/status";
import { formatDepartureDate, formatPriceINR, getAvailableDepartures, getStartingPriceINR } from "@/lib/trips/availability";
import type { Trip } from "@/lib/trips/types";
import styles from "./home.module.css";

/**
 * Words on the left, story chits on the right (below the words on phones). No photo behind the
 * text on purpose: the real photos come right after, in LastGathering.
 * Shows the next event (or hearing about it once it is fixed), then the next trip. With no trip
 * open, a quiet link to the last evening instead.
 */
export default async function Hero({ trip }: { trip?: Trip }) {
  const events = await getPublicEvents();
  const next = upcomingEvents(events)[0];
  const last = lastGathering(events);
  // Two pairs of the prompts guests really draw from.
  const game = events.find(({ game }) => game && game.situations.length > 2 && game.moods.length > 1)?.game;
  const chits = game ? [game.situations[0], game.moods[0], game.situations[2], game.moods[1]].filter(Boolean) : [];
  const departure = trip && getAvailableDepartures(trip)[0];
  const tripPrice = trip && getStartingPriceINR(trip);

  return (
    <section id="hero" className={styles.hero}>
      <div className={`container ${styles.heroGrid}`}>
        <div>
          <h1 className={styles.heroTitle}>
            Come as strangers.
            <br />
            Leave with stories.
          </h1>
          <p className={styles.heroLede}>
            Meet new people in Ahmedabad, outside work and your usual circle. Come alone, join a small group and write a story together over chai.
          </p>
          {next && (
            <p className={styles.heroFacts}>
              <strong>Next {eventWord(next)}: {formatEventDate(next)}, {formatEventTime(next.startsAt!)}</strong>
              <span>{next.venue} · {formatEventPrice(next)}</span>
            </p>
          )}
          {trip && (
            <p className={styles.heroFacts}>
              <strong>Next trip: {departure ? formatDepartureDate(departure.localDate, departure.endDate) : trip.title}</strong>
              <span>{trip.place}{tripPrice !== undefined && ` · from ${formatPriceINR(tripPrice)}`}</span>
            </p>
          )}
          <div className={`${styles.heroActions} ${next && trip ? styles.heroPair : ""}`}>
            {next
              ? <Button href={`/events/${next.slug}`} className={styles.heroCta}>See the event</Button>
              : <NextEveningButton className={styles.heroCta} />}
            {trip ? (
              <Button href={`/trips/${trip.slug}`} variant="outline" className={styles.heroCta}>See the trip</Button>
            ) : last ? (
              <a href="#last-gathering" className={styles.heroLink}>See our last {eventWord(last)}</a>
            ) : (
              <Button href="/events" variant="ghost">Our community</Button>
            )}
          </div>
        </div>
        {chits.length === 4 && (
          <figure className={styles.chits}>
            <ul>
              {chits.map((text, index) => (
                <li key={text}>
                  <small>{index % 2 === 0 ? "Situation" : "Mood"}</small>
                  {text}
                </li>
              ))}
            </ul>
            <figcaption>Draw two chits. Your group makes up the rest.</figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}
