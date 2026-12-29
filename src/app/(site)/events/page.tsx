import type { Metadata } from "next";
import Image from "next/image";
import Button from "@/components/ui/Button";
import { EventCard, UpcomingEvents } from "@/components/events/UpcomingEvents";
import styles from "@/components/events/events.module.css";
import { img, shareImage } from "@/lib/images";
import { getSite } from "@/lib/site/repository";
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

export default async function EventsPage() {
  const { events: words, instagramUrl } = await getSite();
  const { first } = words;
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
          <p className="sectionText">{words.planNote}</p>
          <p className="sectionText">This is not a dating event. Nobody is matched up.</p>
          {words.next && <>
            <h3 className={styles.stepTitle}>What we want to do next</h3>
            <p className="sectionText">{words.next}</p>
          </>}
        </div>
        <ol className={styles.steps}>{words.steps.map(([title, copy]) =>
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
            <Image src={first.photo.src} alt={first.photo.alt} className={styles.photo} style={{ objectPosition: first.photo.position }} width={720} height={540} />
            {first.caption && <small className={styles.caption}>{first.caption}</small>}
          </div>
          <div>
            <h3 className={styles.cardTitle}>{first.title}</h3>
            <p className="sectionText">{first.text}</p>
          </div>
        </div>
      </div>
    </section>
    {instagramUrl && <section className={`${styles.night} ${styles.center}`}>
      <div className="container">
        <h2 className="sectionTitle">Hear about the next evening</h2>
        <p className="sectionText">We share new dates and photos on Instagram.</p>
        <Button href={instagramUrl} external inverted>Follow After630 ↗</Button>
      </div>
    </section>}
  </>;
}
