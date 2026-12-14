import { test, expect, type Locator } from "@playwright/test";

test("Community uses the site's heading and body typography", async ({ page }) => {
  const typography = (locator: Locator) => locator.evaluate(element => {
    const { fontFamily, fontSize, fontWeight, letterSpacing, lineHeight } = getComputedStyle(element);
    return { fontFamily, fontSize, fontWeight, letterSpacing, lineHeight };
  });

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/about");
    const pageTitle = await typography(page.getByRole("heading", { level: 1 }));
    const sectionTitle = await typography(page.getByRole("heading", { name: "Two ways to meet." }));
    const sectionText = await typography(page.locator("main .sectionText").first());

    await page.goto("/");
    expect(await typography(page.getByRole("heading", { name: "Upcoming community events" }))).toEqual(sectionTitle);

    for (const route of ["/events", "/events/strangers-and-stories-2"]) {
      await page.goto(route);
      expect(await typography(page.getByRole("heading", { level: 1 }))).toEqual(pageTitle);
      expect(await typography(page.getByRole("heading", { level: 2 }).first())).toEqual(sectionTitle);
      expect(await typography(page.locator("main .sectionText").first())).toEqual(sectionText);
    }
  }
});

test("community journey and storytelling game", async ({ page }) => {
  const eventDate = page.locator('main time[datetime="2026-12-27"]');
  const upcomingStatus = page.locator("#upcoming-events").getByText("Coming soon", { exact: true });
  await page.goto("/");
  await expect(eventDate).toHaveText("Sunday, 27 December 2026");
  await expect(page.locator("#upcoming-events").getByText("₹299", { exact: true })).toBeVisible();
  await expect(upcomingStatus).toHaveCount(0);
  await page.locator("#hero").getByRole("link", { name: /Community/ }).click();
  await expect(eventDate).toHaveText("Sunday, 27 December 2026");
  await expect(page.locator("#upcoming-events").getByText("₹299", { exact: true })).toBeVisible();
  await expect(upcomingStatus).toHaveCount(0);
  await page.getByRole("link", { name: /View gathering/ }).click();
  await expect(page).toHaveURL(/\/events\/strangers-and-stories-2$/);
  await expect(eventDate).toHaveText("Sunday, 27 December 2026");
  await expect(page.locator("main").getByText("₹299", { exact: true })).toBeVisible();
  await expect(page.getByText("Coming soon", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Registration updates" })).toBeVisible();
  await expect(page.locator("#flow li")).toHaveCount(7);
  const pair = page.locator('main [aria-live="polite"]');
  const before = await pair.innerText();
  await page.getByRole("button", { name: /Draw another/ }).click();
  await expect(pair).not.toHaveText(before);
  await expect(page.locator("form")).toHaveCount(0);
});

test("archive redirect and missing events", async ({ page }) => {
  await page.goto("/experiences");
  await expect(page).toHaveURL(/\/events#past-experiences$/);
  await expect(page.locator("#past-experiences")).toBeInViewport();
  expect((await page.goto("/events/missing"))?.status()).toBe(404);
});

test("the event landing page opens WhatsApp with an event-specific enquiry", async ({ page, context }) => {
  await context.route("https://wa.me/**", route => route.fulfill({ body: "WhatsApp test destination" }));

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/events/strangers-and-stories-2");
    const buttons = page.locator("main").getByRole("link", { name: /^Enquire on WhatsApp/ });
    await expect(buttons).toHaveCount(2);
    await expect(buttons.first()).toBeInViewport({ ratio: 1 });
    const href = await buttons.first().getAttribute("href");
    await expect(buttons.last()).toHaveAttribute("href", href!);

    const [popup] = await Promise.all([page.waitForEvent("popup"), buttons.first().click()]);
    await expect(popup).toHaveURL(/^https:\/\/wa\.me\/919800000000\?text=/);
    expect(new URL(popup.url()).searchParams.get("text")).toBe(
      "Hi After630! I'm interested in *Strangers & Stories 2.0*. Could you share availability and how to join?",
    );
    await popup.close();
  }
});

test("mobile menu and dark theme carry through to event details", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation menu" }).click();
  const menu = page.getByRole("navigation", { name: "Mobile navigation" });
  await menu.getByRole("button", { name: /dark mode/i }).click();
  await menu.getByRole("link", { name: "Community & Events" }).click();
  await expect(menu).toBeHidden();
  await page.getByRole("link", { name: /View gathering/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Strangers & Stories 2.0");
});
