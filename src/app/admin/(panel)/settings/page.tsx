import type { Metadata } from "next";
import HelperForm from "@/components/admin/HelperForm";
import PasswordForm from "@/components/admin/PasswordForm";
import look from "@/components/admin/home.module.css";
import { PageHead } from "@/components/admin/Look";
import Button from "@/components/ui/Button";
import styles from "@/components/admin/admin.module.css";
import { deleteHelper, logoutOthers } from "@/app/admin/actions";
import { requireOwner } from "@/lib/admin/auth";
import { listHelpers, listSessions, readLog } from "@/lib/admin/users";

export const metadata: Metadata = { title: "Settings" };

const time = (at: Date) => at.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
/** "Chrome on Android", from the browser's long description of itself. */
function deviceName(agent: string) {
  const find = (names: [RegExp, string][]) => names.find(([pattern]) => pattern.test(agent))?.[1];
  const browser = find([[/Edg/, "Edge"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]]) ?? "Browser";
  const system = find([[/iPhone|iPad/, "iPhone or iPad"], [/Android/, "Android"], [/Mac OS/, "Mac"], [/Windows/, "Windows"], [/Linux/, "Linux"]]);
  return system ? `${browser} on ${system}` : browser;
}

export default async function SettingsAdminPage() {
  const { db, session } = await requireOwner();
  const [sessions, log, helpers] = await Promise.all([listSessions(db, session.user), readLog(db), listHelpers(db)]);
  const entry = ({ _id, at, by, text }: (typeof log)[number]) => <li key={String(_id)}><strong>{text}</strong><span>{by}, {time(at)}</span></li>;
  return <div className={look.narrow}>
    <PageHead title="Settings" text="Who can log in, and what was changed." />
    <section className={styles.box}>
      <h2>Helpers for the door</h2>
      <p className={styles.hint}>A helper only sees the guest list: names, ages and booking IDs. No phone numbers, no money, nothing else.</p>
      {helpers.length > 0 && <ul className={styles.lines}>
        {helpers.map(({ _id }) => <li key={_id}><strong>{_id}</strong><form action={deleteHelper.bind(null, _id)}><Button type="submit" variant="ghost">Remove {_id}</Button></form></li>)}
      </ul>}
      <HelperForm />
    </section>
    <details className={styles.fold}>
      <summary>Change your password<small>Do this when someone else may know it</small></summary>
      <PasswordForm user={session.user} />
    </details>
    <details className={styles.fold}>
      <summary>Where you’re logged in<small>{sessions.length === 1 ? "Only on this device" : `On ${sessions.length} devices`}</small></summary>
      <ul className={styles.lines}>
        {sessions.map(({ _id, device, createdAt }) => (
          <li key={_id}><strong>{deviceName(device)}{_id === session.id && " (this one)"}</strong><span>since {time(createdAt)}</span></li>
        ))}
      </ul>
      {sessions.length > 1 && <form action={logoutOthers}><Button type="submit" variant="ghost">Log out all other devices</Button></form>}
    </details>
    <section className={styles.box}>
      <h2>What was changed</h2>
      {log.length === 0 && <p className={styles.hint}>Nothing yet.</p>}
      <ul className={styles.lines}>
        {log.slice(0, 8).map(entry)}
      </ul>
      {log.length > 8 && <details><summary>Show older changes</summary><ul className={styles.lines}>{log.slice(8).map(entry)}</ul></details>}
    </section>
  </div>;
}
