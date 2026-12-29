import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Button from "@/components/ui/Button";
import styles from "@/components/secondary/secondary.module.css";
import { getSite } from "@/lib/site/repository";
import { getOpenTrips } from "@/lib/trips/repository";

export const metadata: Metadata = {
  title: "Our Story: Meeting Strangers in Ahmedabad",
  description:
    "After630 is a community in Ahmedabad where strangers meet over stories. See who our evenings are for, what we’ve done so far and what comes next.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const { about } = await getSite();
  const hasTrips = (await getOpenTrips()).length > 0;
  return (
    <>
      <section className={styles.aboutHero}>
        <div className="container">
          <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Our Story" }]} />
          <div className={styles.aboutHeroGrid}>
            <div className={styles.aboutHeroCopy}>
              <h1 className="sectionTitle" style={{ fontSize: "clamp(42px, 6.4vw, 72px)" }}>
                {about.title}
              </h1>
              <p>{about.intro}</p>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                <Button href="/events" variant="primary">
                  See our evenings ↗
                </Button>
              </div>
            </div>
            <div className={styles.aboutHeroVisual}>
              <div className={`${styles.imageFrame} ${styles.mainShot}`}>
                <Image
                  src={about.photos[0].src}
                  alt={about.photos[0].alt}
                  fill
                  sizes="(max-width: 760px) 70vw, 35vw"
                  style={{ objectFit: "cover", objectPosition: about.photos[0].position }}
                />
              </div>
              <div className={`${styles.imageFrame} ${styles.secondShot}`}>
                <Image
                  src={about.photos[1].src}
                  alt={about.photos[1].alt}
                  fill
                  sizes="(max-width: 760px) 50vw, 24vw"
                  style={{ objectFit: "cover", objectPosition: about.photos[1].position }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.openingLine}>
        <div className="container">
          <div className={styles.openingLineInner}>
            <p>
              {about.opening[0]}{" "}
              <span style={{ color: "var(--color-blue)" }}>{about.opening[1]}</span>
            </p>
          </div>
        </div>
      </section>

      <section className={styles.chapters}>
        <div className="container">
          <div className={styles.chapterHead}>
            <h2 className="sectionTitle">{about.chaptersTitle}</h2>
            <p className="sectionText" style={{ marginInline: "auto" }}>
              {about.chaptersText}
            </p>
          </div>

          <div className={styles.chapterGrid}>
            <Link href="/events" className={styles.chapterCard}>
              <div className={`${styles.chapterPhoto} ${styles.imageFrame}`}>
                <Image
                  src={about.now.photo.src}
                  alt={about.now.photo.alt}
                  fill
                  sizes="(max-width: 760px) 100vw, 45vw"
                  style={{ objectFit: "cover", objectPosition: about.now.photo.position }}
                />
              </div>
              <div className={styles.chapterInfo}>
                <span className={styles.chapterKicker}>{about.now.label}</span>
                <h3>{about.now.title}</h3>
                <p>{about.now.text}</p>
                <span className="btnGhost">See our evenings ↗</span>
              </div>
            </Link>

            <Link href="/trips" className={styles.chapterCard}>
              <div className={`${styles.chapterPhoto} ${styles.imageFrame}`}>
                <Image
                  src={about.next.photo.src}
                  alt={about.next.photo.alt}
                  fill
                  sizes="(max-width: 760px) 100vw, 45vw"
                  style={{ objectFit: "cover", objectPosition: about.next.photo.position }}
                />
              </div>
              <div className={styles.chapterInfo}>
                <span className={styles.chapterKicker}>{about.next.label}</span>
                <h3>{about.next.title}</h3>
                <p>
                  {about.next.text}{" "}
                  {hasTrips ? "Dates and prices are on the Trips page." : "No trip is open yet."}
                </p>
                <span className="btnGhost">About our trips ↗</span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <section className={styles.beliefs}>
        <div className="container">
          <div className={styles.beliefGrid}>
            <div>
              <h2 className="sectionTitle">{about.expectTitle}</h2>
              <p className="sectionText">{about.expectText}</p>
            </div>
            <div>
              {about.promises.map(([title, text], index) => (
                <div key={title} className={styles.belief}>
                  <b>{String(index + 1).padStart(2, "0")} /</b>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.aboutCta} ${styles.bandDark}`}>
        <div className={`container ${styles.aboutCtaInner}`}>
          <div>
            <h2 className="sectionTitle">{about.closing}</h2>
          </div>
          <Button href="/events" variant="primary" inverted>
            See our evenings ↗
          </Button>
        </div>
      </section>
    </>
  );
}
