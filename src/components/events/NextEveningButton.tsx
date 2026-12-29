import Button from "@/components/ui/Button";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import { getSite } from "@/lib/site/repository";
import { getGreetingWaLink } from "@/lib/whatsapp";
import styles from "./events.module.css";

/** The site's main action while no event is on sale: ask to hear about the next evening on WhatsApp. */
export default async function NextEveningButton({ className }: { className?: string }) {
  const waLink = getGreetingWaLink((await getSite()).whatsappNumber);
  if (!waLink) return <Button href="/contact" className={className}>Tell me about the next evening</Button>;
  return (
    <Button
      href={waLink}
      external
      variant="whatsapp"
      className={className}
      aria-label="Tell me about the next evening on WhatsApp (opens in a new tab)"
    >
      <WhatsAppIcon className={styles.whatsappIcon} />
      Tell me about the next evening
    </Button>
  );
}
