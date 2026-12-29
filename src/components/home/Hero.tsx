import Image from "next/image";
import Button from "@/components/ui/Button";
import NextEveningButton from "@/components/events/NextEveningButton";
import { formatEventDate, formatEventPrice, formatEventTime } from "@/components/events/EventFactsBox";
import { lastGathering, publicEvents, upcomingEvents } from "@/lib/events/repository";
import styles from "./home.module.css";

/** Community first: one main action (the next event, or hearing about it once it is fixed) and a quiet link to the last one. */
export default function Hero() {
  const next = upcomingEvents(publicEvents)[0];
  const last = lastGathering(publicEvents);

  return (
    <section id="hero" className={styles.hero}>
      {last && (
        <div className={styles.heroPhoto}>
          <Image src={last.cover.src} alt={last.cover.alt} fill priority sizes="(max-width: 860px) 170vw, 100vw" />
        </div>
      )}
      <div className={`container ${styles.heroContent}`}>
        <h1 className={styles.heroTitle}>
          Come as strangers.
          <br />
          Leave with stories.
        </h1>
        <p className={styles.heroLede}>
          After630 is a community in Ahmedabad. We meet in the evening for stories, games and chai.
        </p>
        {next && (
          <p className={styles.heroFacts}>
            <strong>Next: {formatEventDate(next)}, {formatEventTime(next.startsAt!)}</strong>
            <span>{next.venue} · {formatEventPrice(next)}</span>
          </p>
        )}
        <div className={styles.heroActions}>
          {next
            ? <Button href={`/events/${next.slug}`} inverted className={styles.heroCta}>See the event</Button>
            : <NextEveningButton className={styles.heroCta} />}
          {last ? (
            <a href="#last-gathering" className={styles.heroLink}>See our last evening</a>
          ) : (
            <Button href="/events" variant="ghost" inverted>Our community</Button>
          )}
        </div>
      </div>
    </section>
  );
}
