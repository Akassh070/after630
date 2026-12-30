import type { Metadata } from "next";
import Link from "next/link";
import look from "@/components/admin/home.module.css";
import { PageHead } from "@/components/admin/Look";
import styles from "@/components/admin/admin.module.css";
import { requireOwner } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Help" };

const GUIDES: [string, React.ReactNode[]][] = [
  ["Put a new event on the website", [
    <>Open <Link href="/admin/events#new">Events</Link>. Type a name and tap Start, or copy an earlier event.</>,
    <>Fill in the parts one by one. Each part tells you what’s still to do.</>,
    <>Tap “See how it looks” to check the page.</>,
    <>Tap “Put on website”. People can see it right away.</>,
  ]],
  ["Change the price, date or place of an event", [
    <>Open the event under <Link href="/admin/events">Events</Link> and change it.</>,
    <>Tap “Update website”. Until then, people see the old version.</>,
    <>If someone has already booked, Home reminds you to tell them. The WhatsApp message is already written.</>,
  ]],
  ["Add someone who paid on WhatsApp", [
    <>Open <Link href="/admin/bookings/new">Add a booking</Link>.</>,
    <>Choose the event, then write their name, age, number and what they paid.</>,
    <>Tap “Send confirmation” to send them their booking ID on WhatsApp.</>,
  ]],
  ["Someone can’t come: cancel and give money back", [
    <>Find them under <Link href="/admin/bookings">Bookings</Link> and tap their name.</>,
    <>Open “Someone isn’t coming”, tick who, and cancel. The seat opens again.</>,
    <>Open “Give money back”. The amount follows your refund rule, and you can change it. Then tap Refund.</>,
    <>If they paid on the website, the money goes back by itself. If they paid you by UPI or cash, send it yourself first.</>,
  ]],
  ["On the day: tick who has come", [
    <>Open the <Link href="/admin/guests">Guest list</Link> on your phone and choose the event.</>,
    <>Check their ID, then tap Here.</>,
    <>Someone else at the door? Make them a helper login under <Link href="/admin/settings">Settings</Link>. They only see names and ages.</>,
  ]],
  ["Cancel a whole event", [
    <>Open the event. At the bottom, open “Copy, cancel or take off the website” and tap “Cancel the event”.</>,
    <>Go to <Link href="/admin">Home</Link>. It shows everyone you have to tell.</>,
    <>Open each booking, send the message, and give the money back.</>,
  ]],
  ["Add photos after an event", [
    <>Once the event is over, open it and go to “Photos after”.</>,
    <>Write how it went, choose the photos, and tap “Update website”.</>,
  ]],
  ["Change an FAQ, the WhatsApp number or other text", [
    <>Open <Link href="/admin/website">Website text</Link> and choose the part.</>,
    <>Tap “See how it looks”, then “Update website”.</>,
  ]],
  ["I made a mistake", [
    <>Nothing changes on the website until you tap “Update website”.</>,
    <>Already updated? Open the same event, trip or text. At the bottom, open “Go back to an earlier version”, choose one, and tap “Update website”.</>,
  ]],
];

export default async function HelpPage() {
  await requireOwner();
  return <div className={look.narrow}>
    <PageHead title="How do I…?" text="Tap a question to see the steps." />
    <div className={styles.help}>
      {GUIDES.map(([title, steps]) => (
        <details key={title} className={styles.fold}>
          <summary>{title}</summary>
          <ol>{steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
        </details>
      ))}
    </div>
  </div>;
}
