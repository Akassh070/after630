import { test, expect } from "@playwright/test";

test.describe("core navigation", () => {
  test("homepage main action opens WhatsApp about the next evening", async ({ page }) => {
    await page.goto("/");
    const cta = page.locator("#hero").getByRole("link", { name: /Tell me about the next evening/ });
    await expect(cta).toBeInViewport();
    const href = await cta.getAttribute("href");
    expect(new URL(href!).searchParams.get("text")).toContain("next community evening");
  });

  test("the homepage shows the next trip at the top and right after the events", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#hero").getByText(/^Next trip:/)).toBeVisible();
    await expect(page.locator("#hero").getByRole("link", { name: "See the trip" })).toHaveAttribute("href", /^\/trips\//);
    await expect(page.locator("#upcoming-events + #upcoming")).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator("#upcoming img").first()).toBeVisible();
  });

  test("the called-off trip's old link lands on /trips", async ({ page, request }) => {
    const response = await request.get("/trips/15-strangers-and-stories?utm_source=ad", { maxRedirects: 0 });
    expect(response.status()).toBe(307); // temporary: the trip may run later
    await page.goto("/trips/15-strangers-and-stories");
    await expect(page).toHaveURL(/\/trips$/);
  });

  test("a homepage date opens the trip with that date selected and in the enquiry", async ({ page }) => {
    await page.goto("/");
    await page.locator("#upcoming").getByRole("link", { name: /10–14 June 2027/ }).click();
    await expect(page).toHaveURL(/\/trips\/qa-announced-trip\?departure=qa-2027-06-10$/);
    const booking = page.getByRole("complementary", { name: "Book this trip" });
    await expect(booking.getByRole("radio", { name: /10–14 June 2027/ })).toBeChecked();
    const href = await booking.getByRole("link", { name: "Enquire on WhatsApp", exact: true }).getAttribute("href");
    expect(new URL(href!).searchParams.get("text")).toContain("10–14 June 2027");
  });

  test("an unknown ?departure= is ignored", async ({ page }) => {
    await page.goto("/trips/qa-announced-trip?departure=nope");
    await expect(page.getByRole("radio")).toHaveCount(2);
    await expect(page.locator("input[name=departure]:checked")).toHaveCount(0);
  });

  test("trip card navigates to a real detail route, not a modal", async ({ page }) => {
    await page.goto("/trips");
    await page.getByRole("link", { name: "View trip: [QA] Announced Test Trip" }).click();
    await expect(page).toHaveURL(/\/trips\/qa-announced-trip$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "[QA] Announced Test Trip: Three test days",
    );
  });

  test("back navigation from a trip detail restores the listing", async ({ page }) => {
    await page.goto("/trips?category=mountain");
    await page.getByRole("link", { name: "View trip: [QA] Announced Test Trip" }).click();
    await expect(page).toHaveURL(/\/trips\/qa-announced-trip$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/trips\?category=mountain/);
    await expect(page.getByRole("button", { name: "Mountains", exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("unified header appears with the same links across pages", async ({ page }) => {
    for (const path of ["/", "/trips", "/about", "/experiences", "/contact", "/faq"]) {
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "Primary" });
      await expect(nav.getByRole("link", { name: "Community" })).toBeVisible();
      await expect(nav.getByRole("link", { name: "Trips" })).toBeVisible();
    }
  });

  test("the homepage title names After630 once", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Meet New People in Ahmedabad Over Stories | After630");
  });

  test("404 page offers a real way back", async ({ page }) => {
    const response = await page.goto("/this-route-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
    await page.getByRole("link", { name: "Back to home ↗" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("unknown trip slug 404s instead of crashing", async ({ page }) => {
    const response = await page.goto("/trips/not-a-real-trip");
    expect(response?.status()).toBe(404);
  });

  test("retired trip stays unavailable in QA mode", async ({ request }) => {
    const response = await request.get("/trips/jibhi-slow-mountains");
    expect(response.status()).toBe(404);
  });
});
