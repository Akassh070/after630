import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import Accordion from "@/components/ui/Accordion";
import Button from "@/components/ui/Button";
import Breadcrumb from "@/components/ui/Breadcrumb";
import JsonLd from "@/components/seo/JsonLd";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import StoryGame from "@/components/events/StoryGame";
import EventGallery from "@/components/events/EventGallery";
import EventVideo from "@/components/events/EventVideo";
import UpcomingEventDetails from "@/components/events/UpcomingEventDetails";
import { EventFacts, formatEventDay } from "@/components/events/UpcomingEvents";
import styles from "@/components/events/events.module.css";
import { breadcrumbSchema, eventSchema, faqSchema } from "@/lib/structured-data";
import { siteConfig } from "@/lib/config";
import { shareImage } from "@/lib/images";
import { eventStatus, eventsWithPages, getEvent } from "@/lib/events/repository";
import { buildEventEnquiryMessage, buildWaLink, getGreetingWaLink } from "@/lib/whatsapp";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return eventsWithPages.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = getEvent((await params).slug);
  if (!event) notFound();
  const url = `/events/${event.slug}`;
  const cover = shareImage(event.cover);
  return {
    title: `${event.title} in ${event.city.split(",")[0]}`,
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
  const recap = status === "Completed" ? event.recap : undefined;
  const whatsappHref = buildWaLink(siteConfig.whatsappNumber, buildEventEnquiryMessage(event.title));
  const enquiryButton = isUpcoming && (whatsappHref ? (
    <Button href={whatsappHref} external variant="whatsapp" aria-label="Enquire on WhatsApp (opens in a new tab)">
      <WhatsAppIcon className={styles.whatsappIcon} />
      Enquire on WhatsApp
    </Button>
  ) : (
    <Button href="/contact">Contact After630</Button>
  ));
  // Once it's over: no booking, just the site's usual WhatsApp chat for the next one.
  const nextWaLink = getGreetingWaLink(siteConfig.whatsappNumber);
  const joinNextButton = status === "Completed" && (nextWaLink ? (
    <Button href={nextWaLink} external variant="whatsapp" aria-label="Join the next one on WhatsApp (opens in a new tab)">
      <WhatsAppIcon className={styles.whatsappIcon} />
      Join the next one
    </Button>
  ) : (
    <Button href="/contact">Join the next one</Button>
  ));
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Community & Events", path: "/events" },
    { name: event.title, path: `/events/${event.slug}` },
  ];
  const flowPhoto = event.recap?.highlights[1] ?? event.cover;
  const jsonLd = <JsonLd
      data={[
        breadcrumbSchema(crumbs),
        ...[eventSchema(event)].filter((schema) => schema !== null),
        ...(event.faq.length > 0 ? [faqSchema(event.faq.map(([question, answer]) => ({ question, answer })))] : []),
      ]}
    />;
  if (event.details && status !== "Completed" && status !== "Cancelled") {
    return <>{jsonLd}<UpcomingEventDetails event={event} details={event.details} /></>;
  }

  return <>
    {jsonLd}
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
              {joinNextButton}
              {isUpcoming && event.activities.length > 0
                ? <Button href="#flow" variant="ghost">Explore the evening ↓</Button>
                : recap
                  ? <Button href="#recap" variant="ghost">Watch the highlights ↓</Button>
                  : <Button href="/events" variant={isUpcoming || joinNextButton ? "ghost" : "primary"}>Explore other events ↗</Button>}
            </div>
          </div>
          <Image
            src={event.cover.src}
            alt={event.cover.alt}
            className={`${styles.photo} ${styles.cover}`}
            width={960}
            height={640}
            sizes="(max-width: 850px) 100vw, 50vw"
            priority
          />
        </div>
      </div>
    </section>
    {recap && <>
      <section id="recap" className={styles.band}>
        <div className={`container ${styles.recap}`}>
          <div>
            <p className="eyebrow">
              {event.startsAt && <><time dateTime={event.startsAt}>{formatEventDay(event.startsAt)}</time> · </>}
              {event.city.split(",")[0]}
            </p>
            <h2 className="sectionTitle">How the evening went</h2>
            <p className="sectionText">{recap.text}</p>
            <p className={styles.videoNote}>Highlight video, with music. Press play to watch.</p>
          </div>
          <EventVideo clip={recap.video} />
        </div>
      </section>
      <section id="photos" className={`${styles.band} ${styles.soft}`} aria-labelledby="photos-title">
        <div className="container">
          <h2 className="sectionTitle" id="photos-title">Photos from the evening</h2>
          <p className="sectionText">Tap a photo to see it larger.</p>
          <EventGallery photos={recap.gallery} title={event.title} />
        </div>
      </section>
    </>}
    <section className={styles.band}>
      <div className={`container ${styles.split}`}>
        <h2 className="sectionTitle">{event.game ? "One made-up identity, one story" : "About the evening"}</h2>
        <p className="sectionText">{event.intro}</p>
      </div>
    </section>
    {event.game && <StoryGame {...event.game} />}
    {!!event.activities.length && <section id="flow" className={styles.band}>
      <div className={`container ${styles.split}`}>
        <div>
          <h2 className="sectionTitle">{isUpcoming ? "What happens in the evening" : "The plan for the evening"}</h2>
          <Image src={flowPhoto.src} alt={flowPhoto.alt} className={styles.photo} width={720} height={540} />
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
        <h2 className="sectionTitle">{isUpcoming ? "Before you come" : "If you’re coming to the next one"}</h2>
        <Accordion items={event.faq.map(([title, content]) => ({ id: title, title, content }))} />
      </div>
    </section>}
    <section className={`${styles.night} ${styles.center}`}>
      <div className="container">
        <h2 className="sectionTitle">
          {isUpcoming && event.startsAt ? "Registration updates" : joinNextButton ? "Join the next one" : status}
        </h2>
        {isUpcoming && <p className="sectionText">Ask the After630 team about availability and how to join.</p>}
        {joinNextButton && <p className="sectionText">
          {event.soldOut ? `${event.title} was sold out. ` : ""}Message us on WhatsApp and we’ll tell you when the next date is fixed.
        </p>}
        <div className={styles.actions}>
          {enquiryButton}
          {joinNextButton}
          <Button href="/events" variant={isUpcoming || joinNextButton ? "ghost" : "primary"} inverted>Community &amp; Events ↗</Button>
        </div>
      </div>
    </section>
  </>;
}
