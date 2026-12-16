import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import Accordion from "@/components/ui/Accordion";
import Button from "@/components/ui/Button";
import Breadcrumb from "@/components/ui/Breadcrumb";
import JsonLd from "@/components/seo/JsonLd";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import StoryGame from "@/components/events/StoryGame";
import { EventFacts } from "@/components/events/UpcomingEvents";
import styles from "@/components/events/events.module.css";
import { breadcrumbSchema, eventSchema, faqSchema } from "@/lib/structured-data";
import { siteConfig } from "@/lib/config";
import { img, shareImage } from "@/lib/images";
import { eventStatus, getEvent, publicEvents } from "@/lib/events/repository";
import { buildEventEnquiryMessage, buildWaLink } from "@/lib/whatsapp";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return publicEvents.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = getEvent((await params).slug);
  if (!event) notFound();
  const url = `/events/${event.slug}`;
  const cover = shareImage(event.cover);
  return {
    title: `${event.title} in ${event.city}`,
    description: event.description,
    alternates: { canonical: url },
    openGraph: { url, images: [cover] },
    twitter: { card: "summary_large_image", images: [cover.url] },
  };
}

export default async function EventPage({ params }: Props) {
  const event = getEvent((await params).slug);
  if (!event) notFound();
  const status = eventStatus(event);
  const isUpcoming = status === "Coming soon";
  const whatsappHref = buildWaLink(siteConfig.whatsappNumber, buildEventEnquiryMessage(event.title));
  const enquiryButton = isUpcoming && (whatsappHref ? (
    <Button href={whatsappHref} external aria-label="Enquire on WhatsApp (opens in a new tab)">
      <WhatsAppIcon className={styles.whatsappIcon} />
      Enquire on WhatsApp
    </Button>
  ) : (
    <Button href="/contact">Contact After630</Button>
  ));
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Community & Events", path: "/events" },
    { name: event.title, path: `/events/${event.slug}` },
  ];
  const gathering = img("pages-archive-01-gathering");
  return <>
    <JsonLd
      data={[
        breadcrumbSchema(crumbs),
        ...[eventSchema(event)].filter((schema) => schema !== null),
        ...(event.faq.length > 0 ? [faqSchema(event.faq.map(([question, answer]) => ({ question, answer })))] : []),
      ]}
    />
    <section className={`${styles.band} ${styles.soft}`}>
      <div className="container">
        <Breadcrumb items={crumbs.map(({ name, path }) => ({ label: name, href: path }))} />
        <div className={styles.split}>
          <div>
            <p className="eyebrow">{event.partners.map(([name]) => name).join(" × ")}</p>
            <h1 className={`sectionTitle ${styles.pageTitle}`}>{event.title}</h1>
            <p className="sectionText">{event.description}</p>
            <EventFacts event={event} />
            <div className={styles.actions}>
              {enquiryButton}
              {isUpcoming && event.activities.length > 0
                ? <Button href="#flow" variant="ghost">Explore the evening ↓</Button>
                : <Button href="/events" variant={isUpcoming ? "ghost" : "primary"}>Explore other events ↗</Button>}
            </div>
          </div>
          <Image src={event.cover.src} alt={event.cover.alt} className={styles.photo} width={800} height={600} priority />
        </div>
      </div>
    </section>
    <section className={styles.band}>
      <div className={`container ${styles.split}`}>
        <h2 className="sectionTitle">{event.game ? "Who will you be for the evening?" : "About the gathering"}</h2>
        <p className="sectionText">{event.intro}</p>
      </div>
    </section>
    {event.game && <StoryGame {...event.game} />}
    {!!event.activities.length && <section id="flow" className={styles.band}>
      <div className={`container ${styles.split}`}>
        <div>
          <h2 className="sectionTitle">How the evening unfolds</h2>
          <Image src={gathering.src} alt={gathering.alt} className={styles.photo} width={720} height={540} />
        </div>
        <ol className={styles.steps}>{event.activities.map(([title, copy]) =>
          <li key={title}><h3 className={styles.stepTitle}>{title}</h3><p className="sectionText">{copy}</p></li>
        )}</ol>
      </div>
    </section>}
    {!!event.partners.length && <section className={`${styles.band} ${styles.soft}`}>
      <div className="container">
        <h2 className="sectionTitle">Meet the communities</h2>
        <div className={styles.split}>{event.partners.map(([name, copy]) =>
          <div key={name}><h3 className={styles.cardTitle}>{name}</h3><p className="sectionText">{copy}</p></div>
        )}</div>
      </div>
    </section>}
    {!!event.faq.length && <section className={styles.band}>
      <div className="container">
        <h2 className="sectionTitle">Before you join</h2>
        <Accordion items={event.faq.map(([title, content]) => ({ id: title, title, content }))} />
      </div>
    </section>}
    <section className={`${styles.night} ${styles.center}`}>
      <div className="container">
        <h2 className="sectionTitle">{isUpcoming && event.startsAt ? "Registration updates" : status}</h2>
        {isUpcoming && <p className="sectionText">Ask the After630 team about availability and how to join.</p>}
        <div className={styles.actions}>
          {enquiryButton}
          <Button href="/events" variant={isUpcoming ? "ghost" : "primary"} inverted>Community &amp; Events ↗</Button>
        </div>
      </div>
    </section>
  </>;
}
