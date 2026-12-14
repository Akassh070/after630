import { test, expect } from "@playwright/test";

test("community journey and storytelling game", async ({ page }) => {
  const eventDate = page.locator('main time[datetime="2026-12-27"]');
  const upcomingStatus = page.locator("#upcoming-events").getByText("Coming soon", { exact: true });
  await page.goto("/");
  await expect(eventDate).toHaveText("Sunday, 27 December 2026");
  await expect(upcomingStatus).toHaveCount(0);
  await page.locator("#hero").getByRole("link", { name: /Community/ }).click();
  await expect(eventDate).toHaveText("Sunday, 27 December 2026");
  await expect(upcomingStatus).toHaveCount(0);
  await page.getByRole("link", { name: /View gathering/ }).click();
  await expect(page).toHaveURL(/\/events\/strangers-and-stories-2$/);
  await expect(eventDate).toHaveText("Sunday, 27 December 2026");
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
