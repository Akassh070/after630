import Image from "next/image";
import Button from "@/components/ui/Button";
import NextTripButton from "@/components/trips/NextTripButton";
import { getSite } from "@/lib/site/repository";
import { img } from "@/lib/images";
import styles from "./home.module.css";

/** In NextTrip's place while no trip is open: what's planned, and a way to hear about it first. */
export default async function TravelPlan() {
  const { plan } = await getSite();
  const photo = img("pages-about-chapter-02");
  return (
    <section id="travel" className={styles.nextTrip}>
      <div className={`container ${styles.nextTripGrid}`}>
        <div className={styles.nextTripPhoto}>
          <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 860px) 100vw, 45vw" />
        </div>
        <div>
          <h2 className="sectionTitle">{plan.title}</h2>
          <p className={styles.nextTripText}>{plan.text}</p>
          <div className={styles.nextTripActions}>
            <NextTripButton />
            <Button href="/trips" variant="ghost">About our trips</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
