import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
// tests/e2e/payments-backend.mjs: a fake Cashfree and a temporary MongoDB.
const FAKE_CASHFREE_PORT = 3101;
const FAKE_MONGO_PORT = 3102;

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
      env: { FAKE_CASHFREE_PORT: String(FAKE_CASHFREE_PORT), FAKE_MONGO_PORT: String(FAKE_MONGO_PORT) },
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
      },
    },
  ],
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
