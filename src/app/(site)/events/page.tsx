import type { Metadata } from "next";
import Image from "next/image";
import Button from "@/components/ui/Button";
import { EventCard, UpcomingEvents } from "@/components/events/UpcomingEvents";
import styles from "@/components/events/events.module.css";
import { img, shareImage } from "@/lib/images";
import { siteConfig } from "@/lib/config";
import { getPublicEvents } from "@/lib/events/repository";
import { eventStatus, lastGathering } from "@/lib/events/status";

const gathering = img("pages-archive-01-gathering");
const latestPhoto = async () => lastGathering(await getPublicEvents())?.cover ?? gathering;

export async function generateMetadata(): Promise<Metadata> {
  const cover = shareImage(await latestPhoto());
  return {
    title: "Storytelling Events in Ahmedabad",
    description: "Meet new people at After630’s storytelling evenings in Ahmedabad. Come alone, join a small group and tell a story together. See photos and the next date.",
    alternates: { canonical: "/events" },
    openGraph: { url: "/events", images: [cover] },
    twitter: { card: "summary_large_image", images: [cover.url] },
  };
}

/** The plan of Strangers & Stories 2.0, in short. */
const steps = [
  ["Break the ice", "Make up a name, a job and one surprising detail. Then introduce that person to the room."],
  ["Get your group", "Draw a chit. People whose chits match yours are your team."],
  ["Write a story and perform it", "Your team gets a travel situation and a mood. You make up a short story and perform it together."],
  ["Share real stories", "Then the talk turns to real life: a person, a book or a journey that changed something for you."],
];

export default async function EventsPage() {
  const latest = await latestPhoto();
  const past = (await getPublicEvents()).filter(event => eventStatus(event) === "Completed");
  return <>
    <section className={`${styles.band} ${styles.soft}`}>
      <div className={`container ${styles.split}`}>
        <div>
          <h1 className={`sectionTitle ${styles.pageTitle}`}>Storytelling evenings in Ahmedabad</h1>
          <p className="sectionText">Meet new people over stories, games and chai. You can come alone. We’ll put you in a small group.</p>
          <Button href="#upcoming-events">See the next evening ↓</Button>
        </div>
        <Image src={latest.src} alt={latest.alt} className={styles.photo} width={800} height={600} priority />
      </div>
    </section>
    <UpcomingEvents />
    <section className={`${styles.band} ${styles.soft}`}>
      <div className={`container ${styles.split}`}>
        <div>
          <h2 className="sectionTitle">What happens in an evening</h2>
          <p className="sectionText">This was the plan at Strangers &amp; Stories 2.0. Each evening may be a little different.</p>
          <p className="sectionText">This is not a dating event. Nobody is matched up.</p>
          <h3 className={styles.stepTitle}>What we want to do next</h3>
          <p className="sectionText">Social meetups, where you meet someone new over one good question. We haven’t held one yet.</p>
        </div>
        <ol className={styles.steps}>{steps.map(([title, copy]) =>
          <li key={title}><h3 className={styles.stepTitle}>{title}</h3><p className="sectionText">{copy}</p></li>
        )}</ol>
      </div>
    </section>
    <section className={styles.band} id="past-experiences">
      <div className="container">
        <p className="eyebrow">Past gatherings</p>
        <h2 className="sectionTitle">Our evenings so far</h2>
        {past.map(event => <EventCard event={event} key={event.id} />)}
        <div className={styles.split}>
          <div>
            <Image src={gathering.src} alt={gathering.alt} className={styles.photo} width={720} height={540} />
            <small className={styles.caption}>Illustration of a community gathering</small>
          </div>
          <div>
            <h3 className={styles.cardTitle}>Strangers &amp; Stories 1.0</h3>
            <p className="sectionText">Our first evening. Strangers sat together to share stories and talk.</p>
          </div>
        </div>
      </div>
    </section>
    {siteConfig.instagramUrl && <section className={`${styles.night} ${styles.center}`}>
      <div className="container">
        <h2 className="sectionTitle">Hear about the next evening</h2>
        <p className="sectionText">We share new dates and photos on Instagram.</p>
        <Button href={siteConfig.instagramUrl} external inverted>Follow After630 ↗</Button>
      </div>
    </section>}
  </>;
}
