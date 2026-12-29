import { createHash } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN_TEST_PASSWORD } from "../../playwright.config";

// One story, told in order: each test continues where the last one stopped.
test.describe.configure({ mode: "serial" });

const TITLE = "Panel Test Evening";
const PAGE = "/events/panel-test-evening";
let page: Page;
test.beforeAll(async ({ browser }) => { page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage(); page.on("dialog", (dialog) => dialog.accept()); });
test.afterAll(async () => { await page.context().close(); });

const saved = () => expect(page.getByText("Saved", { exact: true })).toBeVisible();
const editor = () => page.getByRole("heading", { level: 1, name: TITLE });
async function addLine(group: string, text: string) {
  const list = page.getByRole("group", { name: group, exact: true });
  await list.getByRole("button", { name: /^Add / }).click();
  await list.getByRole("textbox").last().fill(text);
}

test("nothing opens without a login", async ({ request }) => {
  for (const path of ["/admin", "/admin/events", "/admin/events/stories-2", "/admin/photos", "/admin/settings"]) {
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
  await expect(page).toHaveURL("/admin/events");
  const cookie = (await page.context().cookies()).find(({ name }) => name === "a630_admin");
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/admin" });
  await expect(page.getByRole("link", { name: /Strangers & Stories 2.0/ })).toContainText("Completed");

  // The event that came with the website opens in the form too, recap included.
  await page.getByRole("link", { name: /Strangers & Stories 2.0/ }).click();
  await expect(page.getByLabel("How it went")).toHaveValue(/sold out/);
  await expect(page.getByLabel("Photo 18: what does it show?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Published" })).toBeDisabled();
  await page.goBack();
});

test("a new event starts as a draft and says what's missing", async ({ request }) => {
  await page.getByLabel("New event").fill(TITLE);
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(editor()).toBeVisible();
  await expect(page.getByLabel("Link", { exact: true })).toHaveValue("panel-test-evening");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("heading", { name: "Fix this first" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Add venue." })).toBeVisible();
  expect((await request.get(PAGE)).status()).toBe(404);
});

test("fills in the form, uploads a cover, and it survives a reload", async () => {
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

  await page.getByLabel("Date", { exact: true }).fill("2035-03-04");
  await page.getByLabel("Starts at").fill("18:30");
  await page.getByLabel("Ends at").fill("21:30");
  await page.getByLabel("Place", { exact: true }).fill("Test Venue, Ahmedabad");
  await page.getByLabel("Price per person").fill("₹349");
  await page.getByLabel("People in total").fill("30");
  await page.getByLabel("People can pay online").check();
  await page.getByLabel("Seats sold online").fill("12");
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
  await page.reload();
  await expect(page.getByLabel("Starts at")).toHaveValue("18:30");
  await expect(page.getByLabel("Included in the price: line 1")).toHaveValue("Snacks");
  await expect(page.getByLabel("What does it show?")).toHaveValue("A test cover");
});

test("the preview shows the draft while the website doesn't", async ({ request }) => {
  const [preview] = await Promise.all([page.waitForEvent("popup"), page.getByRole("button", { name: "Preview", exact: true }).click()]);
  await expect(preview.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
  await expect(preview.getByText("This isn’t the public page.")).toBeVisible();
  await preview.close();
  expect((await request.get(PAGE)).status()).toBe(404);
  expect(await (await request.get("/")).text()).not.toContain(TITLE);
});

test("publishing changes the website right away, and it can be booked", async ({ browser }) => {
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("button", { name: "Published" })).toBeDisabled();
  const visitor = await browser.newPage();
  await visitor.goto("/");
  await expect(visitor.getByText("Next evening: Sunday, 4 March")).toBeVisible();
  await visitor.goto("/events");
  await expect(visitor.getByRole("heading", { name: TITLE })).toBeVisible();
  for (const path of ["/sitemap.xml", "/llms.txt"]) expect(await (await visitor.request.get(path)).text()).toContain("panel-test-evening");
  await visitor.goto(PAGE);
  await expect(visitor.getByText("12 seats left online.").first()).toBeVisible();
  await visitor.getByRole("link", { name: "Pay online" }).first().click();
  await expect(visitor).toHaveURL(`${PAGE}/book`);
  await expect(visitor.getByText("Ages 18 to 40 only.")).toBeVisible();
  await visitor.close();
});

test("an edit waits for publishing, and a changed link still works", async ({ request }) => {
  await page.getByLabel("Price per person").fill("399");
  await page.getByLabel("Link", { exact: true }).fill("panel-test-renamed");
  await saved();
  await expect(page.getByText("Unpublished changes")).toBeVisible();
  expect(await (await request.get(PAGE)).text()).toContain("₹349");
  await page.getByRole("button", { name: "Publish changes" }).click();
  await expect(page.getByRole("button", { name: "Published" })).toBeDisabled();
  const moved = await request.get(PAGE, { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toContain("/events/panel-test-renamed");
  expect(await (await request.get("/events/panel-test-renamed")).text()).toContain("₹399");
});

test("a second tab can't overwrite newer work", async () => {
  const other = await page.context().newPage();
  await other.goto(page.url());
  await page.getByLabel("People in total").fill("31");
  await saved();
  await other.getByLabel("People in total").fill("99");
  await expect(other.getByText("This event was changed in another tab")).toBeVisible();
  await other.close({ runBeforeUnload: false });
  await page.reload();
  await expect(page.getByLabel("People in total")).toHaveValue("31");
});

test("an earlier version can be put back", async () => {
  await page.getByText("Earlier versions").click();
  await page.getByRole("button", { name: "Use this version" }).last().click();
  await expect(page.getByLabel("Price per person")).toHaveValue("349");
  await expect(page.getByText("Unpublished changes")).toBeVisible();
});

for (const [name, size] of [["phone", { width: 360, height: 740 }], ["laptop", { width: 1280, height: 800 }]] as const) {
  test(`every admin page is accessible and fits on a ${name}`, async () => {
    await page.setViewportSize(size);
    const editorUrl = page.url();
    for (const path of [editorUrl, "/admin/events", "/admin/photos", "/admin/settings"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
      for (const theme of ["light", "dark"]) {
        await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
        expect(violations.map(({ id, nodes }) => `${path} ${theme} ${id}: ${nodes[0].html}`)).toEqual([]);
      }
    }
    await page.goto(editorUrl);
  });
}

test("cancelling shows on the page and stops booking", async ({ request }) => {
  await page.getByRole("button", { name: "Cancel the event" }).click();
  await expect(page.locator("b", { hasText: "Cancelled" })).toBeVisible();
  const html = await (await request.get("/events/panel-test-renamed")).text();
  expect(html).toContain("Cancelled");
  expect(await (await request.get("/api/payments/availability?kind=event&slug=panel-test-renamed")).json()).toEqual({ seatsLeft: null });
  expect(await (await request.get("/")).text()).not.toContain("Next evening: Sunday");
});

test("taking it off the website removes the page", async ({ request }) => {
  await page.getByRole("button", { name: "Take off the website" }).click();
  await expect(page.getByText("Not on the website", { exact: true })).toBeVisible();
  expect((await request.get("/events/panel-test-renamed")).status()).toBe(404);
});

test("a photo in use can't be deleted, and logout ends the session", async () => {
  await page.goto("/admin/photos");
  await page.getByRole("button", { name: /Photo without a description/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("An event uses this")).toBeVisible();
  await page.goto("/admin/settings");
  await expect(page.getByText(`Published "${TITLE}"`).first()).toBeVisible();
  const [session] = (await page.context().cookies()).filter(({ name }) => name === "a630_admin");
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL("/admin/login");
  await page.context().addCookies([session]); // a stolen copy is useless now
  await page.goto("/admin/events");
  await expect(page).toHaveURL("/admin/login");
});
