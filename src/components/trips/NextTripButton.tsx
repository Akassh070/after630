import Button from "@/components/ui/Button";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";
import { getSite } from "@/lib/site/repository";
import { getNextTripWaLink } from "@/lib/whatsapp";
import styles from "@/components/events/events.module.css";

/** Opens WhatsApp with a message asking to hear about the next trip. */
export default async function NextTripButton() {
  const waLink = getNextTripWaLink((await getSite()).whatsappNumber);
  if (!waLink) return <Button href="/contact">Tell me about the next trip</Button>;
  return (
    <Button href={waLink} external variant="whatsapp" aria-label="Tell me about the next trip on WhatsApp (opens in a new tab)">
      <WhatsAppIcon className={styles.whatsappIcon} />
      Tell me about the next trip
    </Button>
  );
}
