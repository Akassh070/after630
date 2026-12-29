import Breadcrumb from "@/components/ui/Breadcrumb";
import type { Trip } from "@/lib/trips/types";
import styles from "./trip.module.css";

function durationLabel(trip: Trip): string {
  const { days, nights } = trip.duration ?? {};
  if (!days) return "Duration to be announced";
  return nights ? `${days} Days / ${nights} Nights` : `${days} days`;
}

export default function TripHeader({ trip }: { trip: Trip }) {
  return (
    <>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Trips", href: "/trips" }, { label: trip.title }]} />
      <div className={styles.titleArea}>
        <div>
          <h1>
            {trip.title}
            {trip.subtitle && (
              <>
                <span className={styles.srOnlyColon}>: </span>
                <span className={styles.titleSub}>{trip.subtitle}</span>
              </>
            )}
          </h1>
          <div className={styles.location}>
            {trip.place}
          </div>
        </div>
        <div className={styles.titleBadges}>
          {trip.announcement && <span className={`${styles.tag} ${styles.tagHighlight}`}>{trip.announcement.title}</span>}
          <span className={styles.tag}>{durationLabel(trip)}</span>
        </div>
      </div>
    </>
  );
}
