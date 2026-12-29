import Button from "@/components/ui/Button";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import { siteConfig } from "@/lib/config";
import { getNextTripWaLink } from "@/lib/whatsapp";
import styles from "@/components/events/events.module.css";

/** Opens WhatsApp with a message asking to hear about the next trip. */
export default function NextTripButton() {
  const waLink = getNextTripWaLink(siteConfig.whatsappNumber);
  if (!waLink) return <Button href="/contact">Tell me about the next trip</Button>;
  return (
    <Button href={waLink} external variant="whatsapp" aria-label="Tell me about the next trip on WhatsApp (opens in a new tab)">
      <WhatsAppIcon className={styles.whatsappIcon} />
      Tell me about the next trip
    </Button>
  );
}
