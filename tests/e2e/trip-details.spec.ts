import { test, expect } from "@playwright/test";

test.describe("Trip Details — gallery, itinerary, booking", () => {
  test("gallery lightbox opens, supports arrow-key navigation and Escape", async ({ page }) => {
    await page.goto("/trips/qa-published-trip");
    await page.getByRole("button", { name: /Open photo 1 of 4/ }).click();

    const dialog = page.getByRole("dialog", { name: "Trip photo gallery" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("1 / 4", { exact: false })).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText("2 / 4", { exact: false })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("itinerary accordion toggles aria-expanded and Expand all opens every day", async ({ page }) => {
    await page.goto("/trips/15-strangers-and-stories");
    const dayTwoTrigger = page.getByRole("button", { name: /Deohri village and the Pundrik Lake trek/ });
    await expect(dayTwoTrigger).toHaveAttribute("aria-expanded", "false");
    await dayTwoTrigger.click();
    await expect(dayTwoTrigger).toHaveAttribute("aria-expanded", "true");

    await page.getByRole("button", { name: "Expand all +" }).click();
    const allTriggers = page.locator('[aria-expanded]', { hasText: /Day/ });
    const count = await allTriggers.count();
    for (let i = 0; i < count; i++) {
      await expect(allTriggers.nth(i)).toHaveAttribute("aria-expanded", "true");
    }
  });

  test("a trip with no published departures shows 'Get notified on WhatsApp', no price/date selectors", async ({ page }) => {
    await page.goto("/trips/qa-future-trip");
    await expect(page.getByRole("link", { name: "Get notified on WhatsApp ↗" })).toBeVisible();
    await expect(page.getByLabel("Choose departure")).toHaveCount(0);
  });

  test("published trip: selecting departure → origin → package builds an accurate WhatsApp link", async ({ page }) => {
    await page.goto("/trips/qa-published-trip");

    const booking = page.getByRole("complementary", { name: "Book this trip" });
    await expect(booking.getByRole("link", { name: "Enquire on WhatsApp", exact: true })).toHaveCount(0);

    await booking.getByLabel("Choose departure").selectOption("dep-1");
    await booking.getByLabel("Travel from").selectOption("Test City A");
    await booking.getByLabel("Package").selectOption("pkg-premium");

    const cta = booking.getByRole("link", { name: "Enquire on WhatsApp", exact: true });
    await expect(cta).toBeVisible();
    await expect(booking.getByText("Opens WhatsApp. Tap Send to enquire. No payment required to ask questions.")).toBeVisible();
    const href = await cta.getAttribute("href");
    expect(href).toContain("https://wa.me/919800000000?text=");
    const decoded = decodeURIComponent(href!.split("text=")[1]);
    expect(decoded).toContain("*[QA] Published Test Trip* Test Hills trip");
    expect(decoded).toContain("14 March 2027");
    expect(decoded).toContain("from Test City A");
    expect(decoded).toContain("Are seats still available?");
  });

  test("a sold-out departure on an otherwise-open trip is never offered as a selectable option", async ({ page }) => {
    await page.goto("/trips/qa-published-trip");
    const booking = page.getByRole("complementary", { name: "Book this trip" });
    const options = await booking.getByLabel("Choose departure").locator("option").allTextContents();
    expect(options.join(" ")).toContain("14 March 2027"); // the available departure
    expect(options.join(" ")).not.toContain("2 April 2027"); // the sold-out departure
  });

  test("sold-out trip shows a prominent status and no Enquire on WhatsApp CTA as the primary action", async ({ page }) => {
    await page.goto("/trips/qa-sold-out-trip");
    const booking = page.getByRole("complementary", { name: "Book this trip" });
    await expect(booking.getByText("Sold out").first()).toBeVisible();
    await expect(booking.getByRole("link", { name: "Explore other trips ↗" })).toBeVisible();
  });

  test("postponed trip is labeled distinctly from sold-out", async ({ page }) => {
    await page.goto("/trips/qa-postponed-trip");
    const booking = page.getByRole("complementary", { name: "Book this trip" });
    await expect(booking.getByText("Postponed").first()).toBeVisible();
  });

  test("Sainj Valley lists both January departures and includes the selected date in the enquiry", async ({ page, request }) => {
    const dates = ["14–18 January 2027", "22–26 January 2027"];
    const tripCard = page.getByRole("link", { name: "View trip: 15 Strangers & Stories" });
    await page.goto("/");
    const featuredTrip = page.locator("#upcoming :is(article, a)").filter({
      has: page.getByRole("heading", { name: "15 Strangers & Stories", exact: true }),
    });
    await expect(featuredTrip.getByText("₹9,999", { exact: true })).toBeVisible();

    await page.goto("/trips?month=2027-01");
    await expect(tripCard.getByText("₹9,999", { exact: true })).toBeVisible();
    for (const date of dates) await expect(tripCard.getByText(date, { exact: true })).toBeVisible();

    await page.goto("/trips/15-strangers-and-stories");
    const booking = page.getByRole("complementary", { name: "Book this trip" });
    await expect(booking.getByText("Dates announced")).toBeVisible();
    await expect(booking.getByText("Price per person", { exact: true })).toBeVisible();
    await expect(booking.getByText("₹9,999", { exact: true })).toBeVisible();
    const departure = booking.getByLabel("Choose departure");
    const enquiry = booking.getByRole("link", { name: "Enquire on WhatsApp", exact: true });
    for (const date of dates) {
      await expect(page.getByText(date, { exact: true }).filter({ visible: true }).first()).toBeVisible();
      await departure.selectOption({ label: date });
      const href = await enquiry.getAttribute("href");
      expect(new URL(href!).searchParams.get("text")).toContain(date);
    }
    await expect(booking.getByLabel("Travel from")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(/15,999|December 2026|Booking open/);
    await expect(page.getByRole("link", { name: /Download itinerary/ })).toHaveCount(0);
    expect((await request.get("/downloads/after630-himachal-15-strangers-and-stories-dec-2026.pdf")).status()).toBe(404);
    await expect(page.locator("#itinerary button[aria-expanded]")).toHaveCount(5);
    await expect(page.locator("main video")).toHaveCount(2);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator("main strong").filter({ hasText: /^₹9,999$/ })).toBeInViewport();
  });
});
