import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import TripCard from "@/components/trips/TripCard";
import tripStyles from "@/components/trips/trips.module.css";
import { formatDepartureDate, formatPriceINR, getAvailableDepartures, getStartingPriceINR } from "@/lib/trips/availability";
import type { Trip } from "@/lib/trips/types";
import styles from "./home.module.css";

/** The next trip with its dates as one-tap choices. A date opens the trip page with that date already selected. */
export default function NextTrip({ trips }: { trips: Trip[] }) {
  const [trip, ...more] = trips;

  if (!trip) return null;

  const departures = getAvailableDepartures(trip);
  const photo = trip.images[0];

  return (
    <section id="upcoming" className={styles.nextTrip}>
      <div className={`container ${styles.nextTripGrid}`}>
        <h2 className={`sectionTitle ${styles.nextTripHeading}`}>The next trip</h2>
        {photo && (
          <div className={styles.nextTripPhoto}>
            <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 860px) 100vw, 45vw" />
          </div>
        )}
        <div>
          <h3 className={styles.nextTripName}>{trip.title}</h3>
          <p className={styles.nextTripPlace}>{trip.place}</p>
          <p className={styles.nextTripText}>{trip.blurb}</p>
          {departures.length > 0 && (
            <ul className={styles.dateList}>
              {departures.map((departure) => (
                <li key={departure.id}>
                  <Link href={`/trips/${trip.slug}?departure=${departure.id}`} className={styles.dateLink}>
                    <span>
                      <strong>{formatDepartureDate(departure.localDate, departure.endDate)}</strong>
                      {departure.note && <span className={styles.dateNote}>{departure.note}</span>}
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className={styles.nextTripPrice}>
            From <strong>{formatPriceINR(getStartingPriceINR(trip))}</strong> per person
          </p>
          <Button href={`/trips/${trip.slug}`} className={styles.nextTripCta}>See the full plan</Button>
        </div>
      </div>
      {more.length > 0 && (
        <div className="container">
          <h2 className={styles.moreTitle}>More trips</h2>
          <div className={tripStyles.tripGrid}>
            {more.map((item) => <TripCard key={item.id} trip={item} />)}
          </div>
        </div>
      )}
    </section>
  );
}
