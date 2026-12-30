import { createHash } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN_TEST_PASSWORD, FAKE_CASHFREE_PORT } from "../../playwright.config";

// One story, told in order: each test continues where the last one stopped.
test.describe.configure({ mode: "serial" });

const TITLE = "Panel Test Evening";
const PAGE = "/events/panel-test-evening";
let page: Page;
test.beforeAll(async ({ browser }) => { page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage(); page.on("dialog", (dialog) => dialog.accept()); });
test.afterAll(async () => { await page.context().close(); });

const saved = () => expect(page.getByText("Saved", { exact: true })).toBeVisible();
const editor = () => page.getByRole("heading", { level: 1, name: TITLE });
/** Opens one part of a form. */
const part = async (name: string, on = page) => {
  await on.getByRole("navigation", { name: "Parts of the form" }).getByRole("link", { name }).click();
  await expect(on.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
};
const more = () => page.getByText(/^Copy.*(take off the website|put away)$/i).click();
const live = () => expect(page.getByRole("button", { name: "On the website", exact: true })).toBeDisabled();
async function addLine(group: string, text: string) {
  const list = page.getByRole("group", { name: group, exact: true });
  await list.getByRole("button", { name: /^Add / }).click();
  await list.getByRole("textbox").last().fill(text);
}

/** Books one seat on the website, with the fake Cashfree. */
async function payOnline(customer: Page, path: string, name: string, phone: string) {
  await customer.route("https://sdk.cashfree.com/**", (route) => route.fulfill({
    contentType: "text/javascript",
    body: `window.Cashfree = () => ({ checkout: async ({ paymentSessionId }) => { location.href = "http://localhost:${FAKE_CASHFREE_PORT}/checkout?session=" + paymentSessionId; return {}; } });`,
  }));
  await customer.goto(path);
  await customer.getByLabel("Full name").first().fill(name);
  await customer.getByLabel("WhatsApp or mobile number").fill(phone);
  await customer.getByLabel(/^Age/).first().fill("25");
  await customer.getByLabel("Profession").fill("Designer");
  await customer.getByRole("checkbox").check();
  await customer.getByRole("button", { name: /^Pay ₹/ }).click();
  await customer.getByRole("link", { name: "success" }).click();
  await expect(customer.getByRole("heading", { level: 1 })).toHaveText("Your seat is confirmed");
}

test("nothing opens without a login", async ({ request }) => {
  for (const path of ["/admin", "/admin/bookings", "/admin/bookings/new", "/admin/guests", "/admin/interested", "/admin/events", "/admin/events/stories-2", "/admin/trips", "/admin/trips/15-strangers-and-stories", "/admin/website", "/admin/photos", "/admin/settings", "/admin/help"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/admin/login");
  }
  const response = await request.get("/admin/login");
  expect(response.headers()["x-robots-tag"]).toContain("noindex");
  expect(await response.text()).not.toContain("connect.facebook.net");
  expect((await request.get("/preview/made-up-key")).status()).toBe(404);
});

test("logs in with the right password only", async () => {
  await page.goto("/admin/login");
  await page.getByLabel("Name").fill("tester");
  await page.getByLabel("Password").fill("wrong password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("The name or password is wrong.")).toBeVisible();
  await page.getByLabel("Name").fill("tester");
  await page.getByLabel("Password").fill(ADMIN_TEST_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Tester" })).toBeVisible();
  await expect(page.getByRole("link", { name: /15 Strangers & Stories/ })).toContainText("Ready to put on the website");
  await page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Events" }).click();
  const cookie = (await page.context().cookies()).find(({ name }) => name === "a630_admin");
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/admin" });
  await expect(page.getByRole("link", { name: /Strangers & Stories 2.0/ })).toContainText("Completed");

  // The event that came with the website opens in the form too, recap included.
  await page.getByRole("link", { name: /Strangers & Stories 2.0/ }).click();
  await part("Photos after");
  await expect(page.getByLabel("How it went")).toHaveValue(/sold out/);
  await expect(page.getByLabel("Photo 18: what does it show?")).toBeVisible();
  await live();
  await page.goto("/admin/events");
});

test("a new event starts hidden and says what's missing", async ({ request }) => {
  await page.getByLabel("What’s it called?").fill(TITLE);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(editor()).toBeVisible();
  await page.getByText("More options").first().click();
  await expect(page.getByLabel("Web address")).toHaveValue("panel-test-evening");
  await expect(page.getByText(/^\d+ things left to do$/)).toBeVisible();
  await page.getByRole("button", { name: "Put on website" }).click();
  await expect(page.getByRole("heading", { name: "Finish this first" })).toBeVisible();
  // A line in the list opens the part it is about.
  await page.getByRole("link", { name: "Add venue." }).click();
  await expect(page.getByLabel("Place", { exact: true })).toBeVisible();
  expect((await request.get(PAGE)).status()).toBe(404);
});

test("fills in the form, uploads a cover, and it survives a reload", async () => {
  await part("Basics");
  await page.getByLabel("Type of event").fill("Test meetup");
  await page.getByLabel("Short description").fill("A test event made in the admin panel.");
  await page.getByLabel("Longer introduction").fill("Made by a browser test.");

  // Stands in for Cloudinary, with the signature the server checks.
  await page.route("https://api.cloudinary.com/**", async (route) => {
    const publicId = "after630/uploads/e2e";
    const signature = createHash("sha1").update(`public_id=${publicId}&version=7e2e-cloudinary-secret`).digest("hex");
    await route.fulfill({ json: { public_id: publicId, version: 7, signature }, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  await page.getByRole("button", { name: "Choose a photo" }).click();
  const dialog = page.getByRole("dialog", { name: "Choose a photo" });
  await expect(dialog.getByRole("listitem").first()).toBeVisible();
  await dialog.locator("input[data-upload]").setInputFiles("public/brand/after630-og-square.png");
  await dialog.getByRole("button", { name: /Photo without a description/ }).click();
  await expect(dialog).toBeHidden();
  await page.getByLabel("What does it show?").fill("A test cover");

  await page.getByRole("link", { name: "Next: Date & place" }).click();
  await page.getByLabel("Date", { exact: true }).fill("2035-03-04");
  await page.getByLabel("Starts at").fill("18:30");
  await page.getByLabel("Ends at").fill("21:30");
  await page.getByLabel("Place", { exact: true }).fill("Test Venue, Ahmedabad");
  await part("Price & seats");
  await page.getByLabel("Price per person").fill("₹349");
  await page.getByLabel("People in total").fill("30");
  await page.getByLabel("People can pay online").check();
  await page.getByLabel("Seats in total").fill("12");
  await part("The plan");
  await page.getByLabel("What it is, in one sentence").fill("People test an admin panel.");
  const timeline = page.getByRole("group", { name: "Timeline" });
  await timeline.getByRole("button", { name: "Add step" }).click();
  await timeline.getByLabel("step 1: time").fill("6:30 pm");
  await timeline.getByLabel("step 1: title").fill("Arrive");
  await timeline.getByLabel("step 1: details").fill("Say hello.");
  await addLine("Included in the price", "Chai");
  await addLine("Included in the price", "Snacks");
  await addLine("Not included", "Travel");
  await addLine("Good to know", "Come alone.");
  await page.getByRole("button", { name: "Move line 2 up" }).first().click();
  await saved();
  await expect(page.getByText("Ready for the website")).toBeVisible();
  await page.reload();
  // The part that was open is open again.
  await expect(page.getByLabel("Included in the price: line 1")).toHaveValue("Snacks");
  await part("Date & place");
  await expect(page.getByLabel("Starts at")).toHaveValue("18:30");
  await part("Basics");
  await expect(page.getByLabel("What does it show?")).toHaveValue("A test cover");
});

test("the preview shows the draft while the website doesn't", async ({ request }) => {
  const [preview] = await Promise.all([page.waitForEvent("popup"), page.getByRole("button", { name: "See how it looks" }).click()]);
  await expect(preview.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
  await expect(preview.getByText("This isn’t the public page.")).toBeVisible();
  await preview.close();
  expect((await request.get(PAGE)).status()).toBe(404);
  expect(await (await request.get("/")).text()).not.toContain(TITLE);
});

test("publishing changes the website right away, and it can be booked", async ({ browser }) => {
  await page.getByRole("button", { name: "Put on website" }).click();
  await live();
  const visitor = await browser.newPage();
  await visitor.goto("/");
  await expect(visitor.getByText("Next evening: Sunday, 4 March")).toBeVisible();
  await visitor.goto("/events");
  await expect(visitor.getByRole("heading", { name: TITLE })).toBeVisible();
  for (const path of ["/sitemap.xml", "/llms.txt"]) expect(await (await visitor.request.get(path)).text()).toContain("panel-test-evening");
  await visitor.goto(PAGE);
  await expect(visitor.getByText("12 seats left.").first()).toBeVisible();
  await visitor.getByRole("link", { name: "Pay online" }).first().click();
  await expect(visitor).toHaveURL(`${PAGE}/book`);
  await expect(visitor.getByText("Ages 18 to 40 only.")).toBeVisible();
  await visitor.close();
});

test("an edit waits for publishing, and a changed link still works", async ({ request }) => {
  await part("Price & seats");
  await page.getByLabel("Price per person").fill("399");
  await part("Basics");
  await page.getByText("More options").first().click();
  await page.getByLabel("Web address").fill("panel-test-renamed");
  await saved();
  await expect(page.getByText("Changes not on the website yet")).toBeVisible();
  expect(await (await request.get(PAGE)).text()).toContain("₹349");
  await page.getByRole("button", { name: "Update website" }).click();
  await live();
  const moved = await request.get(PAGE, { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toContain("/events/panel-test-renamed");
  expect(await (await request.get("/events/panel-test-renamed")).text()).toContain("₹399");
});

test("a second tab can't overwrite newer work", async () => {
  await part("Price & seats");
  const other = await page.context().newPage();
  await other.goto(page.url());
  await page.getByLabel("People in total").fill("31");
  await saved();
  await other.getByLabel("People in total").fill("99");
  await expect(other.getByText("This was changed in another tab")).toBeVisible();
  await other.close({ runBeforeUnload: false });
  await page.reload();
  await expect(page.getByLabel("People in total")).toHaveValue("31");
});

test("an earlier version can be put back", async () => {
  await more();
  await page.getByText("Go back to an earlier version").click();
  await page.getByRole("button", { name: "Use this version" }).last().click();
  await expect(page.getByLabel("Price per person")).toHaveValue("349");
  await expect(page.getByText("Changes not on the website yet")).toBeVisible();
});

test("taking it off the website removes the page, and it can come back", async ({ request }) => {
  await more();
  await page.getByRole("button", { name: "Take off the website" }).click();
  await expect(page.getByText("Not on the website yet", { exact: true })).toBeVisible();
  expect((await request.get("/events/panel-test-renamed")).status()).toBe(404);
  await page.getByRole("button", { name: "Put on website" }).click();
  await live();
  expect((await request.get("/events/panel-test-renamed")).status()).toBe(200);
});

const ITEM = "event:panel-test-renamed";
let editorUrl = "";
let bookingUrl = "";
let customerUrl = "";

test("an online booking and a WhatsApp booking use the same seats", async ({ browser }) => {
  editorUrl = page.url();
  const customer = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.0.1" } })).newPage();
  await payOnline(customer, "/events/panel-test-renamed/book", "Nisha Joshi", "9876500001");
  customerUrl = customer.url();
  await customer.context().close();

  await page.goto("/admin/bookings");
  await expect(page.getByRole("link", { name: /Nisha Joshi/ })).toContainText("₹349 online");
  await page.getByRole("link", { name: "Add a WhatsApp booking" }).click();
  await page.getByRole("combobox", { name: /^For/ }).selectOption(`${ITEM}|0`);
  await page.getByLabel("Name", { exact: true }).fill("Meera Shah");
  await page.getByLabel("Age", { exact: true }).fill("45");
  await expect(page.getByText("Someone is outside the age limit")).toBeVisible();
  await page.getByLabel("Age", { exact: true }).fill("28");
  await page.getByRole("button", { name: "Add a person" }).click();
  await page.getByLabel("Person 2: name").fill("Ravi Shah");
  await page.getByLabel("Person 2: age").fill("30");
  await page.getByLabel("WhatsApp number").fill("+91 98765 00002");
  await expect(page.getByLabel("Total they paid, in ₹")).toHaveValue("698");
  await page.getByRole("button", { name: "Add booking, 2 seats" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Meera Shah" })).toBeVisible();
  const message = await page.getByRole("link", { name: "Send confirmation" }).getAttribute("href");
  expect(message).toContain("wa.me/919876500002");
  expect(decodeURIComponent(message!)).toContain("Your 2 seats are confirmed");
  bookingUrl = page.url();

  await page.goto(`/admin/bookings?item=${ITEM}`);
  await page.getByText("Keep seats back").click();
  await page.getByLabel("Seats to keep back").fill("4");
  await page.getByLabel("For whom?").fill("The cafe");
  await page.getByRole("button", { name: "Keep back" }).click();
  await expect(page.getByText("4 seats kept back for The cafe")).toBeVisible();
  await expect(page.getByText("7 of 12 seats taken")).toBeVisible();
  expect(await (await page.request.get("/api/payments/availability?kind=event&slug=panel-test-renamed")).json()).toEqual({ seatsLeft: 5 });
  await page.getByLabel("Seats to keep back").fill("6");
  await page.getByRole("button", { name: "Keep back" }).click();
  await expect(page.getByText("Not enough seats are left.")).toBeVisible();
});

test("one person cancels and gets a refund, by the rule", async ({ request }) => {
  await page.goto("/admin/bookings?q=98765%2000001");
  await page.getByRole("link", { name: /Nisha Joshi/ }).click();
  await expect(page.getByRole("button", { name: /^Refund ₹/ })).toBeHidden();
  await page.getByText("Someone isn’t coming").click();
  await page.getByRole("checkbox", { name: "Nisha Joshi" }).check();
  await page.getByRole("button", { name: "Cancel the whole booking" }).click();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Amount to give back")).toHaveValue("349");
  await page.getByLabel("Amount to give back").fill("200");
  await page.getByRole("button", { name: "Refund ₹200" }).click();
  await expect(page.getByText("₹200: on its way")).toBeVisible();
  await expect(page.getByLabel("Amount to give back")).toHaveValue("149");
  expect(await (await request.get("/api/payments/availability?kind=event&slug=panel-test-renamed")).json()).toEqual({ seatsLeft: 6 });
  await page.goto(customerUrl);
  await expect(page.getByRole("heading", { name: "This booking was cancelled" })).toBeVisible();
});

test("the bookings download as a file for Excel, for the owner only", async ({ request }) => {
  const response = await page.request.get(`/admin/bookings/export?item=${ITEM}`);
  expect(response.headers()["content-disposition"]).toContain("attachment");
  expect(await response.text()).toContain('"Meera Shah","9876500002"');
  const stranger = await request.get("/admin/bookings/export", { maxRedirects: 0 });
  expect(stranger.status()).toBe(307);
  expect(await stranger.text()).not.toContain("Meera");
});

test("interested people can be noted and deleted", async () => {
  await page.goto("/admin/interested");
  await page.getByLabel("Name").fill("Kiran");
  await page.getByLabel("WhatsApp number").fill("9876500003");
  await page.getByLabel("Interested in").fill("A mountain trip");
  await page.getByRole("button", { name: "Add to the list" }).click();
  await expect(page.getByText(/98765 00003 · A mountain trip/)).toBeVisible();
  await page.getByRole("button", { name: "Delete Kiran" }).click();
  await expect(page.getByText(/98765 00003/)).toBeHidden();
});

test("a helper ticks off guests and gets nowhere else", async ({ browser }) => {
  await page.goto("/admin/settings");
  await page.getByLabel("Helper’s login name").fill("riya");
  await page.getByLabel("Password for them").fill("helper-password-1");
  await page.getByRole("button", { name: "Add helper" }).click();
  await expect(page.getByText("can log in at /admin")).toBeVisible();

  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  const helper = await context.newPage();
  await helper.goto("/admin/login");
  await helper.getByLabel("Name").fill("riya");
  await helper.getByLabel("Password").fill("helper-password-1");
  await helper.getByRole("button", { name: "Log in" }).click();
  await expect(helper).toHaveURL("/admin/guests");
  for (const path of ["/admin", "/admin/bookings", new URL(bookingUrl).pathname, "/admin/bookings/new", "/admin/interested", "/admin/trips", "/admin/events", new URL(editorUrl).pathname, "/admin/photos", "/admin/settings", "/admin/help", "/admin/bookings/export"]) {
    await helper.goto(path);
    await expect(helper, path).toHaveURL("/admin/guests");
  }
  if (await helper.getByRole("link", { name: new RegExp(TITLE) }).isVisible()) await helper.getByRole("link", { name: new RegExp(TITLE) }).click();
  await expect(helper.getByText("0 of 2 here")).toBeVisible();
  const [html, data] = [await helper.content(), await (await context.request.get(`/admin/guests?item=${ITEM}`, { headers: { RSC: "1" } })).text()];
  for (const secret of ["9876500002", "98765 00002", "698", "a630m_", new URL(bookingUrl).pathname.split("/").pop()!]) {
    expect(html).not.toContain(secret);
    expect(data).not.toContain(secret);
  }
  expect(data).toContain("Meera Shah");
  await helper.getByRole("button", { name: "Meera Shah is here" }).click();
  await expect(helper.getByText("1 of 2 here")).toBeVisible();
  helper.on("dialog", (dialog) => dialog.accept());
  await helper.getByRole("button", { name: "No entry for Ravi Shah" }).click();
  await expect(helper.getByText("No entry", { exact: true })).toBeVisible();
  expect(await helper.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  await page.reload();
  await page.getByRole("button", { name: "Remove riya" }).click();
  await expect(page.getByRole("button", { name: "Remove riya" })).toBeHidden();
  await helper.goto("/admin/guests");
  await expect(helper).toHaveURL("/admin/login");
  await context.close();
});

const TRIP = "/trips/panel-test-trip";
let tripUrl = "";

test("a trip goes from nothing to a paid booking", async ({ browser, request }) => {
  await page.goto("/admin/trips");
  await expect(page.getByRole("link", { name: /15 Strangers & Stories/ })).toContainText("Not finished");
  await page.getByLabel("What’s it called?").fill("Panel Test Trip");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Panel Test Trip" })).toBeVisible();
  tripUrl = page.url();
  await page.getByLabel("Place", { exact: true }).fill("Test Hills, Gujarat");
  await page.getByLabel("Short description").fill("Two days in the test hills.");
  await addLine("Stops", "Test Hills");
  await part("Photos & videos");
  await page.getByRole("button", { name: "Choose photos" }).click();
  const dialog = page.getByRole("dialog", { name: "Choose photos" });
  for (let n = 0; n < 4; n += 1) await dialog.getByRole("button", { name: /himachal|mountain|village|house|trail/i }).nth(n).click();
  await dialog.getByRole("button", { name: "Done, 4 chosen" }).click();
  await part("Dates & prices");
  await page.getByLabel("This trip is").selectOption("published");
  await page.getByLabel("Days", { exact: true }).fill("2");
  await page.getByLabel("Nights", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Put on website" }).click();
  await expect(page.getByRole("link", { name: /Add an open date/ })).toBeVisible();

  await page.getByLabel("There’s an age limit").check();
  await page.getByRole("button", { name: "Add date" }).click();
  await page.getByLabel("First day").fill("2035-05-05");
  await page.getByLabel("Last day").fill("2035-05-06");
  await page.getByLabel("Seats in total").fill("3");
  await page.getByRole("button", { name: "Add city" }).click();
  await page.getByLabel("date 1, city 1: name").fill("Ahmedabad");
  await page.getByLabel("date 1, city 1, package 1: price in ₹").fill("4500");
  await page.getByRole("button", { name: "Copy date 1" }).click();
  await page.getByLabel("First day").nth(1).fill("2035-06-02");
  await saved();
  const [preview] = await Promise.all([page.waitForEvent("popup"), page.getByRole("button", { name: "See how it looks" }).click()]);
  await expect(preview.getByRole("heading", { level: 1, name: "Panel Test Trip" })).toBeVisible();
  await preview.close();
  expect((await request.get(TRIP)).status()).toBe(404);
  await page.getByRole("button", { name: "Put on website" }).click();
  await live();
  expect(await (await request.get("/sitemap.xml")).text()).toContain(TRIP);

  const customer = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.9.0.2" } })).newPage();
  await customer.goto(TRIP);
  const panel = customer.getByRole("complementary", { name: "Book this trip" });
  await panel.getByRole("radio", { name: /5.*May 2035/ }).check();
  await expect(panel.getByText("3 seats left.")).toBeVisible();
  await panel.getByLabel("Travel from").selectOption("Ahmedabad");
  await panel.getByLabel("Package").selectOption({ index: 1 });
  const pay = await panel.getByRole("link", { name: "Pay online" }).getAttribute("href");
  await payOnline(customer, pay!, "Trisha Rao", "9876500004");
  await customer.context().close();
  await page.goto("/admin/bookings?q=Trisha");
  await expect(page.getByRole("link", { name: /Trisha Rao/ })).toContainText("from Ahmedabad · Standard");
});

test("cancelling one date leaves the other open, and the booked one stays in the form", async ({ request }) => {
  await page.goto(tripUrl);
  await page.getByText("More options").first().click();
  await expect(page.getByLabel("Web address")).toBeDisabled();
  await part("Dates & prices");
  await expect(page.getByText("1 seat taken. Someone booked this date")).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove date 1", exact: true })).toBeDisabled();
  await page.getByLabel("This date is").first().selectOption("cancelled");
  await page.getByRole("button", { name: "Update website" }).click();
  await live();
  const html = await (await request.get(TRIP)).text();
  expect(html).toContain("2 June 2035");
  expect(html).not.toContain("5–6 May 2035");
  await page.goto("/admin/bookings");
  await page.locator("#tell").getByRole("link", { name: /Trisha Rao/ }).click();
  await expect(page.getByLabel("Amount to give back")).toHaveValue("4500");
  await page.getByRole("button", { name: "Refund ₹4,500" }).click();
  await expect(page.getByText("₹4,500: on its way")).toBeVisible();
});

test("the website's text: preview first, then on every page, and back again", async ({ request }) => {
  const html = async (path: string) => (await request.get(path)).text();
  await page.goto("/admin/website");
  await live();
  await page.getByLabel("Show it on the homepage").check();
  await page.getByRole("button", { name: "Update website" }).click();
  await expect(page.getByRole("link", { name: "The announcement needs a title and a text, or turn it off." })).toBeVisible();
  await page.getByLabel("Announcement title").fill("A new place this month");
  await page.getByLabel("Announcement text").fill("The address is on the event page.");
  await part("Number & Instagram");
  // The tests set a number on the server, and that one wins.
  await expect(page.getByLabel("WhatsApp number")).toBeDisabled();
  await page.getByLabel("Instagram", { exact: true }).fill("@panel.test");
  await page.getByLabel("Line in the footer").fill("Our new footer line.");
  await part("Our Story page");
  await page.getByLabel("Main title").fill("Our new story title.");

  await part("All FAQs");
  await page.getByText(/^Community Evenings \(/).click();
  const evenings = page.getByRole("group", { name: "Community Evenings", exact: true });
  await evenings.getByRole("button", { name: "Add question" }).click();
  await evenings.getByPlaceholder("Question").last().fill("Is there parking?");
  await evenings.getByPlaceholder("Answer").last().fill("Ask us on WhatsApp.");
  // The age rule repeats the Terms.
  await expect(evenings.getByText("Is there an age limit?")).toBeVisible();
  await expect(evenings.getByRole("button", { name: /^Remove .* question 8$/ })).toBeDisabled();
  await part("Homepage FAQs");
  const home = page.getByRole("group", { name: "Questions on the homepage" });
  await home.getByRole("button", { name: "Add homepage question" }).click();
  await home.getByRole("combobox").last().selectOption("Is there parking?");
  await saved();

  const [preview] = await Promise.all([page.context().waitForEvent("page"), page.getByRole("button", { name: "See how it looks" }).click()]);
  await expect(preview.getByRole("heading", { name: "A new place this month" })).toBeVisible();
  await expect(preview.getByRole("button", { name: "Is there parking?" })).toBeVisible();
  const tabs = preview.getByRole("navigation", { name: "Preview" });
  for (const [name, heading] of [["Community", "Storytelling evenings in Ahmedabad"], ["Our Story", "Our new story title."], ["FAQs", "Before you come"], ["Contact", "Questions? Just ask."]]) {
    await tabs.getByRole("link", { name }).click();
    await expect(preview.getByRole("heading", { level: 1 })).toHaveText(heading);
  }
  await expect(preview.getByRole("heading", { name: "Instagram · @panel.test" })).toBeVisible();
  await preview.close();
  // Someone else's page never shows the draft.
  expect(await html("/")).not.toContain("A new place this month");
  expect(await html("/contact")).not.toContain("@panel.test");

  await page.getByRole("button", { name: "Update website" }).click();
  await live();
  const homepage = await html("/");
  for (const words of ["A new place this month", "Is there parking?", "Our new footer line.", "https://www.instagram.com/panel.test"]) expect(homepage).toContain(words);
  expect(homepage).not.toContain("instagram.com/after630club");
  expect(await html("/faq")).toContain("Is there parking?");
  expect(await html("/about")).toContain("Our new story title.");
  expect(await html("/llms.txt")).toContain("https://www.instagram.com/panel.test");

  await page.getByText("Go back to an earlier version").click();
  await page.getByRole("button", { name: "Use this version" }).last().click();
  await part("Number & Instagram");
  await expect(page.getByLabel("Line in the footer")).toHaveValue("A community built around shared experiences.");
  await page.getByRole("button", { name: "Update website" }).click();
  await live();
  const back = await html("/");
  expect(back).toContain("instagram.com/after630club");
  expect(back).not.toContain("Is there parking?");
});

for (const [name, size] of [["phone", { width: 360, height: 740 }], ["laptop", { width: 1280, height: 800 }]] as const) {
  test(`every admin page is accessible and fits on a ${name}`, async () => {
    test.setTimeout(90_000);
    await page.setViewportSize(size);
    const paths = [editorUrl, "/admin", "/admin/bookings", `/admin/bookings?item=${ITEM}`, bookingUrl, "/admin/bookings/new", `/admin/guests?item=${ITEM}`, "/admin/interested", "/admin/trips", tripUrl, "/admin/events", "/admin/website", "/admin/photos", "/admin/settings", "/admin/help"];
    // Two tabs share the list: every page is checked in both themes.
    const other = await page.context().newPage();
    await other.setViewportSize(size);
    await Promise.all([page, other].map(async (tab) => {
      for (let path = paths.shift(); path; path = paths.shift()) {
        await tab.goto(path);
        await expect(tab.getByRole("heading", { level: 1 })).toBeVisible();
        // Everything that is folded away or in another part of the form counts too.
        await tab.evaluate(() => {
          document.querySelectorAll("details").forEach((box) => { box.open = true; });
          document.querySelectorAll("main section[hidden]").forEach((step) => step.removeAttribute("hidden"));
        });
        expect(await tab.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
        for (const theme of ["light", "dark"]) {
          await tab.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
          const { violations } = await new AxeBuilder({ page: tab }).withTags(["wcag2a", "wcag2aa"]).analyze();
          expect(violations.map(({ id, nodes }) => `${path} ${theme} ${id}: ${nodes[0].html}`)).toEqual([]);
        }
      }
    }));
    await other.close();
    await page.goto(editorUrl);
  });
}

test("the menu on a phone opens, closes and shows where you are", async () => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/admin");
  const menu = page.getByRole("navigation", { name: "Admin" });
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(menu.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Menu" }).click();
  await menu.getByRole("link", { name: "Help" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "How do I…?" })).toBeVisible();
  await expect(menu).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(editorUrl);
});

test("cancelling shows on the page and stops booking", async ({ request }) => {
  await more();
  await page.getByRole("button", { name: "Cancel the event" }).click();
  await expect(page.locator("b", { hasText: "Cancelled" })).toBeVisible();
  const html = await (await request.get("/events/panel-test-renamed")).text();
  expect(html).toContain("Cancelled");
  expect(await (await request.get("/api/payments/availability?kind=event&slug=panel-test-renamed")).json()).toEqual({ seatsLeft: null });
  expect(await (await request.get("/")).text()).not.toContain("Next evening: Sunday");
  await more();
  await page.getByRole("button", { name: "Take off the website" }).click();
  await expect(page.getByText("People have booked, so this can’t just disappear.")).toBeVisible();

  await page.goto("/admin");
  await expect(page.getByRole("region", { name: "New bookings" }).getByRole("link", { name: /Meera Shah/ })).toContainText("2 seats");
  await page.getByRole("link", { name: /Tell people about a change/ }).click();
  await page.locator("#tell").getByRole("link", { name: /Meera Shah/ }).click();
  await expect(page.getByLabel("Amount to give back")).toHaveValue("698");
  expect(decodeURIComponent((await page.getByRole("link", { name: "Open the WhatsApp message" }).getAttribute("href"))!)).toContain("You get all your money back");
  await page.getByRole("button", { name: "I’ve told them" }).click();
  await expect(page.getByRole("heading", { name: "Told them" })).toBeVisible();
  await page.goto("/admin/bookings");
  await expect(page.locator("#tell").getByRole("link", { name: /Meera Shah/ })).toBeHidden();
});

test("a photo in use can't be deleted, and logout ends the session", async () => {
  await page.goto("/admin/photos");
  await page.getByRole("button", { name: /Photo without a description/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("The website uses this")).toBeVisible();
  await page.goto("/admin/settings");
  await page.getByText("Show older changes").click();
  await expect(page.getByText(`Put on the website: "${TITLE}"`).first()).toBeVisible();
  const [session] = (await page.context().cookies()).filter(({ name }) => name === "a630_admin");
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL("/admin/login");
  await page.context().addCookies([session]); // a stolen copy is useless now
  await page.goto("/admin/events");
  await expect(page).toHaveURL("/admin/login");
});
