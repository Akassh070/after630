import { defineConfig, devices } from "@playwright/test";

/** Another number runs a second set of servers next to this one. */
const PORT = Number(process.env.E2E_PORT ?? 3100);
// tests/e2e/payments-backend.mjs: a fake Cashfree and a temporary MongoDB.
export const FAKE_CASHFREE_PORT = PORT + 1;
const FAKE_MONGO_PORT = PORT + 2;

/** Only for the temporary database of a test run. */
export const ADMIN_TEST_PASSWORD = "only-for-browser-tests";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node tests/e2e/payments-backend.mjs",
      url: `http://localhost:${FAKE_CASHFREE_PORT}`,
      reuseExistingServer: !process.env.CI,
      gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
      env: { FAKE_CASHFREE_PORT: String(FAKE_CASHFREE_PORT), FAKE_MONGO_PORT: String(FAKE_MONGO_PORT), ADMIN_TEST_PASSWORD },
    },
    {
      // The production server, so tests see real redirects, headers and API routes.
      command: `npm run build && npx next start --port ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: {
        AFTER630_TRIP_SOURCE: "qa",
        // Exercise the disabled-pixel case without sending QA traffic to the live account.
        NEXT_PUBLIC_META_PIXEL_ID: "disabled",
        NEXT_PUBLIC_AFTER630_WHATSAPP_NUMBER: "919800000000",
        // These win over .env.local, so a test run never reaches the real Cashfree or database.
        CASHFREE_ENV: "sandbox",
        CASHFREE_API_URL: `http://localhost:${FAKE_CASHFREE_PORT}/pg`,
        CASHFREE_CLIENT_ID: "e2e-id",
        CASHFREE_CLIENT_SECRET: "e2e-secret",
        MONGODB_URI: `mongodb://127.0.0.1:${FAKE_MONGO_PORT}`,
        MONGODB_DB: "after630_e2e",
        PAYMENTS_BASE_URL: `http://localhost:${PORT}`,
        PAYMENTS_CRON_SECRET: "e2e-cron-secret",
        // The browser tests answer in Cloudinary's place.
        CLOUDINARY_CLOUD_NAME: "idavlcrv",
        CLOUDINARY_API_KEY: "e2e-key",
        CLOUDINARY_API_SECRET: "e2e-cloudinary-secret",
      },
    },
  ],
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: "admin.spec.ts" },
    // Publishes events, which changes the homepage: runs once the others are done.
    { name: "admin", use: { ...devices["Desktop Chrome"] }, testMatch: "admin.spec.ts", dependencies: ["chromium"] },
  ],
});
