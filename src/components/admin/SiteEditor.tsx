"use client";

import { faqCategories, type FaqCategory } from "@/content/faq";
import { newRowId } from "@/lib/content/form";
import { finishSite, isRule, siteIssues, whatsappDigits, type SiteSection } from "@/lib/site/form";
import type { Question, SiteText } from "@/lib/site/types";
import { formatWhatsappDisplay } from "@/lib/whatsapp";
import { Issues, SaveBar, Versions } from "./DraftParts";
import { Pairs, PhotoField, Rows, TextField } from "./fields";
import { Step, Steps, type StepInfo } from "./Steps";
import { useDraft, type DraftProps } from "./useDraft";
import { PageHead } from "./Look";
import styles from "./admin.module.css";

type Props = DraftProps<SiteText> & {
  liveNumber: string;
  /** Set in the server's settings, which win over this form. */
  setOnServer: { whatsapp: boolean; instagram: boolean };
};

const STEPS: (StepInfo & { id: SiteSection })[] = [
  { id: "announcement", name: "Announcement", help: "A yellow band near the top of the homepage, for news. Off most of the time." },
  { id: "contact", name: "Number & Instagram", help: "Used by every WhatsApp button and Instagram link on the website." },
  { id: "faq", name: "All FAQs", help: "The FAQs page. Tap a group to see its questions. Answers about refunds and ages repeat the Terms, so they can’t be changed here." },
  { id: "home-faq", name: "Homepage FAQs", help: "Which of those questions the homepage shows." },
  { id: "plan", name: "Travel plan", help: "On the homepage and the Trips page while no trip is open." },
  { id: "events", name: "Community page", help: "The page that lists your events, under “Community” in the website’s menu." },
  { id: "about", name: "Our Story page", help: "The page about who you are." },
];
const check = (site: SiteText) => siteIssues(finishSite(site));
const ON_SERVER = "This is set on the server, so a change here does nothing.";

export default function SiteEditor(props: Props) {
  const { liveNumber, setOnServer } = props;
  const draft = useDraft("site", props, "/admin/website", check);
  const { value: site, set } = draft;
  const { announcement, plan, events, about, faq, homeFaq } = site;
  const setEvents = (change: Partial<typeof events>) => set({ events: { ...events, ...change } });
  const setAbout = (change: Partial<typeof about>) => set({ about: { ...about, ...change } });
  const number = whatsappDigits(site.whatsappNumber);

  /** One category's questions, put back among the others. */
  const setCategory = (category: FaqCategory, items: Question[]) => set({
    faq: faqCategories.flatMap((name) => [
      ...(name === category ? items : faq.filter((item) => item.category === name)).filter((item) => item.category === name),
      // Moved here from the category being edited.
      ...(name === category ? [] : items.filter((item) => item.category === name)),
    ]),
  });

  return (
    <div className={styles.editor}>
      <div className={styles.top}>
        <PageHead title="Website text" text="Choose a part and change the words. People see it after you tap “Update website”." />
        {draft.changed && <p className={styles.tags}><b className={styles.warn}>Changes not on the website yet</b></p>}
      </div>
      <Issues issues={draft.issues} />
      <Steps steps={STEPS} todo={draft.todo} isNew={false}>

      <Step id="announcement">
        <label className={styles.check}><input type="checkbox" checked={announcement.on} onChange={({ target }) => set({ announcement: { ...announcement, on: target.checked } })} />Show it on the homepage</label>
        <TextField label="Announcement title" max={120} value={announcement.title} onChange={(title) => set({ announcement: { ...announcement, title } })} />
        <TextField label="Announcement text" rows={2} max={500} value={announcement.text} onChange={(text) => set({ announcement: { ...announcement, text } })} hint="Remember to turn it off when it’s old news." />
      </Step>

      <Step id="contact">
        <TextField label="WhatsApp number" max={30} disabled={setOnServer.whatsapp} value={site.whatsappNumber} onChange={(whatsappNumber) => set({ whatsappNumber })}
          hint={setOnServer.whatsapp ? ON_SERVER : `Every WhatsApp button opens a chat with ${/^\d{11,15}$/.test(number) ? formatWhatsappDisplay(number) : "this number"}.`} />
        <TextField label="Instagram" max={200} disabled={setOnServer.instagram} value={site.instagramUrl} onChange={(instagramUrl) => set({ instagramUrl })} hint={setOnServer.instagram ? ON_SERVER : "Your name, like @after630club, or the link."} />
        <TextField label="Line in the footer" max={200} value={site.tagline} onChange={(tagline) => set({ tagline })} />
      </Step>

      <Step id="faq">
        {faqCategories.map((category) => (
          <details key={category}>
            <summary>{category} ({faq.filter((item) => item.category === category).length})</summary>
            <Rows<Question>
              title={category} name="question" within={category} items={faq.filter((item) => item.category === category)}
              blank={() => ({ id: newRowId(), category, question: "", answer: "" })} locked={({ id }) => isRule(id)} onChange={(items) => setCategory(category, items)}
            >
              {(item, setItem, label) => isRule(item.id) ? <>
                <strong>{item.question}</strong>
                <p className={styles.hint}>{item.answer}</p>
              </> : <>
                <input aria-label={`${label}: question`} placeholder="Question" value={item.question} maxLength={300} onChange={({ target }) => setItem({ ...item, question: target.value })} />
                <textarea aria-label={`${label}: answer`} placeholder="Answer" rows={2} value={item.answer} maxLength={3000} onChange={({ target }) => setItem({ ...item, answer: target.value })} />
                <select aria-label={`${label}: category`} value={item.category} onChange={({ target }) => setItem({ ...item, category: target.value as FaqCategory })}>
                  {faqCategories.map((name) => <option key={name}>{name}</option>)}
                </select>
              </>}
            </Rows>
          </details>
        ))}
      </Step>

      <Step id="home-faq">
        <Rows title="Questions on the homepage" hint="3 to 10, in this order." name="homepage question" items={homeFaq} blank={() => ""} onChange={(items) => set({ homeFaq: items })}>
          {(id, setId, label) => (
            <select aria-label={label} value={faq.some((item) => item.id === id) ? id : ""} onChange={({ target }) => setId(target.value)}>
              <option value="">Choose a question</option>
              {faqCategories.map((category) => (
                <optgroup key={category} label={category}>
                  {faq.filter((item) => item.category === category && item.question).map((item) => <option key={item.id} value={item.id}>{item.question}</option>)}
                </optgroup>
              ))}
            </select>
          )}
        </Rows>
      </Step>

      <Step id="plan">
        <TextField label="Plan title" max={200} value={plan.title} onChange={(title) => set({ plan: { ...plan, title } })} />
        <TextField label="Plan text" rows={3} value={plan.text} onChange={(text) => set({ plan: { ...plan, text } })} />
      </Step>

      <Step id="events">
        <TextField label="What happens in an evening: introduction" rows={2} value={events.planNote} onChange={(planNote) => setEvents({ planNote })} />
        <Pairs title="Steps of an evening" name="step" first="Title" second="What happens" items={events.steps} onChange={(steps) => setEvents({ steps })} />
        <TextField label="What we want to do next (optional)" rows={2} value={events.next} onChange={(next) => setEvents({ next })} hint="Leave it empty to hide this part." />
        <TextField label="First evening: title" max={200} value={events.first.title} onChange={(title) => setEvents({ first: { ...events.first, title } })} />
        <TextField label="First evening: text" rows={2} value={events.first.text} onChange={(text) => setEvents({ first: { ...events.first, text } })} />
        <PhotoField label="First evening: photo" photo={events.first.photo} onChange={(photo) => setEvents({ first: { ...events.first, photo } })} />
        <TextField label="First evening: line under the photo (optional)" max={200} value={events.first.caption} onChange={(caption) => setEvents({ first: { ...events.first, caption } })} hint="Say so if the photo isn’t from that evening." />
      </Step>

      <Step id="about">
        <TextField label="Main title" max={200} value={about.title} onChange={(title) => setAbout({ title })} />
        <TextField label="Introduction" rows={3} value={about.intro} onChange={(intro) => setAbout({ intro })} />
        <PhotoField label="Big photo" photo={about.photos[0]} onChange={(photo) => setAbout({ photos: [photo, about.photos[1]] })} />
        <PhotoField label="Small photo" photo={about.photos[1]} onChange={(photo) => setAbout({ photos: [about.photos[0], photo] })} />
        <TextField label="Big sentence" max={300} value={about.opening[0]} onChange={(text) => setAbout({ opening: [text, about.opening[1]] })} />
        <TextField label="Big sentence, blue part" max={300} value={about.opening[1]} onChange={(text) => setAbout({ opening: [about.opening[0], text] })} />
        <TextField label="Now and next: title" max={200} value={about.chaptersTitle} onChange={(chaptersTitle) => setAbout({ chaptersTitle })} />
        <TextField label="Now and next: text" rows={2} value={about.chaptersText} onChange={(chaptersText) => setAbout({ chaptersText })} />
        {([["now", "Left card"], ["next", "Right card"]] as const).map(([key, name]) => {
          const card = about[key];
          const setCard = (change: Partial<typeof card>) => setAbout({ [key]: { ...card, ...change } });
          return <div key={key} className={styles.group}>
            <TextField label={`${name}: small label`} max={120} value={card.label} onChange={(label) => setCard({ label })} />
            <TextField label={`${name}: title`} max={200} value={card.title} onChange={(title) => setCard({ title })} />
            <TextField label={`${name}: text`} rows={3} value={card.text} onChange={(text) => setCard({ text })} hint={key === "next" ? "The website adds whether a trip is open." : undefined} />
            <PhotoField label={`${name}: photo`} photo={card.photo} onChange={(photo) => setCard({ photo })} />
          </div>;
        })}
        <TextField label="What to expect: title" max={200} value={about.expectTitle} onChange={(expectTitle) => setAbout({ expectTitle })} />
        <TextField label="What to expect: text" rows={2} value={about.expectText} onChange={(expectText) => setAbout({ expectText })} />
        <Pairs title="What to expect: points" name="point" first="Title" second="Text" items={about.promises} onChange={(promises) => setAbout({ promises })} />
        <TextField label="Last line" max={200} value={about.closing} onChange={(closing) => setAbout({ closing })} />
      </Step>

      </Steps>
      {props.versions.length > 0 && <div className={styles.box}><Versions draft={draft} versions={props.versions} /></div>}
      <SaveBar draft={draft} isLive question={number !== liveNumber
        ? `Every WhatsApp button on the website will open a chat with ${formatWhatsappDisplay(number)}. Is that the right number?\n\nUpdate the website?`
        : "Update the website with these changes?"} />
    </div>
  );
}
