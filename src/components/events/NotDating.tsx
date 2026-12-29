import styles from "./events.module.css";

/** Homepage: answers what someone coming alone wonders first. */
export default function NotDating() {
  return (
    <section className={`${styles.band} ${styles.soft}`} id="not-dating">
      <div className={`container ${styles.split}`}>
        <h2 className="sectionTitle">This is not a dating event.</h2>
        <div>
          <p className="sectionText">Nobody is matched up here. You come for the stories, the games and the chai.</p>
          <p className="sectionText">
            An icebreaker starts the evening. Then you draw a chit, and people with the same chit are your team. So even
            if you walk in alone, you have a group to sit with.
          </p>
        </div>
      </div>
    </section>
  );
}
