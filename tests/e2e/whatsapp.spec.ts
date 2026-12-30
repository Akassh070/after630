import { test, expect } from "@playwright/test";

// The Playwright web server sets NEXT_PUBLIC_AFTER630_WHATSAPP_NUMBER to a
// test number (see playwright.config.ts), so links must use that, proving
// the env override works and no real customer chat is triggered by tests.
const WA = /^https:\/\/wa\.me\/919800000000\?text=/;

test.describe("WhatsApp support across the site", () => {
  for (const route of ["/", "/trips", "/about", "/faq", "/contact"]) {
    test(`floating WhatsApp button on ${route}`, async ({ page }) => {
      await page.goto(route);
      const float = page.getByRole("link", { name: /Chat with After630 on WhatsApp/ });
      await expect(float).toBeVisible();
      await expect(float).toHaveAttribute("href", WA);
      await expect(float).toHaveAttribute("target", "_blank");
      await expect(float).toHaveAttribute("rel", /noopener/);
    });
  }

  test("header Enquire on WhatsApp opens WhatsApp with a trips message", async ({ page }) => {
    await page.goto("/");
    const cta = page.getByRole("link", { name: /Enquire on WhatsApp \(opens in a new tab\)/ });
    await expect(cta).toHaveText("Enquire on WhatsApp ↗");
    const href = await cta.getAttribute("href");
    expect(href).toMatch(WA);
    expect(decodeURIComponent(href!.split("text=")[1])).toMatch(/interested in your upcoming trips/);
  });

  test("footer shows the number and Contact page links to WhatsApp", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator("footer").getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", WA);
    await expect(page.getByRole("link", { name: /^WhatsApp ·/ })).toHaveAttribute("href", WA);
  });

  // Cashfree looks for both before it approves the account.
  test("the email and registered business name are in the footer and on the Contact page", async ({ page }) => {
    await page.goto("/contact");
    for (const place of [page.locator("main"), page.locator("footer")]) {
      await expect(place.getByRole("link", { name: /after630community@gmail\.com/ })).toHaveAttribute("href", "mailto:after630community@gmail.com");
      await expect(place.getByText("Registered business name: AFTER 6:30")).toBeVisible();
    }
  });

  test("'Ask on WhatsApp' buttons go to WhatsApp, not /contact", async ({ page }) => {
    await page.goto("/");
    const links = page.getByRole("link", { name: "Ask on WhatsApp ↗" });
    expect(await links.count()).toBeGreaterThan(0);
    for (const href of await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) {
      expect(href).toMatch(WA);
    }
  });

  test("floating button steps aside on phone trip pages (sticky booking bar is there)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/trips/qa-announced-trip");
    await expect(page.getByRole("link", { name: /Chat with After630 on WhatsApp/ })).toBeHidden();
  });

  test("the trip enquiry opens WhatsApp before visitors choose a departure", async ({ page }) => {
    await page.goto("/trips/qa-announced-trip");
    const book = page
      .getByRole("complementary", { name: "Book this trip" })
      .getByRole("link", { name: "Enquire on WhatsApp", exact: true });
    const href = await book.getAttribute("href");
    expect(href).toMatch(WA);
    expect(new URL(href!).searchParams.get("text")).toContain("[QA] Announced Test Trip");
  });

  test("Instagram profile is linked from the footer and the Contact page", async ({ page }) => {
    await page.goto("/contact");
    const ig = "https://www.instagram.com/after630club";
    const footerLink = page.locator("footer").getByRole("link", { name: /@after630club/ });
    await expect(footerLink).toHaveAttribute("href", ig);
    await expect(footerLink).toHaveAttribute("target", "_blank");
    await expect(page.getByRole("link", { name: /^Instagram · @after630club/ })).toHaveAttribute("href", ig);
  });

  test("the Contact form sends by WhatsApp, not by email", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator('form a[href^="mailto:" i], input[type="email"]')).toHaveCount(0);

    // Travel questions only appear for a trip.
    await expect(page.getByLabel("Trip / destination")).toHaveCount(0);
    await page.getByLabel("What can we help you with?").selectOption("A group trip");
    await page.getByLabel("Trip / destination").fill("Himachal");
    const send = page.getByRole("link", { name: "Send on WhatsApp ↗" });
    await expect(send).toHaveAttribute("href", /^https:\/\/wa\.me\/919800000000\?text=.*Himachal/);
    const href = await send.getAttribute("href");
    expect(new URL(href!).searchParams.get("text")).toContain("Trip / destination: Himachal");
  });
});
