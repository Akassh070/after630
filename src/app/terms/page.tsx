import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { termsConditions } from "@/content/legal/terms";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: termsConditions.intro,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalPage content={termsConditions} />;
}
