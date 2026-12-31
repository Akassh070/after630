import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { cancellationRefundPolicy } from "@/content/legal/cancellation";

export const metadata: Metadata = {
  title: "Cancellation & Refunds",
  description: cancellationRefundPolicy.intro,
  alternates: { canonical: "/cancellation-refunds" },
};

export default function CancellationRefundsPage() {
  return <LegalPage content={cancellationRefundPolicy} />;
}
