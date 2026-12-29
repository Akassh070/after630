"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import type { CommunityEvent } from "@/content/events";
import { slugFrom } from "@/lib/content/form";
import { finishEvent, publishIssues, type EventStatus } from "@/lib/events/form";
import { isOver } from "@/lib/events/status";
import { videoSource } from "@/lib/video-source";
import { EditorTop, Issues, MoreActions, publishQuestion, SaveBar } from "./DraftParts";
import { Lines, NumberField, Pairs, PhotoField, PhotoList, PickMedia, Rows, TextField } from "./fields";
import { MediaThumb } from "./MediaGrid";
import { Extra, Step, Steps, type StepInfo } from "./Steps";
import { useDraft, type DraftProps } from "./useDraft";
import styles from "./admin.module.css";

type Props = DraftProps<CommunityEvent> & { liveStatus: EventStatus | null };

const STEPS: StepInfo[] = [
  { id: "basics", name: "Basics", help: "The name, the photo and what it’s about. People see this first." },
  { id: "when", name: "Date & place", help: "When people should come, and where." },
  { id: "booking", name: "Price & seats", help: "What it costs and how many people can come." },
  { id: "plan", name: "The plan", help: "What happens in the evening, hour by hour, and what the price includes." },
  { id: "game", name: "Story game", help: "The chits people draw. The homepage shows a few of them.", optional: true },
  { id: "faq", name: "Questions", help: "Questions people often ask about this event, with your answers.", optional: true },
  { id: "recap", name: "Photos after", help: "How it went, with photos and a video. For when the event is over." },
];
const check = (event: CommunityEvent) => publishIssues(finishEvent(event));

export default function EventEditor(props: Props) {
  const { liveSlug, liveStatus, wasPublished, bookings } = props;
  const draft = useDraft("event", props, "/admin/events", check);
  const { value: event, set } = draft;
  const common = { word: "event", path: "/events", props };

  const details = event.details!;
  const setDetails = (change: Partial<typeof details>) => set({ details: { ...details, ...change } });
  const over = isOver(event);
  const slugLocked = bookings.any > 0;
  const recap = event.recap ?? { text: "", gallery: [], highlights: [] };
  const setRecap = (change: Partial<typeof recap>) => set({ recap: { ...recap, ...change } });
  const game = event.game ?? { situations: [], moods: [] };

  return (
    <div className={styles.editor}>
      <EditorTop {...common} draft={draft} status={liveStatus === "Coming soon" ? "On the website" : liveStatus ?? ""} />
      <Issues issues={draft.issues} />
      <Steps steps={STEPS.filter(({ id }) => id !== "recap" || over || event.recap)} todo={draft.todo} isNew={liveSlug === null}>

      <Step id="basics">
        <TextField label="Title" value={event.title} max={120} onChange={(title) => set({
          title,
          // The link follows the title until the event has been published.
          ...(!wasPublished && !slugLocked && event.slug === slugFrom(event.title) ? { slug: slugFrom(title) } : {}),
        })} />
        <div className={styles.two}>
          <TextField label="City" value={event.city} max={80} onChange={(city) => set({ city })} hint="City, State" />
          <TextField label="Type of event" value={event.category} max={80} onChange={(category) => set({ category })} placeholder="Evening storytelling meetup" />
        </div>
        <TextField label="Short description" rows={2} max={400} goodLength={155} value={event.description} onChange={(description) => set({ description })} hint="One or two sentences. Google and WhatsApp show this under the link." />
        <TextField label="Longer introduction" hint="The first lines on the event’s page." rows={4} value={event.intro} onChange={(intro) => set({ intro })} />
        <PhotoField label="Cover photo" photo={event.cover} onChange={(cover) => set({ cover })} />
        <Extra open={draft.todo.some(({ text }) => /link|community/.test(text))}>
        <TextField label="Web address" value={event.slug} max={80} disabled={slugLocked} onChange={(slug) => set({ slug: slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })}
          hint={slugLocked ? "People have booked, so this can’t change any more." : `after630.club/events/${event.slug || "…"}${wasPublished ? ". If you change it, the old link leads to the new one." : ""}`} />
        <Pairs title="Communities hosting it" name="community" first="Name" second="One line about them" items={event.partners} onChange={(partners) => set({ partners })} />
        <label className={styles.check}><input type="checkbox" checked={event.featured ?? false} onChange={({ target }) => set({ featured: target.checked })} />Show this one on the homepage when there are several</label>
        </Extra>
      </Step>

      <Step id="when">
        <WhenFields event={event} set={set} />
        <TextField label="Place" value={event.venue ?? ""} max={200} onChange={(venue) => set({ venue })} placeholder="Name of the place, area" />
        <TextField label="Google Maps link (optional)" type="url" inputMode="url" value={event.mapUrl ?? ""} max={1000} onChange={(mapUrl) => set({ mapUrl })} hint="Starts with https://. Without it, the map button searches for the place." />
      </Step>

      <Step id="booking">
        <div className={styles.two}>
          <NumberField label="Price per person" prefix="₹" value={event.priceINR} onChange={(priceINR) => set({ priceINR })} hint="0 means free entry." />
          <NumberField label="People in total" value={event.capacity} onChange={(capacity) => set({ capacity })} hint="Shown as “About 40 people”." />
        </div>
        <label className={styles.field}>Booking is
          <select value={event.status} onChange={({ target }) => set({ status: target.value as EventStatus })}>
            <option value="Coming soon">Open</option>
            <option value="Sold out">Sold out</option>
            <option value="Registrations closed">Closed</option>
            <option value="Completed">Over (the event has happened)</option>
            {event.status === "Cancelled" && <option value="Cancelled">Cancelled</option>}
          </select>
        </label>
        {over && event.status !== "Cancelled" && <label className={styles.check}><input type="checkbox" checked={event.soldOut ?? false} onChange={({ target }) => set({ soldOut: target.checked })} />It was sold out</label>}
        <label className={styles.check}>
          <input type="checkbox" checked={Boolean(event.onlineBooking)} onChange={({ target }) => set({ onlineBooking: target.checked ? { seats: 0, minAge: 18, maxAge: 40 } : undefined })} />
          People can pay online
        </label>
        {event.onlineBooking && <>
          <div className={styles.three}>
            <NumberField label="Seats in total" value={event.onlineBooking.seats || undefined} onChange={(seats) => set({ onlineBooking: { ...event.onlineBooking!, seats: seats ?? 0 } })} />
            <NumberField label="Youngest age" value={event.onlineBooking.minAge || undefined} onChange={(minAge) => set({ onlineBooking: { ...event.onlineBooking!, minAge: minAge ?? 0 } })} />
            <NumberField label="Oldest age" value={event.onlineBooking.maxAge || undefined} onChange={(maxAge) => set({ onlineBooking: { ...event.onlineBooking!, maxAge: maxAge ?? 0 } })} />
          </div>
          <p className={styles.hint}>Everyone counts: people who pay online, and people you add under Bookings. When the seats are gone, online payment stops.{bookings.seats > 0 && ` ${bookings.seats} are already taken.`}</p>
        </>}
        <p className={styles.hint}>“Enquire on WhatsApp” is always shown.</p>
      </Step>

      <Step id="plan">
        <TextField label="What it is, in one sentence" rows={2} value={details.summary} onChange={(summary) => setDetails({ summary })} />
        <Rows title="Timeline" name="step" items={details.plan} blank={() => ({ time: "", title: "", text: "" })} onChange={(plan) => setDetails({ plan })}>
          {(item, setItem, label) => <>
            <div className={styles.timeRow}>
              <input aria-label={`${label}: time`} placeholder="6:30 pm" value={item.time} maxLength={40} onChange={({ target }) => setItem({ ...item, time: target.value })} />
              <input aria-label={`${label}: title`} placeholder="What happens" value={item.title} maxLength={200} onChange={({ target }) => setItem({ ...item, title: target.value })} />
            </div>
            <textarea aria-label={`${label}: details`} placeholder="One line about it" rows={2} value={item.text} maxLength={3000} onChange={({ target }) => setItem({ ...item, text: target.value })} />
          </>}
        </Rows>
        <Lines title="Included in the price" name="line" items={details.included} onChange={(included) => setDetails({ included })} />
        <Lines title="Not included" name="line" items={details.notIncluded} onChange={(notIncluded) => setDetails({ notIncluded })} />
        <Lines title="Good to know" name="line" items={details.goodToKnow} onChange={(goodToKnow) => setDetails({ goodToKnow })} />
        <Lines title="How to book, step by step" name="step" items={details.booking} onChange={(booking) => setDetails({ booking })} />
        <Pairs title="Activities (optional)" name="activity" first="Title" second="What people do" items={event.activities} onChange={(activities) => set({ activities })} hint="Shown on the page once the event is over." />
        <p className={styles.hint}>Refund rule, the same for every event: {details.refund}</p>
      </Step>

      <Step id="game">
        <Lines title="Situations" name="situation" items={game.situations} onChange={(situations) => set({ game: { ...game, situations } })} />
        <Lines title="Moods" name="mood" items={game.moods} onChange={(moods) => set({ game: { ...game, moods } })} />
      </Step>

      <Step id="faq">
        <Pairs title="Questions" name="question" first="Question" second="Answer" items={event.faq} onChange={(faq) => set({ faq })} />
      </Step>

      <Step id="recap">
        {!over ? <p className={styles.hint}>Add photos and a video here once the event is over.</p> : <>
          <TextField label="How it went" rows={3} value={recap.text} onChange={(text) => setRecap({ text })} hint="Only what really happened." />
          <TextField label="One sentence for the homepage" rows={2} max={400} value={recap.short ?? ""} onChange={(short) => setRecap({ short })} />
          <fieldset className={styles.rows}>
            <legend>Highlight video (optional)</legend>
            {recap.video?.publicId && <div className={styles.photo}>
              <MediaThumb media={{ publicId: recap.video.publicId, kind: "video", alt: recap.video.alt }} />
              <div className={styles.rowFields}>
                <TextField label="What does the video show?" max={300} value={recap.video.alt} onChange={(alt) => setRecap({ video: { ...recap.video!, alt } })} />
                <label className={styles.field}>Still picture taken at second
                  <input type="number" min={0} max={3599} step={0.5} value={recap.video.posterAt ?? 0} onChange={({ target }) => setRecap({ video: { ...recap.video!, posterAt: Math.max(0, Number(target.value) || 0) } })} />
                </label>
              </div>
            </div>}
            <div className={styles.row}>
              <PickMedia label={recap.video ? "Choose another video" : "Choose a video"} kind="video" onPick={({ publicId, alt }) => setRecap({ video: { ...videoSource(publicId, alt, { audio: true }), publicId, posterAt: 0 } })} />
              {recap.video && <Button variant="ghost" onClick={() => setRecap({ video: undefined })}>Remove the video</Button>}
            </div>
          </fieldset>
          <PhotoList title="Gallery" hint="Upright photos look best. 16 to 20 is a good number." photos={recap.gallery} onChange={(gallery) => setRecap({ gallery })} />
          <PhotoList title="Homepage photos" hint="Exactly 4." photos={recap.highlights} onChange={(highlights) => setRecap({ highlights })} />
        </>}
      </Step>

      </Steps>
      <MoreActions {...common} kind="event" draft={draft} canCancel={liveStatus !== "Cancelled" && !over} />
      <SaveBar draft={draft} isLive={liveSlug !== null} question={publishQuestion("event", props)} />
    </div>
  );
}

/** One day with a start and an end time. An end before the start means after midnight. */
function WhenFields({ event, set }: { event: CommunityEvent; set: (change: Partial<CommunityEvent>) => void }) {
  const [day, setDay] = useState(event.startsAt?.slice(0, 10) ?? "");
  const [from, setFrom] = useState(event.startsAt?.slice(11, 16) ?? "");
  const [to, setTo] = useState(event.endsAt?.slice(11, 16) ?? "");
  function update(nextDay: string, nextFrom: string, nextTo: string) {
    setDay(nextDay); setFrom(nextFrom); setTo(nextTo);
    const at = (date: string, time: string) => `${date}T${time}:00+05:30`;
    const endDay = nextDay && nextTo < nextFrom ? new Date(Date.parse(nextDay) + 86_400_000).toISOString().slice(0, 10) : nextDay;
    set({
      startsAt: nextDay ? (nextFrom ? at(nextDay, nextFrom) : nextDay) : undefined,
      endsAt: nextDay && nextFrom && nextTo ? at(endDay, nextTo) : undefined,
    });
  }
  return <>
    <div className={styles.three}>
      <label className={styles.field}>Date<input type="date" value={day} onChange={({ target }) => update(target.value, from, to)} /></label>
      <label className={styles.field}>Starts at<input type="time" value={from} onChange={({ target }) => update(day, target.value, to)} /></label>
      <label className={styles.field}>Ends at<input type="time" value={to} onChange={({ target }) => update(day, from, target.value)} /></label>
    </div>
    <p className={styles.hint}>India time.{from && to && to < from ? " Ends the next day." : ""} The page changes to “Completed” by itself after the end.</p>
  </>;
}
