import styles from "./home.module.css";

export default function Announcement({ title, text }: { title: string; text: string }) {
  return (
    <section className={styles.announcement} aria-labelledby="announcement-title">
      <div className="container">
        <h2 id="announcement-title">{title}</h2>
        <p>{text}</p>
      </div>
    </section>
  );
}
