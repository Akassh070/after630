import ImageSlideshow from "@/components/ui/ImageSlideshow";
import Button from "@/components/ui/Button";
import NextTripButton from "@/components/trips/NextTripButton";
import { getSite } from "@/lib/site/repository";
import { img } from "@/lib/images";
import styles from "./trips.module.css";

const heroSlides = [
  img("pages-trips-hero-01"),
  img("pages-trips-hero-02"),
  img("pages-trips-hero-03"),
];

export default async function TripsHero({ tripCount }: { tripCount: number }) {
  const singleTrip = tripCount === 1;
  return (
    <section className={styles.hero}>
      <ImageSlideshow
        slides={heroSlides}
        sizes="100vw"
        intervalMs={5000}
        priority
        className={styles.heroSlideshow}
      />
      <div className={`container ${styles.heroInner}`}>
        {tripCount === 0 ? (
          <>
            <h1>Travel with people you’ve already met</h1>
            <p>No trip is open right now. {(await getSite()).plan.text}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
              <NextTripButton />
              <Button href="/events" variant="ghost" inverted>See our evenings</Button>
            </div>
          </>
        ) : (
          <>
            <h1>{singleTrip ? "Upcoming group trips" : "Find your next group trip"}</h1>
            <p>
              See the dates, the price and the plan for each day. You can come alone, as a couple or with friends.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
