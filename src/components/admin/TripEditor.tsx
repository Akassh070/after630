"use client";

import Button from "@/components/ui/Button";
import { newRowId, slugFrom } from "@/lib/content/form";
import { getEnquiryMode, tripStatus } from "@/lib/trips/availability";
import { CATEGORIES, DEPARTURE_STATUSES, REGIONS, TRIP_STATUSES, finishTrip, tripIssues } from "@/lib/trips/form";
import type { DepartureStatus, Trip, TripCategory, TripDeparture, TripItineraryDay, TripOrigin, TripPackage, TripRegion, TripStatus } from "@/lib/trips/types";
import { videoSource } from "@/lib/video-source";
import { EditorTop, Issues, MoreActions, publishQuestion, SaveBar } from "./DraftParts";
import { Lines, NumberField, Pairs, PhotoList, PickMedia, Rows, TextField } from "./fields";
import { MediaThumb } from "./MediaGrid";
import { Extra, Step, Steps, type StepInfo } from "./Steps";
import { useDraft, type DraftProps } from "./useDraft";
import styles from "./admin.module.css";

type Props = DraftProps<Trip> & {
  liveTrip: Pick<Trip, "status" | "departures"> | null;
  /** Dates someone has booked, or tried to, with the seats taken. */
  booked: Record<string, number>;
};

const STEPS: StepInfo[] = [
  { id: "basics", name: "Basics", help: "The name, the place and what the trip is about. People see this first." },
  { id: "photos", name: "Photos & videos", help: "The pictures at the top of the trip’s page." },
  { id: "booking", name: "Dates & prices", help: "When it runs, what it costs and how many seats there are." },
  { id: "plan", name: "Day by day", help: "What happens on each day.", optional: true },
  { id: "included", name: "What’s included", help: "So nobody is surprised by an extra cost.", optional: true },
  { id: "travel", name: "Pickup & packing", help: "Where you pick people up, and what they should bring.", optional: true },
  { id: "faq", name: "Questions", help: "Questions people often ask about this trip, with your answers.", optional: true },
];
const check = (trip: Trip) => tripIssues(finishTrip(trip));
const LIVE_STATUS: Partial<Record<TripStatus, string>> = Object.fromEntries([...TRIP_STATUSES.map(([status, name]) => [status, name.replace(/ \(.*/, "")]), ["cancelled", "Cancelled"]]);
/** Bookings are filed under these, so a date or package keeps its own for good. */
const toPairs = (items: Trip["packing"] = []) => items.map(({ label, value }): [string, string] => [label, value]);
const fromPairs = (items: [string, string][]) => items.map(([label, value]) => ({ label, value }));

export default function TripEditor(props: Props) {
  const { liveSlug, liveTrip, wasPublished, bookings, booked } = props;
  const draft = useDraft("trip", props, "/admin/trips", check);
  const { value: trip, set } = draft;
  const common = { word: "trip", path: "/trips", props };
  const slugLocked = bookings.any > 0;
  const status = liveTrip ? tripStatus(liveTrip as Trip) : null;
  const setDuration = (change: Trip["duration"]) => set({ duration: { ...trip.duration, ...change } });
  const setAges = (change: Partial<NonNullable<Trip["ageLimit"]>>) => set({ ageLimit: { ...trip.ageLimit!, ...change } });
  const videos = trip.videos ?? [];

  return (
    <div className={styles.editor}>
      <EditorTop {...common} draft={draft} status={(status && LIVE_STATUS[status]) ?? ""} />
      <Issues issues={draft.issues} />
      <Steps steps={STEPS} todo={draft.todo} isNew={liveSlug === null}>

      <Step id="basics">
        <TextField label="Title" value={trip.title} max={120} onChange={(title) => set({
          title,
          // The link follows the title until the trip has been published.
          ...(!wasPublished && !slugLocked && trip.slug === slugFrom(trip.title) ? { slug: slugFrom(title) } : {}),
        })} />
        <div className={styles.two}>
          <TextField label="Place" value={trip.place} max={120} onChange={(place) => set({ place })} placeholder="Polo Forest, Gujarat" />
          <TextField label="Type of trip" value={trip.tone} max={80} onChange={(tone) => set({ tone })} placeholder="Weekend group trip" />
          <label className={styles.field}>Category
            <select value={trip.category} onChange={({ target }) => set({ category: target.value as TripCategory })}>{Object.entries(CATEGORIES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
          </label>
          <label className={styles.field}>Region
            <select value={trip.region ?? ""} onChange={({ target }) => set({ region: (target.value || undefined) as TripRegion | undefined })}>
              <option value="">Not set</option>{Object.entries(REGIONS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
        </div>
        <TextField label="Short description" rows={3} max={600} value={trip.blurb} onChange={(blurb) => set({ blurb })} hint="On the trip card and the homepage." />
        <TextField label="Longer description" rows={5} value={trip.description ?? ""} onChange={(description) => set({ description })} hint="Leave an empty line between paragraphs." />
        <Lines title="Stops" name="stop" hint="The places you go to, the biggest one last." items={trip.destinations} onChange={(destinations) => set({ destinations })} />
        <Extra open={draft.todo.some(({ text }) => /link|announcement|same line/i.test(text))}>
        <TextField label="Web address" value={trip.slug} max={80} disabled={slugLocked} onChange={(slug) => set({ slug: slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })}
          hint={slugLocked ? "People have booked, so this can’t change any more." : `after630.club/trips/${trip.slug || "…"}${wasPublished ? ". If you change it, the old link leads to the new one." : ""}`} />
        <TextField label="Second line under the title (optional)" value={trip.subtitle ?? ""} max={160} onChange={(subtitle) => set({ subtitle })} placeholder="Two days in the Aravallis from Ahmedabad" />
        <Lines title="Is this trip for you?" name="line" items={trip.audience ?? []} onChange={(audience) => set({ audience })} />
        <div className={styles.two}>
          <TextField label="Announcement (optional)" value={trip.announcement?.title ?? ""} max={120} onChange={(title) => set({ announcement: { text: "", ...trip.announcement, title } })} placeholder="This is our first trip." />
          <TextField label="One line about it" rows={2} value={trip.announcement?.text ?? ""} max={400} onChange={(text) => set({ announcement: { title: "", ...trip.announcement, text } })} />
        </div>
        <label className={styles.check}><input type="checkbox" checked={trip.featured ?? false} onChange={({ target }) => set({ featured: target.checked })} />Show this one first on the homepage when there are several</label>
        <TextField label="Title on Google (optional)" max={120} goodLength={50} value={trip.seoTitle ?? ""} onChange={(seoTitle) => set({ seoTitle })} />
        <TextField label="Description on Google (optional)" rows={2} max={400} goodLength={155} value={trip.seoDescription ?? ""} onChange={(seoDescription) => set({ seoDescription })} />
        </Extra>
      </Step>

      <Step id="photos">
        <PhotoList title="Photos" hint="At least 4. The first one is used when the link is shared." photos={trip.images} onChange={(images) => set({ images: images.map((photo) => ({ ...photo, licensedForUse: true })) })} />
        <fieldset className={styles.rows}>
          <legend>Short clips (optional)</legend>
          <p className={styles.hint}>They play without sound.</p>
          {videos.map((clip, index) => {
            const setClip = (change: object) => set({ videos: videos.map((old) => (old === clip ? { ...clip, ...change } : old)) });
            return (
              <div key={clip.publicId} className={styles.photo}>
                <MediaThumb media={{ publicId: clip.publicId!, kind: "video", alt: clip.alt }} />
                <div className={styles.rowFields}>
                  <TextField label={`Clip ${index + 1}: what does it show?`} max={300} value={clip.alt} onChange={(alt) => setClip({ alt })} />
                  <TextField label="Text under it (optional)" max={120} value={clip.caption ?? ""} onChange={(caption) => setClip({ caption })} />
                  <Button variant="ghost" onClick={() => set({ videos: videos.filter((old) => old !== clip) })}>Remove clip {index + 1}</Button>
                </div>
              </div>
            );
          })}
          <PickMedia label="Add a clip" kind="video" onPick={({ publicId, alt }) => { if (!videos.some((clip) => clip.publicId === publicId)) set({ videos: [...videos, { ...videoSource(publicId, alt), publicId }] }); }} />
        </fieldset>
        <TextField label="Link to the itinerary as a PDF (optional)" type="url" inputMode="url" max={1000} value={trip.brochure?.href ?? ""} onChange={(href) => set({ brochure: href ? { href, fileName: "trip.pdf" } : undefined })} hint="Starts with https://, for example from Google Drive. Check that anyone with the link can open it." />
      </Step>

      <Step id="booking">
        <label className={styles.field}>This trip is
          <select value={trip.status} onChange={({ target }) => set({ status: target.value as TripStatus })}>
            {TRIP_STATUSES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            {trip.status === "cancelled" && <option value="cancelled">Cancelled</option>}
          </select>
        </label>
        <div className={styles.three}>
          <NumberField label="Days" value={trip.duration?.days} onChange={(days) => setDuration({ days })} />
          <NumberField label="Nights" value={trip.duration?.nights} onChange={(nights) => setDuration({ nights })} />
          <NumberField label="Price per person" prefix="₹" value={trip.priceINR} onChange={(priceINR) => set({ priceINR })} hint="Used until packages have prices." />
        </div>
        <label className={styles.check}><input type="checkbox" checked={Boolean(trip.ageLimit)} onChange={({ target }) => set({ ageLimit: target.checked ? { min: 18, max: 40 } : undefined })} />There’s an age limit (needed for online payment)</label>
        {trip.ageLimit && <div className={styles.two}>
          <NumberField label="Youngest age" value={trip.ageLimit.min || undefined} onChange={(min) => setAges({ min: min ?? 0 })} />
          <NumberField label="Oldest age" value={trip.ageLimit.max || undefined} onChange={(max) => setAges({ max: max ?? 0 })} />
        </div>}
        <Departures departures={trip.departures} booked={booked} onChange={(departures) => set({ departures })} />
        <p className={styles.hint}>Past dates leave the page by themselves, and the trip becomes “Completed” after the last one. “Enquire on WhatsApp” is always shown.</p>
        {trip.departures.length > 0 && getEnquiryMode(trip) === "completed" && trip.status !== "completed" && <p className={styles.warnText}>Every date is over, so the page says “Completed”.</p>}
      </Step>

      <Step id="plan">
        <Rows<TripItineraryDay> title="Days" name="day" items={trip.itinerary ?? []} blank={() => ({ day: 0, title: "", description: "" })} onChange={(itinerary) => set({ itinerary })}
          hint="Counted by themselves: Day 1, Day 2… Give travel evenings their own name, like “Departure evening”.">
          {(day, setDay, label) => <>
            <input aria-label={`${label}: own name`} placeholder="Own name (optional), like “Departure evening”" value={day.label ?? ""} maxLength={60} onChange={({ target }) => setDay({ ...day, label: target.value })} />
            <input aria-label={`${label}: title`} placeholder="Title" value={day.title} maxLength={200} onChange={({ target }) => setDay({ ...day, title: target.value })} />
            <textarea aria-label={`${label}: what happens`} placeholder="What happens" rows={3} value={day.description} maxLength={3000} onChange={({ target }) => setDay({ ...day, description: target.value })} />
          </>}
        </Rows>
      </Step>

      <Step id="included">
        <Lines title="Included in the price" name="line" items={trip.inclusions ?? []} onChange={(inclusions) => set({ inclusions })} />
        <Lines title="Not included" name="line" items={trip.exclusions ?? []} onChange={(exclusions) => set({ exclusions })} />
        <Lines title="Still being confirmed" name="line" hint="Honest gaps, shown in their own box." items={trip.pending ?? []} onChange={(pending) => set({ pending })} />
      </Step>

      <Step id="travel">
        <Pairs title="Pickup and stay" name="place" first="Place" second="When and where" items={toPairs(trip.travelStay)} onChange={(items) => set({ travelStay: fromPairs(items) })} />
        <Pairs title="What to pack" name="group" first="Group, like “Footwear”" second="What to bring" items={toPairs(trip.packing)} onChange={(items) => set({ packing: fromPairs(items) })} />
        <TextField label="Note under the packing list (optional)" rows={2} max={500} value={trip.packingNote ?? ""} onChange={(packingNote) => set({ packingNote })} />
      </Step>

      <Step id="faq">
        <Pairs title="Questions" name="question" first="Question" second="Answer" items={(trip.faq ?? []).map(({ question, answer }) => [question, answer])} onChange={(items) => set({ faq: items.map(([question, answer]) => ({ question, answer })) })} />
      </Step>

      </Steps>
      <MoreActions {...common} kind="trip" draft={draft} canCancel={status !== "cancelled" && status !== "completed"} />
      <SaveBar draft={draft} isLive={liveSlug !== null} question={publishQuestion("trip", props)} />
    </div>
  );
}

function Departures({ departures, booked, onChange }: { departures: TripDeparture[]; booked: Props["booked"]; onChange: (departures: TripDeparture[]) => void }) {
  return (
    <Rows<TripDeparture> title="Dates" name="date" items={departures} onChange={onChange} locked={({ id }) => id in booked}
      blank={() => ({ id: newRowId(), localDate: "", status: "available", origins: [] })}>
      {(departure, set, label) => <>
        <div className={styles.two}>
          <label className={styles.field}>First day<input type="date" value={departure.localDate} onChange={({ target }) => set({ ...departure, localDate: target.value })} /></label>
          <label className={styles.field}>Last day<input type="date" value={departure.endDate ?? ""} onChange={({ target }) => set({ ...departure, endDate: target.value || undefined })} /></label>
          <NumberField label="Seats in total" value={departure.onlineSeats} onChange={(onlineSeats) => set({ ...departure, onlineSeats })} hint="People can pay online when this, an age limit and package prices are set." />
          <label className={styles.field}>This date is
            <select value={departure.status} onChange={({ target }) => set({ ...departure, status: target.value as DepartureStatus })}>{DEPARTURE_STATUSES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
          </label>
        </div>
        {departure.id in booked && <p className={styles.hint}>{booked[departure.id]} {booked[departure.id] === 1 ? "seat" : "seats"} taken. Someone booked this date, so it can’t be removed. If it isn’t running, set it to “Cancelled”.</p>}
        <TextField label="Note under the date (optional)" max={200} value={departure.note ?? ""} onChange={(note) => set({ ...departure, note })} placeholder="Leave Friday evening, back Monday morning" />
        <Rows<TripOrigin> title="Cities you leave from" name="city" within={label} items={departure.origins} onChange={(origins) => set({ ...departure, origins })}
          blank={() => ({ city: "", packages: [{ id: newRowId(), name: "Standard" }] })}>
          {(origin, setOrigin, city) => <>
            <input aria-label={`${city}: name`} placeholder="City" value={origin.city} maxLength={80} onChange={({ target }) => setOrigin({ ...origin, city: target.value })} />
            <Rows<TripPackage> title="Packages" name="package" within={city} items={origin.packages} onChange={(packages) => setOrigin({ ...origin, packages })} blank={() => ({ id: newRowId(), name: "" })}>
              {(pack, setPack, name) => <div className={styles.person}>
                <input aria-label={`${name}: name`} placeholder="Name" value={pack.name} maxLength={80} onChange={({ target }) => setPack({ ...pack, name: target.value })} />
                <input aria-label={`${name}: price in ₹`} placeholder="₹" inputMode="numeric" value={pack.priceINR ?? ""} onChange={({ target }) => {
                  const digits = target.value.replace(/\D/g, "").slice(0, 7);
                  setPack({ ...pack, priceINR: digits ? Number(digits) : undefined });
                }} />
              </div>}
            </Rows>
          </>}
        </Rows>
        <Button variant="ghost" onClick={() => onChange([...departures, { ...departure, id: newRowId(), localDate: "", endDate: undefined, status: "available" }])}>Copy {label}</Button>
      </>}
    </Rows>
  );
}
