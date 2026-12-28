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

test("a completed, sold-out gathering: recap, no booking, and the way to the next one", async ({ page }) => {
  await page.goto("/");
  // Nothing upcoming: the homepage invites people to hear about the next one.
  const upcoming = page.locator("#upcoming-events");
  await expect(upcoming.getByRole("heading", { name: "Next gathering coming soon" })).toBeVisible();
  await expect(upcoming.getByRole("link", { name: /Get notified on WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\/919800000000\?text=/);
  await expect(upcoming.getByText("Strangers & Stories 2.0")).toHaveCount(0);

  const last = page.locator("#last-gathering");
  await expect(last.getByRole("heading", { name: "Strangers & Stories 2.0" })).toBeVisible();
  await expect(last.getByText("Sold out", { exact: true })).toBeVisible();
  await expect(last.locator("video")).toHaveCount(1);
  await expect(last.locator("ul img")).toHaveCount(4);
  await last.getByRole("link", { name: /See the photos & video/ }).click();

  await expect(page).toHaveURL(/\/events\/strangers-and-stories-2#recap$/);
  await expect(page.locator('main time[datetime="2026-12-27"]').first()).toHaveText("Sunday, 27 December 2026");
  await expect(page.getByText("Completed", { exact: true })).toBeVisible();
  await expect(page.getByText("Sold out", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Enquire on WhatsApp/ }).and(page.locator("main a"))).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Join the next one" })).toBeVisible();
  await expect(page.locator("#flow li")).toHaveCount(8);
  const pair = page.locator('main [aria-live="polite"]').first();
  const before = await pair.innerText();
  await page.getByRole("button", { name: /Draw another/ }).click();
  await expect(pair).not.toHaveText(before);
  await expect(page.locator("form")).toHaveCount(0);
});

test("the highlight video never autoplays and keeps visible controls", async ({ page }) => {
  await page.goto("/events/strangers-and-stories-2");
  const video = page.locator("#recap video");
  await expect(video).toHaveAttribute("controls", "");
  await expect(video).toHaveAttribute("playsinline", "");
  await expect(video).toHaveAttribute("preload", "none");
  await expect(video).toHaveAttribute("poster", /.+/);
  await expect(video).not.toHaveAttribute("autoplay", /.*/);
  expect(await video.evaluate(v => (v as HTMLVideoElement).paused)).toBe(true);
});

test("the photo gallery opens large, with next/previous, arrow keys and swipe", async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/events/strangers-and-stories-2");
    const tiles = page.locator("#photos").getByRole("button", { name: /^Open photo/ });
    expect(await tiles.count()).toBeGreaterThanOrEqual(16);
    expect(await tiles.count()).toBeLessThanOrEqual(20);
    for (const alt of await page.locator("#photos img").evaluateAll(imgs => imgs.map(i => i.getAttribute("alt")))) {
      expect(alt?.length).toBeGreaterThan(10);
    }
    await expect(page.locator("main img[alt*='route' i]")).toHaveCount(0);

    await tiles.nth(1).click();
    const dialog = page.locator("dialog[open]");
    const counter = dialog.locator('[aria-live="polite"]');
    await expect(counter).toContainText("2 / 18");
    await dialog.getByRole("button", { name: "Next photo" }).click();
    await expect(counter).toContainText("3 / 18");
    await page.keyboard.press("ArrowLeft");
    await expect(counter).toContainText("2 / 18");
    await dialog.locator("img").evaluate(el => {
      const at = (x: number) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 });
      el.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [at(250)], changedTouches: [at(250)] }));
      el.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [at(100)] }));
    });
    await expect(counter).toContainText("3 / 18");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  }
});

test("Past gatherings on /events shows a card for the event", async ({ page }) => {
  await page.goto("/events");
  const past = page.locator("#past-experiences");
  await expect(past.getByText("Past gatherings", { exact: true })).toBeVisible();
  await expect(past.getByRole("heading", { name: "Strangers & Stories 2.0" })).toBeVisible();
  await expect(past.getByRole("link", { name: /See the photos & video/ })).toHaveAttribute("href", "/events/strangers-and-stories-2#recap");
});

test("archive redirect and missing events", async ({ page }) => {
  await page.goto("/experiences");
  await expect(page).toHaveURL(/\/events#past-experiences$/);
  await expect(page.locator("#past-experiences")).toBeInViewport();
  expect((await page.goto("/events/missing"))?.status()).toBe(404);
});

test("the completed event page offers WhatsApp for the next one, not a booking", async ({ page, context }) => {
  await context.route("https://wa.me/**", route => route.fulfill({ body: "WhatsApp test destination" }));

  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/events/strangers-and-stories-2");
    const buttons = page.locator("main").getByRole("link", { name: /^Join the next one/ });
    await expect(buttons).toHaveCount(2);
    await expect(buttons.first()).toBeInViewport({ ratio: 1 });
    const href = await buttons.first().getAttribute("href");
    await expect(buttons.last()).toHaveAttribute("href", href!);

    const [popup] = await Promise.all([page.waitForEvent("popup"), buttons.first().click()]);
    await expect(popup).toHaveURL(/^https:\/\/wa\.me\/919800000000\?text=/);
    // The site's usual WhatsApp chat link, the same one as the floating button.
    expect(new URL(popup.url()).searchParams.get("text")).toBe(
      "Hi After630! I'd like to know more about your upcoming trips and community events.",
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
  await page.locator("#past-experiences").getByRole("link", { name: /See the photos & video/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Strangers & Stories 2.0");
});
