// @cashfreepayments/cashfree-js ships no types. Only what we use.
declare module "@cashfreepayments/cashfree-js" {
  export type CashfreeCheckout = {
    checkout(options: { paymentSessionId: string; redirectTarget?: "_self" | "_blank" | "_top" | "_modal" }): Promise<{
      error?: { message?: string };
      redirect?: boolean;
    }>;
  };
  export function load(options: { mode: "sandbox" | "production" }): Promise<CashfreeCheckout | null>;
}
