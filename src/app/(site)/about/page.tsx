import type { Metadata } from "next";
import { img } from "@/lib/images";
import Image from "next/image";
import Link from "next/link";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Button from "@/components/ui/Button";
import styles from "@/components/secondary/secondary.module.css";
import { getOpenTrips } from "@/lib/trips/repository";

export const metadata: Metadata = {
  title: "Our Story: Meeting Strangers in Ahmedabad",
  description:
    "After630 is a community in Ahmedabad where strangers meet over stories. See who our evenings are for, what we’ve done so far and what comes next.",
  alternates: { canonical: "/about" },
};

const PROMISES = [
  {
    num: "01",
    title: "You can come alone.",
    text: "You don’t need to know anyone. An icebreaker starts the evening, and you’re put into a small group.",
  },
  {
    num: "02",
    title: "This is not a dating event.",
    text: "Nobody is matched up. People come for the stories, the games and to make friends.",
  },
  {
    num: "03",
    title: "You see the details before you pay.",
    text: "The date, price, plan and refund rule are shared first. If something isn’t fixed yet, we say so.",
  },
];

export default async function AboutPage() {
  const hasTrips = (await getOpenTrips()).length > 0;
  return (
    <>
      <section className={styles.aboutHero}>
        <div className="container">
          <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Our Story" }]} />
          <div className={styles.aboutHeroGrid}>
            <div className={styles.aboutHeroCopy}>
              <h1 className="sectionTitle" style={{ fontSize: "clamp(42px, 6.4vw, 72px)" }}>
                We started with strangers around a table.
              </h1>
              <p>
                After630 is a community in Ahmedabad. For one evening, people who don’t know each other sit in small
                groups, write a story together and perform it.
              </p>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                <Button href="/events" variant="primary">
                  See our evenings ↗
                </Button>
              </div>
            </div>
            <div className={styles.aboutHeroVisual}>
              <div className={`${styles.imageFrame} ${styles.mainShot}`}>
                <Image
                  src={img("ss2-30-story-team").src}
                  alt={img("ss2-30-story-team").alt}
                  fill
                  sizes="(max-width: 760px) 70vw, 35vw"
                  style={{ objectFit: "cover" }}
                />
              </div>
              <div className={`${styles.imageFrame} ${styles.secondShot}`}>
                <Image
                  src={img("ss2-49-applause").src}
                  alt={img("ss2-49-applause").alt}
                  fill
                  sizes="(max-width: 760px) 50vw, 24vw"
                  style={{ objectFit: "cover" }}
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
              If most of the people you know are from your office,{" "}
              <span style={{ color: "var(--color-blue)" }}>come and meet some new ones.</span>
            </p>
          </div>
        </div>
      </section>

      <section className={styles.chapters}>
        <div className="container">
          <div className={styles.chapterHead}>
            <h2 className="sectionTitle">First the city. Then the road.</h2>
            <p className="sectionText" style={{ marginInline: "auto" }}>
              We meet in Ahmedabad first. Then we travel with the people we’ve met.
            </p>
          </div>

          <div className={styles.chapterGrid}>
            <Link href="/events" className={styles.chapterCard}>
              <div className={`${styles.chapterPhoto} ${styles.imageFrame}`}>
                <Image
                  src={img("ss2-22-new-friends").src}
                  alt={img("ss2-22-new-friends").alt}
                  fill
                  sizes="(max-width: 760px) 100vw, 45vw"
                  style={{ objectFit: "cover" }}
                />
              </div>
              <div className={styles.chapterInfo}>
                <span className={styles.chapterKicker}>Now · Evenings in Ahmedabad</span>
                <h3>We meet over stories.</h3>
                <p>
                  Our first evening was Strangers &amp; Stories 1.0. At 2.0, guests wrote stories in small groups and
                  took the mic to perform them. We plan to meet every month.
                </p>
                <span className="btnGhost">See our evenings ↗</span>
              </div>
            </Link>

            <Link href="/trips" className={styles.chapterCard}>
              <div className={`${styles.chapterPhoto} ${styles.imageFrame}`}>
                <Image
                  src={img("pages-about-chapter-02").src}
                  alt={img("pages-about-chapter-02").alt}
                  fill
                  sizes="(max-width: 760px) 100vw, 45vw"
                  style={{ objectFit: "cover" }}
                />
              </div>
              <div className={styles.chapterInfo}>
                <span className={styles.chapterKicker}>Next · Group trips</span>
                <h3>Then we travel together.</h3>
                <p>
                  Short trips nearby come first, so you can go with people you already know. Longer journeys come
                  after that. {hasTrips ? "Dates and prices are on the Trips page." : "No trip is open yet."}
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
              <h2 className="sectionTitle">What to expect when you come.</h2>
              <p className="sectionText">
                We plan our evenings with working professionals in mind. You don’t need to be a writer or a performer.
              </p>
            </div>
            <div>
              {PROMISES.map((belief) => (
                <div key={belief.num} className={styles.belief}>
                  <b>{belief.num} /</b>
                  <div>
                    <h3>{belief.title}</h3>
                    <p>{belief.text}</p>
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
            <h2 className="sectionTitle">Come and meet us.</h2>
          </div>
          <Button href="/events" variant="primary" inverted>
            See our evenings ↗
          </Button>
        </div>
      </section>
    </>
  );
}
