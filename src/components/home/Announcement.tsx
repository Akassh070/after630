import { useId } from "react";
import styles from "./home.module.css";

export default function Announcement({ title, text }: { title: string; text: string }) {
  const id = useId();
  return (
    <section className={styles.announcement} aria-labelledby={id}>
      <div className="container">
        <h2 id={id}>{title}</h2>
        <p>{text}</p>
      </div>
    </section>
  );
}
