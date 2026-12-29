import type { Metadata } from "next";
import { img } from "@/lib/images";
import Image from "next/image";
import Link from "next/link";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Button from "@/components/ui/Button";
import styles from "@/components/secondary/secondary.module.css";

export const metadata: Metadata = {
  title: "Our Story | A Community in Ahmedabad",
  description:
    "After630 is a community in Ahmedabad that began with storytelling evenings. Short group trips come next.",
  alternates: { canonical: "/about" },
};

const BELIEFS = [
  {
    num: "01",
    title: "Coming alone should feel easy.",
    text: "You shouldn't need to know anyone to walk in. An evening or a trip should make room for you.",
  },
  {
    num: "02",
    title: "The people matter.",
    text: "Real conversations and unexpected friendships are the reason we meet.",
  },
  {
    num: "03",
    title: "Clarity builds trust.",
    text: "Dates, prices and plans should be easy to understand before anyone pays. If something isn’t fixed, we say so.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className={styles.aboutHero}>
        <div className="container">
          <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Our Story" }]} />
          <div className={styles.aboutHeroGrid}>
            <div className={styles.aboutHeroCopy}>
              <p className="eyebrow">This is After630</p>
              <h1 className="sectionTitle" style={{ fontSize: "clamp(42px, 6.4vw, 72px)" }}>
                It started with a conversation.
              </h1>
              <p>
                After630 began with a simple belief: a great experience can bring strangers into the same story.
                Today we meet around tables in Ahmedabad, over stories, games and chai.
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
              We&apos;re not here just to fill your calendar. We want to create the kind of moments you carry
              home — <span style={{ color: "var(--color-blue)" }}>stories, unexpected connections and a reason
              to look forward to what&apos;s next.</span>
            </p>
          </div>
        </div>
      </section>

      <section className={styles.chapters}>
        <div className="container">
          <div className={styles.chapterHead}>
            <p className="eyebrow">Our journey</p>
            <h2 className="sectionTitle">First the city. Then the road.</h2>
            <p className="sectionText" style={{ marginInline: "auto" }}>
              We’re building the community first. The trips will grow out of it.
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
                <h3>It began with people.</h3>
                <p>
                  Our first experiences centered on storytelling, conversation and bringing people together. The
                  original spark behind After630 was social connection.
                </p>
                <span className="btnGhost">Community &amp; Events ↗</span>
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
                  Short trips nearby come first, with people who have already met. Longer journeys come
                  after that. No trip is open yet.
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
              <p className="eyebrow">What we believe</p>
              <h2 className="sectionTitle">The best part is the together part.</h2>
              <p className="sectionText">
                A brand built for people who&apos;d rather collect memories than just tick places off a list.
              </p>
            </div>
            <div className={styles.beliefsList}>
              {BELIEFS.map((belief) => (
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
            <p className="eyebrow">Your next chapter</p>
            <h2 className="sectionTitle">Come and meet us.</h2>
          </div>
          <Button href="/contact" variant="primary" inverted>
            Start a conversation ↗
          </Button>
        </div>
      </section>
    </>
  );
}
