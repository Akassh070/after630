"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { changeEvent, duplicateEvent, publish, restore, saveEvent, type EventStep } from "@/app/admin/actions";
import Button from "@/components/ui/Button";
import type { CommunityEvent } from "@/content/events";
import { slugFrom, type EventStatus, type Issue, type Section } from "@/lib/events/form";
import { isOver } from "@/lib/events/status";
import { videoSource } from "@/lib/video-source";
import { Lines, NumberField, Pairs, PhotoField, PhotoList, PickMedia, Rows, TextField } from "./fields";
import { MediaThumb } from "./MediaGrid";
import styles from "./admin.module.css";

type Props = {
  id: string;
  rev: number;
  draft: CommunityEvent;
  liveSlug: string | null;
  liveStatus: EventStatus | null;
  changed: boolean;
  archived: boolean;
  wasPublished: boolean;
  previewKey: string;
  bookings: { any: number; paid: number; seats: number };
  versions: { id: string; at: string; by: string }[];
};

const SECTIONS: [Section, string][] = [
  ["basics", "Basics"], ["when", "Date & place"], ["booking", "Price & booking"], ["plan", "The plan"], ["game", "Story game"], ["faq", "Questions"], ["recap", "Recap"],
];
const PROBLEMS: Record<string, string> = {
  conflict: "This event was changed in another tab or on another device. Reload the page to see the latest version.",
  missing: "This event isn’t there any more. Go back to the list.",
  slug_locked: "People have booked, so the link can’t change any more. Put the old link back.",
  has_bookings: "People have booked this event, so it can’t just disappear. Cancel it instead.",
  live: "Take it off the website first.",
  offline: "Not saved. Check your internet; we’ll keep trying.",
};
const AUTOSAVE_MS = 1_200;
const RETRY_MS = 5_000;

export default function EventEditor(props: Props) {
  const { id, liveSlug, liveStatus, archived, wasPublished, previewKey, bookings, versions } = props;
  const router = useRouter();
  const [event, setEvent] = useState(props.draft);
  const [changed, setChanged] = useState(props.changed);
  const [saved, setSaved] = useState(true);
  const [problem, setProblem] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Saving runs outside React: one save at a time, always with the newest text.
  const latest = useRef(props.draft);
  const rev = useRef(props.rev);
  const dirty = useRef(false);
  const stuck = useRef(false);
  const running = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function saveAll(): Promise<boolean> {
    while (dirty.current && !stuck.current) {
      dirty.current = false;
      const result = await saveEvent(id, rev.current, latest.current).catch(() => ({ ok: false, reason: "offline" }) as const);
      if (result.ok) {
        rev.current = result.rev;
        setProblem("");
        continue;
      }
      dirty.current = true;
      setProblem(PROBLEMS[result.reason]);
      if (result.reason === "offline") timer.current = setTimeout(save, RETRY_MS);
      // Saving again can't help until the page is reloaded.
      else if (result.reason !== "slug_locked") stuck.current = true;
      return false;
    }
    setSaved(!dirty.current);
    return !dirty.current;
  }
  function save(): Promise<boolean> {
    clearTimeout(timer.current);
    running.current ??= saveAll().finally(() => { running.current = null; });
    return running.current;
  }

  function set(change: Partial<CommunityEvent>) {
    const next = { ...latest.current, ...change };
    latest.current = next;
    dirty.current = true;
    setEvent(next);
    setSaved(false);
    setChanged(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(save, AUTOSAVE_MS);
  }

  useEffect(() => {
    const warn = (leaving: BeforeUnloadEvent) => { if (dirty.current || running.current) leaving.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      // Another admin page was opened: save the last words now.
      if (dirty.current) void save();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only refs are used
  }, []);

  /** Saves first, then does something that needs the saved event. */
  async function run(action: () => Promise<{ ok: true } | { ok: false; reason: string; issues?: Issue[] }>) {
    setBusy(true);
    setIssues([]);
    try {
      if (!(await save())) return;
      const result = await action();
      if (result.ok) router.refresh();
      else if (result.issues) setIssues(result.issues);
      else setProblem(PROBLEMS[result.reason]);
    } catch {
      setProblem("That didn’t work. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }
  function step(name: EventStep, question: string) {
    if (!window.confirm(question)) return;
    run(async () => {
      const result = await changeEvent(id, rev.current, name);
      if (result.ok && name === "delete") router.push("/admin/events");
      return result;
    });
  }
  function publishNow() {
    const live = liveSlug !== null;
    const warning = live && bookings.paid > 0
      ? `${bookings.paid} ${bookings.paid === 1 ? "booking is" : "bookings are"} already paid. If you changed the date, time or place, Bookings shows you whom to tell.\n\nPublish these changes?`
      : live ? "Publish these changes?" : "Put this event on the website?";
    if (window.confirm(warning)) run(() => publish(id, rev.current));
  }
  async function openPreview() {
    // Opened before saving: browsers block windows that open later.
    const tab = window.open("", "_blank");
    const ok = await save();
    if (ok && tab) tab.location.href = `/preview/${previewKey}`;
    else tab?.close();
  }

  const details = event.details!;
  const setDetails = (change: Partial<typeof details>) => set({ details: { ...details, ...change } });
  const over = isOver(event);
  const slugLocked = bookings.any > 0;
  const recap = event.recap ?? { text: "", gallery: [], highlights: [] };
  const setRecap = (change: Partial<typeof recap>) => set({ recap: { ...recap, ...change } });
  const game = event.game ?? { situations: [], moods: [] };

  return (
    <div className={styles.editor}>
      <div className={styles.top}>
        <h1>{event.title || "Untitled event"}</h1>
        <p className={styles.tags}>
          <b className={liveSlug ? styles.good : styles.plain}>{archived ? "Archived" : liveSlug ? (liveStatus === "Coming soon" ? "On the website" : liveStatus) : "Not on the website"}</b>
          {liveSlug && changed && <b className={styles.warn}>Unpublished changes</b>}
          {bookings.seats > 0 && <b className={styles.plain}>{bookings.seats} {bookings.seats === 1 ? "seat" : "seats"} taken</b>}
          {liveSlug && <a href={`/events/${liveSlug}`} target="_blank" rel="noopener">Open the page ↗</a>}
        </p>
      </div>

      <nav className={styles.chips} aria-label="Parts of the form">
        {SECTIONS.map(([key, name]) => <a key={key} href={`#${key}`}>{name}</a>)}
      </nav>

      {issues.length > 0 && <div className={styles.issues} role="alert">
        <h2>Fix this first</h2>
        <ul>{issues.map((issue) => <li key={issue.at + issue.text}><a href={`#${issue.at}`}>{issue.text}</a></li>)}</ul>
      </div>}

      <section id="basics" className={styles.box}>
        <h2>Basics</h2>
        <TextField label="Title" value={event.title} max={120} onChange={(title) => set({
          title,
          // The link follows the title until the event has been published.
          ...(!wasPublished && !slugLocked && event.slug === slugFrom(event.title) ? { slug: slugFrom(title) } : {}),
        })} />
        <TextField label="Link" value={event.slug} max={80} disabled={slugLocked} onChange={(slug) => set({ slug: slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })}
          hint={slugLocked ? "People have booked, so this can’t change any more." : `after630.club/events/${event.slug || "…"}${wasPublished ? ". If you change it, the old link leads to the new one." : ""}`} />
        <div className={styles.two}>
          <TextField label="City" value={event.city} max={80} onChange={(city) => set({ city })} hint="City, State" />
          <TextField label="Type of event" value={event.category} max={80} onChange={(category) => set({ category })} placeholder="Evening storytelling meetup" />
        </div>
        <TextField label="Short description" rows={2} max={400} goodLength={155} value={event.description} onChange={(description) => set({ description })} hint="For Google and shared links." />
        <TextField label="Longer introduction" rows={4} value={event.intro} onChange={(intro) => set({ intro })} />
        <PhotoField label="Cover photo" photo={event.cover} onChange={(cover) => set({ cover })} />
        <Pairs title="Communities hosting it" name="community" first="Name" second="One line about them" items={event.partners} onChange={(partners) => set({ partners })} />
        <label className={styles.check}><input type="checkbox" checked={event.featured ?? false} onChange={({ target }) => set({ featured: target.checked })} />Show this one on the homepage when there are several</label>
      </section>

      <section id="when" className={styles.box}>
        <h2>Date &amp; place</h2>
        <WhenFields event={event} set={set} />
        <TextField label="Place" value={event.venue ?? ""} max={200} onChange={(venue) => set({ venue })} placeholder="Name of the place, area" />
        <TextField label="Google Maps link (optional)" type="url" inputMode="url" value={event.mapUrl ?? ""} max={1000} onChange={(mapUrl) => set({ mapUrl })} hint="Starts with https://. Without it, the map button searches for the place." />
      </section>

      <section id="booking" className={styles.box}>
        <h2>Price &amp; booking</h2>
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
      </section>

      <section id="plan" className={styles.box}>
        <h2>The plan</h2>
        <TextField label="What it is, in one sentence" rows={2} value={details.summary} onChange={(summary) => setDetails({ summary })} />
        <Rows title="Timeline" name="step" items={details.plan} blank={{ time: "", title: "", text: "" }} onChange={(plan) => setDetails({ plan })}>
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
      </section>

      <section id="game" className={styles.box}>
        <h2>Story game (optional)</h2>
        <p className={styles.hint}>The chits people draw. The homepage shows a few of them.</p>
        <Lines title="Situations" name="situation" items={game.situations} onChange={(situations) => set({ game: { ...game, situations } })} />
        <Lines title="Moods" name="mood" items={game.moods} onChange={(moods) => set({ game: { ...game, moods } })} />
      </section>

      <section id="faq" className={styles.box}>
        <h2>Questions people ask</h2>
        <Pairs title="Questions" name="question" first="Question" second="Answer" items={event.faq} onChange={(faq) => set({ faq })} />
      </section>

      <section id="recap" className={styles.box}>
        <h2>Recap</h2>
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
      </section>

      <section className={styles.box}>
        <h2>More</h2>
        <div className={styles.row}>
          <Button variant="ghost" disabled={busy} onClick={async () => { if (await save()) await duplicateEvent(id); }}>Copy to a new event</Button>
          <Button variant="ghost" onClick={async () => {
            await navigator.clipboard.writeText(`${window.location.origin}/preview/${previewKey}`);
            setCopied(true);
          }}>{copied ? "Preview link copied" : "Copy preview link"}</Button>
          {liveSlug && liveStatus !== "Cancelled" && !over && <Button variant="ghost" disabled={busy} onClick={() => step("cancel", `Cancel this event? The page will say so and nobody can book any more.${bookings.paid > 0 ? `\n\nThen open Bookings to refund and tell the ${bookings.paid === 1 ? "person who has" : `people in ${bookings.paid} bookings who have`} a seat.` : ""}`)}>Cancel the event</Button>}
          {liveSlug && <Button variant="ghost" disabled={busy} onClick={() => step("unpublish", "Take this off the website? Its link will stop working. Your draft stays here.")}>Take off the website</Button>}
          {!liveSlug && !archived && <Button variant="ghost" disabled={busy} onClick={() => step("archive", "Archive this? You can bring it back any time.")}>Archive</Button>}
          {archived && <Button variant="ghost" disabled={busy} onClick={() => step("unarchive", "Bring this back to your drafts?")}>Bring back</Button>}
          {!wasPublished && <Button variant="ghost" disabled={busy} onClick={() => step("delete", "Delete this draft for good?")}>Delete draft</Button>}
        </div>
        <p className={styles.hint}>Anyone with the preview link can see this draft.</p>
        {versions.length > 0 && <details>
          <summary>Earlier versions</summary>
          <ul className={styles.lines}>
            {versions.map((version) => <li key={version.id}>
              <span>{version.at}, {version.by}</span>
              <Button variant="ghost" disabled={busy} onClick={() => {
                if (window.confirm("Put this version back into the form? What’s in the form now is replaced. The website changes only when you publish.")) run(() => restore(id, rev.current, version.id));
              }}>Use this version</Button>
            </li>)}
          </ul>
        </details>}
      </section>

      <div className={styles.bar}>
        <p role="status" className={problem ? styles.error : styles.hint}>{problem || (saved ? "Saved" : "Saving…")}</p>
        <div>
          <Button variant="ghost" onClick={openPreview} disabled={busy}>Preview</Button>
          <Button onClick={publishNow} disabled={busy || (liveSlug !== null && !changed)}>{busy ? "Working…" : liveSlug === null ? "Publish" : changed ? "Publish changes" : "Published"}</Button>
        </div>
      </div>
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
