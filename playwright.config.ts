import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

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
  webServer: {
    // Serve the static export through Cloudflare's local runtime, so tests see the
    // same URL handling, 404 page and _headers as production.
    command: `npm run build && npx wrangler dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      AFTER630_TRIP_SOURCE: "qa",
      // Exercise the disabled-pixel case without sending QA traffic to the live account.
      NEXT_PUBLIC_META_PIXEL_ID: "disabled",
      NEXT_PUBLIC_AFTER630_WHATSAPP_NUMBER: "919800000000",
    },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
