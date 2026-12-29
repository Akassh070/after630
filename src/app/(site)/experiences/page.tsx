import { permanentRedirect } from "next/navigation";

export default function ExperiencesPage() {
  permanentRedirect("/events#past-experiences");
}
