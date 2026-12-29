import { load } from "@cashfreepayments/cashfree-js";

export type Checkout = { paymentSessionId: string; mode: "sandbox" | "production" };

/** Leaves this site for Cashfree's payment page. Rejects if that page can't be opened. */
export async function openCheckout({ paymentSessionId, mode }: Checkout): Promise<void> {
  const cashfree = await load({ mode });
  const result = await cashfree?.checkout({ paymentSessionId, redirectTarget: "_self" });
  if (!cashfree || result?.error) throw new Error("Checkout did not open");
}
