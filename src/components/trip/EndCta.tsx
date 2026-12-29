import Image from "next/image";
import { img } from "@/lib/images";
import NextTripButton from "@/components/trips/NextTripButton";
import styles from "./trip.module.css";

const background = img("pages-trips-hero-02");

export default function EndCta() {
  return (
    <section className={styles.endCta}>
      <Image
        src={background.src}
        alt=""
        fill
        sizes="100vw"
      />
      <div className={`container ${styles.endCtaInner}`}>
        <h2>Want to come on the next trip?</h2>
        <p>
          Send us a WhatsApp message and we’ll write back when a trip opens.
        </p>
        <div style={{ marginTop: 20 }}>
          <NextTripButton />
        </div>
      </div>
    </section>
  );
}
