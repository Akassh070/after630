import Button from "@/components/ui/Button";
import SiteChrome from "@/components/layout/SiteChrome";
import styles from "@/components/secondary/secondary.module.css";

export default function NotFound() {
  return (
    <SiteChrome>
    <section className={styles.notfound}>
      <div>
        <h1>404</h1>
        <h2>This page isn’t here.</h2>
        <p>The link may be old or mistyped. You can go back home, or see our evenings in Ahmedabad.</p>
        <div className={styles.notfoundActions}>
          <Button href="/" variant="primary">
            Back to home ↗
          </Button>
          <Button href="/events" variant="outline">
            See our evenings
          </Button>
        </div>
      </div>
    </section>
    </SiteChrome>
  );
}
