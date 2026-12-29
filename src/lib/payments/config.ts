import "server-only";
import { siteConfig } from "@/lib/config";

export type PaymentsConfig = {
  mode: "sandbox" | "production";
  apiUrl: string;
  clientId: string;
  clientSecret: string;
  /** Where Cashfree sends the customer back to. */
  baseUrl: string;
};

/** Null when anything is missing, and online payment then stays off. */
export function paymentsConfig(): PaymentsConfig | null {
  const env = (name: string) => process.env[name]?.trim() || "";
  const mode = env("CASHFREE_ENV");
  const clientId = env("CASHFREE_CLIENT_ID");
  const clientSecret = env("CASHFREE_CLIENT_SECRET");
  if ((mode !== "sandbox" && mode !== "production") || !clientId || !clientSecret || !env("MONGODB_URI") || !env("MONGODB_DB")) return null;
  return {
    mode,
    // The override points the browser tests at a fake Cashfree. Never used with live keys.
    apiUrl: mode === "production" ? "https://api.cashfree.com/pg" : env("CASHFREE_API_URL") || "https://sandbox.cashfree.com/pg",
    clientId,
    clientSecret,
    baseUrl: (env("PAYMENTS_BASE_URL") || siteConfig.siteUrl).replace(/\/$/, ""),
  };
}
