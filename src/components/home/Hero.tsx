import Image from "next/image";
import { img } from "@/lib/images";
import Button from "@/components/ui/Button";
import CategoryCard from "./CategoryCard";
import styles from "./home.module.css";

const categories = [
  {
    label: "01 / NATURE & ADVENTURE",
    title: "Mountain Escapes",
    tagline: "Go higher. Feel more.",
    href: "/trips?category=mountain",
    intervalMs: 4000,
    startDelayMs: 0,
    photos: [
      img("pages-trips-hero-01"),
      img("homepage-people-b-03"),
      img("homepage-way-01"),
      img("homepage-people-a-05"),
      img("pages-trips-hero-02"),
    ],
  },
  {
    label: "02 / THE OPEN ROAD",
    title: "Road Trips",
    tagline: "The journey is the story.",
    href: "/trips?category=road",
    intervalMs: 4500,
    startDelayMs: 700,
    photos: [
      img("pages-about-chapter-02"),
      img("homepage-people-b-04"),
      img("pages-trips-hero-03"),
      img("homepage-way-03"),
      img("homepage-people-b-01"),
    ],
  },
  {
    label: "03 / LITTLE GETAWAYS",
    title: "Weekend Getaways",
    tagline: "Leave the usual behind.",
    href: "/trips?category=weekend",
    intervalMs: 5000,
    startDelayMs: 1400,
    photos: [
      img("homepage-people-b-02"),
      img("pages-experiences-riverside"),
      img("homepage-way-04"),
      img("homepage-way-05"),
      img("homepage-people-a-02"),
    ],
  },
];

export default function Hero() {
  return (
    <section id="hero" className={styles.hero}>
      <Image
        src={img("homepage-hero").src}
        alt={img("homepage-hero").alt}
        fill
        priority
        sizes="100vw"
        className={styles.heroBg}
      />
      <div className={`container ${styles.heroContent}`}>
        <div className={styles.heroCopy}>
          <p className={`eyebrow ${styles.heroEyebrow}`}>After630 · Travel &amp; community</p>
          <h1 className={styles.heroTitle}>Come as strangers.<br />Leave with stories.</h1>
          <p className={styles.heroLede}>Meet people over an evening in your city or a few days in the mountains. Where would you like to start?</p>
          <div className={styles.heroActions}>
            <Button href="/trips" inverted>Explore trips ↗</Button>
            <Button href="/events" variant="ghost" inverted>Community &amp; Events ↗</Button>
          </div>
        </div>
        <div className={styles.categoriesWrap}>
          <p className={styles.categoriesHead}>Choose your kind of adventure</p>
          <div className={styles.categories}>
            {categories.map((category, index) => (
              <CategoryCard
                key={category.href}
                label={category.label}
                title={category.title}
                tagline={category.tagline}
                href={category.href}
                photos={category.photos}
                intervalMs={category.intervalMs}
                startDelayMs={category.startDelayMs}
                priority={index === 0}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
