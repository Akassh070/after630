import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import EventView from "@/components/events/EventView";
import { shareImage } from "@/lib/images";
import { getEvent, getEventsWithPages, getNewSlug } from "@/lib/events/repository";

type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() {
  return (await getEventsWithPages()).map(({ slug }) => ({ slug }));
}

/** The event at this link. An old link goes on to the new one. */
async function findEvent({ params }: Props) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (event) return event;
  const newSlug = await getNewSlug(slug);
  if (newSlug) permanentRedirect(`/events/${newSlug}`);
  notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const event = await findEvent(props);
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

export default async function EventPage(props: Props) {
  return <EventView event={await findEvent(props)} />;
}
