import Image from "next/image";
import Button from "@/components/ui/Button";
import { EventCard, UpcomingEvents } from "@/components/events/UpcomingEvents";
import styles from "@/components/events/events.module.css";
import { img, shareImage } from "@/lib/images";
import { siteConfig } from "@/lib/config";
import { publicEvents, eventStatus, lastGathering } from "@/lib/events/repository";

const gathering = img("pages-archive-01-gathering");
const latest = lastGathering(publicEvents)?.cover ?? gathering;
const cover = shareImage(latest);
export const metadata = {
  title: "Community & Events",
  description: "Meet people in your city through storytelling evenings, games and conversations with After630.",
  alternates: { canonical: "/events" },
  openGraph: { url: "/events", images: [cover] },
  twitter: { card: "summary_large_image", images: [cover.url] },
};

const formats = [
  ["Storytelling & games", "Make something up together, then share something real."],
  ["Social meetups", "Meet someone outside your usual circle over a thoughtful question."],
  ["Community collaborations", "Bring different interests to the same table."],
  ["Travel conversations", "Swap experiences and ideas for the road ahead."],
];

export default function EventsPage() {
  const past = publicEvents.filter(event => eventStatus(event) === "Completed");
  return <>
    <section className={`${styles.band} ${styles.soft}`}>
      <div className={`container ${styles.split}`}>
        <div>
          <p className="eyebrow">Community</p>
          <h1 className={`sectionTitle ${styles.pageTitle}`}>Good people.<br />Great conversations.</h1>
          <p className="sectionText">Find your people over a story, a game or a cup of chai in Ahmedabad.</p>
          <Button href="#upcoming-events">See what’s next ↓</Button>
        </div>
        <Image src={latest.src} alt={latest.alt} className={styles.photo} width={800} height={600} priority />
      </div>
    </section>
    <UpcomingEvents />
    <section className={`${styles.band} ${styles.soft}`}>
      <div className={`container ${styles.split}`}>
        <div>
          <h2 className="sectionTitle">What brings us together</h2>
          <p className="sectionText">The kinds of evenings we host and want to host, from a quiet conversation to a room full of stories.</p>
        </div>
        <ol className={styles.steps}>{formats.map(([title, copy]) =>
          <li key={title}><h3 className={styles.stepTitle}>{title}</h3><p className="sectionText">{copy}</p></li>
        )}</ol>
      </div>
    </section>
    <section className={styles.band} id="past-experiences">
      <div className="container">
        <p className="eyebrow">Past gatherings</p>
        <h2 className="sectionTitle">A few evenings we still talk about.</h2>
        {past.map(event => <EventCard event={event} key={event.id} />)}
        <div className={styles.split}>
          <div>
            <Image src={gathering.src} alt={gathering.alt} className={styles.photo} width={720} height={540} />
            <small className={styles.caption}>Illustration of a community gathering</small>
          </div>
          <div>
            <h3 className={styles.cardTitle}>The first time we all came together.</h3>
            <p className="sectionText">Our first gathering brought strangers into the same space to share stories and conversations.</p>
            <h3 className={styles.cardTitle}>Another gathering. More stories.</h3>
            <p className="sectionText">Our second experience continued the same spirit, creating a reason to show up, connect and be part of a shared moment.</p>
          </div>
        </div>
      </div>
    </section>
    {siteConfig.instagramUrl && <section className={`${styles.night} ${styles.center}`}>
      <div className="container">
        <h2 className="sectionTitle">Until we meet.</h2>
        <p className="sectionText">Find our next gathering on Instagram.</p>
        <Button href={siteConfig.instagramUrl} external inverted>Follow After630 ↗</Button>
      </div>
    </section>}
  </>;
}
