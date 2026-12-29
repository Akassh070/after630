import "server-only";
import { siteConfig } from "@/lib/config";

export type PaymentsConfig = {
  mode: "sandbox" | "production";
  apiUrl: string;
  clientId: string;
  clientSecret: string;
  mongoUri: string;
  dbName: string;
  /** Where Cashfree sends the customer back to. */
  baseUrl: string;
};

/** Null when anything is missing, and online payment then stays off. */
export function paymentsConfig(): PaymentsConfig | null {
  const env = (name: string) => process.env[name]?.trim() || "";
  const mode = env("CASHFREE_ENV");
  const clientId = env("CASHFREE_CLIENT_ID");
  const clientSecret = env("CASHFREE_CLIENT_SECRET");
  const mongoUri = env("MONGODB_URI");
  const dbName = env("MONGODB_DB");
  if ((mode !== "sandbox" && mode !== "production") || !clientId || !clientSecret || !mongoUri || !dbName) return null;
  return {
    mode,
    // The override points the browser tests at a fake Cashfree. Never used with live keys.
    apiUrl: mode === "production" ? "https://api.cashfree.com/pg" : env("CASHFREE_API_URL") || "https://sandbox.cashfree.com/pg",
    clientId,
    clientSecret,
    mongoUri,
    dbName,
    baseUrl: (env("PAYMENTS_BASE_URL") || siteConfig.siteUrl).replace(/\/$/, ""),
  };
}
