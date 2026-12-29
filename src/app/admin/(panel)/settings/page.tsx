import type { Metadata } from "next";
import PasswordForm from "@/components/admin/PasswordForm";
import Button from "@/components/ui/Button";
import styles from "@/components/admin/admin.module.css";
import { logoutOthers } from "@/app/admin/actions";
import { requireOwner } from "@/lib/admin/auth";
import { listSessions, readLog } from "@/lib/admin/users";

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
  const [sessions, log] = await Promise.all([listSessions(db, session.user), readLog(db)]);
  return <>
    <h1>Settings</h1>
    <section className={styles.box}>
      <h2>Password</h2>
      <PasswordForm user={session.user} />
    </section>
    <section className={styles.box}>
      <h2>Logged-in devices</h2>
      <ul className={styles.lines}>
        {sessions.map(({ _id, device, createdAt }) => (
          <li key={_id}><strong>{deviceName(device)}{_id === session.id && " (this one)"}</strong><span>since {time(createdAt)}</span></li>
        ))}
      </ul>
      {sessions.length > 1 && <form action={logoutOthers}><Button type="submit" variant="ghost">Log out all other devices</Button></form>}
    </section>
    <section className={styles.box}>
      <h2>What was changed</h2>
      {log.length === 0 && <p className={styles.hint}>Nothing yet.</p>}
      <ul className={styles.lines}>
        {log.map(({ _id, at, by, text }) => <li key={String(_id)}><strong>{text}</strong><span>{by}, {time(at)}</span></li>)}
      </ul>
    </section>
  </>;
}
