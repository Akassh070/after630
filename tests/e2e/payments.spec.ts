import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createHmac } from "node:crypto";
import { FAKE_CASHFREE_PORT } from "../../playwright.config";

// Cashfree and the database are both fake here: see payments-backend.mjs.
const FAKE_CASHFREE = `http://localhost:${FAKE_CASHFREE_PORT}`;
const EVENT = "/events/qa-pay-event";
const TRIP_BOOK = "/trips/qa-published-trip/book?departure=dep-1&city=Test+City+A&package=pkg-premium&seats=2";

let person = 0;
test.beforeEach(async ({ page }, testInfo) => {
  // Each test is its own visitor, so together they don't hit the rate limit.
  person = testInfo.workerIndex * 100 + testInfo.parallelIndex + person + 1;
  await page.route("https://sdk.cashfree.com/**", (route) => route.fulfill({
    contentType: "text/javascript",
    body: `window.Cashfree = () => ({ checkout: async ({ paymentSessionId }) => {
      location.href = "${FAKE_CASHFREE}/checkout?session=" + paymentSessionId;
      return {};
    } });`,
  }));
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `test-${testInfo.testId}` });
});

async function fillForm(page: Page, { age = "25", phone = `98${String(Date.now()).slice(-5)}${String(person % 1000).padStart(3, "0")}` } = {}) {
  await page.getByLabel("Full name").first().fill("Asha Patel");
  await page.getByLabel("WhatsApp or mobile number").fill(phone);
  await page.getByLabel(/^Age/).first().fill(age);
  await page.getByLabel("Profession").fill("Designer");
  await page.getByRole("checkbox").check();
}

async function payAs(page: Page, outcome: string) {
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.waitForURL(`${FAKE_CASHFREE}/checkout**`);
  await page.getByRole("link", { name: outcome }).click();
  await page.waitForURL(/\/booking\/a630_[0-9a-f]{32}$/);
}

const heading = (page: Page) => page.getByRole("heading", { level: 1 });

test("an event offers both Pay online and WhatsApp, and a paid booking is confirmed", async ({ page }) => {
  await page.goto(EVENT);
  await expect(page.getByRole("link", { name: "Enquire on WhatsApp" }).first()).toBeVisible();
  await expect(page.getByText(/Ages 18 to 35 only\./).first()).toBeVisible();
  await page.getByRole("link", { name: "Pay online" }).first().click();
  await expect(page).toHaveURL(`${EVENT}/book`);

  await fillForm(page);
  await payAs(page, "success");

  await expect(heading(page)).toHaveText("Your seat is confirmed");
  await expect(page.getByText("₹299")).toBeVisible();
  const code = await page.getByText(/^A630-[2-9A-Z]{7}$/).innerText();
  const href = await page.getByRole("link", { name: "Send booking ID on WhatsApp" }).getAttribute("href");
  expect(new URL(href!).searchParams.get("text")).toContain(code);
  // The address opens the booking, so it must not show who booked.
  await expect(page.locator("main")).not.toContainText("Asha");
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(violations).toEqual([]);
});

test("a trip choice carries over to the form and every traveller is asked for", async ({ page }) => {
  await page.goto("/trips/qa-published-trip");
  const panel = page.getByRole("complementary", { name: "Book this trip" });
  await expect(panel.getByRole("button", { name: "Pay online" })).toBeDisabled();
  await panel.getByRole("radio", { name: /14 March 2027/ }).check();
  await panel.getByLabel("Travel from").selectOption("Test City A");
  await panel.getByLabel("Package").selectOption("pkg-premium");
  await panel.getByRole("button", { name: "Increase traveller count" }).click();
  await panel.getByRole("link", { name: "Pay online" }).click();
  await expect(page).toHaveURL(TRIP_BOOK);

  await fillForm(page);
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(page.getByText("Enter the full name.")).toBeVisible();
  await expect(page.locator("#booking-others-0-name")).toBeFocused();

  await page.locator("#booking-others-0-name").fill("Ravi Shah");
  await page.locator("#booking-others-0-age").fill("30");
  await payAs(page, "success");
  await expect(heading(page)).toHaveText("Your seat is confirmed");
  await expect(page.getByText("14 March 2027")).toBeVisible();
});

test("on a phone nothing floats over the booking result", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/booking/a630_${"0".repeat(32)}`);
  await expect(page.getByRole("link", { name: "Get help on WhatsApp" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Chat with After630 on WhatsApp/ })).toBeHidden();
});

test("ages outside the range and missing details are refused", async ({ page }) => {
  await page.goto(`${EVENT}/book`);
  await expect(page.getByText(/ID shows an age outside 18 to 35, they can’t join and their seat won’t be refunded/)).toBeVisible();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(page.getByText("Enter a 10-digit Indian mobile number.")).toBeVisible();
  await expect(page.getByText("Please accept the terms and refund rule.")).toBeVisible();

  for (const age of ["17", "36"]) {
    await fillForm(page, { age });
    await page.getByRole("button", { name: /^Pay ₹/ }).click();
    await expect(page.getByText("Only ages 18 to 35 can book this.")).toBeVisible();
  }
  await expect(page).toHaveURL(`${EVENT}/book`);
});

test("the server applies the same rules when the form is skipped", async ({ request }) => {
  const post = (form: object) => request.post("/api/payments/create", {
    data: { selection: { kind: "event", slug: "qa-pay-event" }, requestId: crypto.randomUUID(), form },
  });
  const form = { name: "Asha Patel", phone: "9812345678", age: "17", profession: "Designer", terms: true, others: [], priceINR: 1 };
  const young = await post(form);
  expect(young.status()).toBe(400);
  expect((await young.json()).errors).toEqual({ age: "Only ages 18 to 35 can book this." });
  expect((await post({ ...form, age: "25", others: Array(6).fill({ name: "Ravi Shah", age: "25" }) })).status()).toBe(400);
});

test("a failed payment can be tried again on the same booking", async ({ page }) => {
  await page.goto(`${EVENT}/book`);
  await fillForm(page);
  await payAs(page, "failed");
  const booking = page.url();
  await expect(heading(page)).toHaveText("Payment not completed");
  await page.getByRole("button", { name: "Try payment again" }).click();
  await page.waitForURL(`${FAKE_CASHFREE}/checkout**`);
  await page.getByRole("link", { name: "success" }).click();
  await expect(page).toHaveURL(booking);
  await expect(heading(page)).toHaveText("Your seat is confirmed");
});

test("a payment the bank is still checking updates by itself", async ({ page, request }) => {
  await page.goto(`${EVENT}/book`);
  await fillForm(page);
  await payAs(page, "pending");
  await expect(heading(page)).toHaveText("Checking your payment");
  await expect(page.getByRole("button", { name: "Try payment again" })).toHaveCount(0);
  const id = page.url().split("/").pop();
  // The event page must not invite them to pay a second time.
  await page.goto(EVENT);
  await expect(page.getByText(/Your payment is still being checked/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Finish your payment" })).toHaveCount(0);
  await page.getByRole("link", { name: "See your booking" }).click();
  await expect(heading(page)).toHaveText("Checking your payment");
  await request.get(`${FAKE_CASHFREE}/checkout?session=${id}&outcome=success`, { maxRedirects: 0 });
  await expect(heading(page)).toHaveText("Your seat is confirmed", { timeout: 10_000 });
});

test("an unpaid booking that ran out of time offers a new one", async ({ page }) => {
  await page.goto(`${EVENT}/book`);
  await fillForm(page);
  await payAs(page, "expired");
  await expect(heading(page)).toHaveText("This booking has expired");
  await expect(page.getByRole("link", { name: "Book again" })).toHaveAttribute("href", /qa-pay-event/);
});

test("money for a booking we can't confirm is never shown as a seat", async ({ page }) => {
  await page.goto(`${EVENT}/book`);
  await fillForm(page);
  await payAs(page, "wrong");
  await expect(heading(page)).toHaveText("We couldn’t confirm your seat");
  await expect(page.getByRole("link", { name: "Get help on WhatsApp" })).toBeVisible();
});

test("the last seat goes to whoever pays first, and the other payment is refunded", async ({ page, context, request }) => {
  const FULL = "/events/qa-last-seat-event";
  // Two people reach the payment page: an unpaid booking blocks nobody.
  const late = await context.newPage();
  await late.route("https://sdk.cashfree.com/**", (route) => route.fulfill({
    contentType: "text/javascript",
    body: `window.Cashfree = () => ({ checkout: async ({ paymentSessionId }) => { location.href = "${FAKE_CASHFREE}/checkout?session=" + paymentSessionId; return {}; } });`,
  }));
  const slow = await context.newPage();
  await slow.goto(`${FULL}/book`);
  await late.goto(`${FULL}/book`);
  await fillForm(late, { phone: "9811111111" });
  await late.getByRole("button", { name: /^Pay ₹/ }).click();
  await late.waitForURL(`${FAKE_CASHFREE}/checkout**`);

  await page.goto(`${FULL}/book`);
  await expect(page.getByText(/you get a full refund automatically/)).toBeVisible();
  await fillForm(page);
  await payAs(page, "success");
  await expect(heading(page)).toHaveText("Your seat is confirmed");

  // The other one's payment was already on its way.
  await late.getByRole("link", { name: "success" }).click();
  await expect(heading(late)).toHaveText("The seats just sold out");
  await expect(late.getByText(/You’ll get a full refund/)).toBeVisible();
  await expect(late.getByRole("button", { name: "Try payment again" })).toHaveCount(0);
  const id = late.url().split("/").pop()!;
  const order = await (await request.get(`${FAKE_CASHFREE}/pg/orders/${id}/refunds/${id.replace("a630_", "rf_")}`)).json();
  expect(order).toMatchObject({ refund_amount: 299, refund_status: "PENDING" });

  await fillForm(slow, { phone: "9822222222" });
  await slow.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(slow.getByText("All seats are taken right now. Please message us on WhatsApp.")).toBeVisible();

  await page.goto(FULL);
  await expect(page.getByText("All seats are taken. Ask us on WhatsApp.").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Pay online" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Enquire on WhatsApp" }).first()).toBeVisible();
});

test("closing the tab midway doesn't lose the booking", async ({ page }) => {
  await page.goto(`${EVENT}/book`);
  await fillForm(page);
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.waitForURL(`${FAKE_CASHFREE}/checkout**`);
  // Both the event page and the form lead back to it.
  await page.goto(`${EVENT}/book`);
  await expect(page.getByRole("link", { name: "Finish your payment" })).toBeVisible();
  await page.goto(EVENT);
  await page.getByRole("link", { name: "Finish your payment" }).click();
  await page.getByRole("button", { name: "Try payment again" }).click();
  await page.waitForURL(`${FAKE_CASHFREE}/checkout**`);
  await page.getByRole("link", { name: "success" }).click();
  await expect(heading(page)).toHaveText("Your seat is confirmed");
  await page.goto(EVENT);
  await expect(page.getByRole("link", { name: "See your booking" })).toBeVisible();
});

test("with Cashfree not answering, people still see their booking ID and don't pay twice", async ({ page }) => {
  await page.goto(`${EVENT}/book`);
  await fillForm(page);
  await payAs(page, "down");
  await expect(heading(page)).toHaveText("Checking your payment");
  await expect(page.getByText(/^A630-/)).toBeVisible();
  await expect(page.getByText(/Please don’t pay again/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Try payment again" })).toHaveCount(0);
});

test("with our own server not answering, the page offers help and recovers", async ({ page }) => {
  await page.route("**/api/payments/status**", (route) => route.fulfill({ status: 503, body: "" }));
  const id = `a630_${"1".repeat(32)}`;
  await page.goto(`/booking/${id}`);
  await expect(heading(page)).toHaveText("We can’t check your payment right now", { timeout: 10_000 });
  const href = await page.getByRole("link", { name: "Get help on WhatsApp" }).getAttribute("href");
  expect(new URL(href!).searchParams.get("text")).toContain(id);
  await page.unroute("**/api/payments/status**");
  await expect(heading(page)).toHaveText("Booking not found", { timeout: 10_000 });
});

test("the webhook confirms a booking whose customer never came back", async ({ page, request }) => {
  await page.goto(`${EVENT}/book`);
  await fillForm(page);
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.waitForURL(`${FAKE_CASHFREE}/checkout**`);
  const id = new URL(page.url()).searchParams.get("session")!;
  await request.get(`${FAKE_CASHFREE}/checkout?session=${id}&outcome=success`, { maxRedirects: 0 });

  const body = JSON.stringify({ data: { order: { order_id: id } } });
  const send = (secret: string) => request.post("/api/payments/webhook", {
    data: Buffer.from(body),
    headers: {
      "content-type": "application/json",
      "x-webhook-timestamp": "1746427759733",
      "x-webhook-signature": createHmac("sha256", secret).update(`1746427759733${body}`).digest("base64"),
    },
  });
  expect((await send("someone-else")).status()).toBe(401);
  expect((await send("e2e-secret")).status()).toBe(200);
  expect((await send("e2e-secret")).status()).toBe(200);
});

test("booking pages stay out of search, and unknown ones say so", async ({ page, request }) => {
  await page.goto("/booking/a630_00000000000000000000000000000000");
  await expect(heading(page)).toHaveText("Booking not found");
  for (const path of [`${EVENT}/book`, "/booking/a630_00000000000000000000000000000000"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
  expect(await (await request.get("/sitemap.xml")).text()).not.toMatch(/\/book/);
  expect((await request.post("/api/payments/reconcile")).status()).toBe(401);
});

test("the event page opens its photos and keeps the booking card beside the details", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto(EVENT);
  await page.getByRole("button", { name: /^Open photo 1 of/ }).click();
  await expect(page.getByRole("dialog", { name: "Event photo gallery" })).toBeVisible();
  await page.keyboard.press("Escape");

  const card = page.getByRole("complementary", { name: "Book this evening" });
  await page.getByRole("navigation", { name: "Event sections" }).getByRole("link", { name: "Refunds" }).click();
  await expect(page.getByRole("heading", { name: "If you can’t come" })).toBeInViewport();
  await expect(card.getByRole("link", { name: "Pay online" })).toBeInViewport();
  await expect(card.getByRole("link", { name: "Enquire on WhatsApp" })).toBeInViewport();
  await expect(page.getByRole("link", { name: /Chat with After630 on WhatsApp/ })).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(card.getByRole("link", { name: "Pay online" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Pay online" })).toBeInViewport();
});
