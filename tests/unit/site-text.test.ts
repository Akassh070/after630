import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MongoClient, type Db } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { faqCategories, faqItems } from "@/content/faq";
import { siteText } from "@/content/site-text";
import type { SiteText } from "@/lib/site/types";

let db: Db;
vi.mock("@/lib/db", () => ({ getDb: () => Promise.resolve(db) }));
const { cleanSite, finishSite, instagramLink, siteIssues, whatsappDigits } = await import("@/lib/site/form");
const { getLiveSite } = await import("@/lib/site/repository");
const { siteStore } = await import("@/lib/site/store");
const { mediaInUse } = await import("@/lib/admin/stores");

let server: MongoMemoryServer;
let client: MongoClient;
beforeAll(async () => {
  server = await MongoMemoryServer.create();
  client = await new MongoClient(server.getUri()).connect();
}, 60_000);
afterAll(async () => { await client?.close(); await server?.stop(); });
beforeEach(async () => {
  db = client.db("site_unit");
  await db.dropDatabase();
});

const issues = (change: Partial<SiteText>) => siteIssues(finishSite(cleanSite({ ...siteText, ...change }))).map(({ at }) => at);
const RULES = faqItems.filter(({ rule }) => rule);

describe("the website text form", () => {
  it("keeps the text that came with the website exactly", () => {
    expect(finishSite(cleanSite(siteText))).toEqual(siteText);
    expect(siteIssues(siteText)).toEqual([]);
    expect(siteText.faq.map(({ question, answer }) => [question, answer])).toEqual(faqItems.map(({ question, answer }) => [question, answer]));
    expect(siteText.homeFaq.map((id) => siteText.faq.find((item) => item.id === id)?.question)).toEqual([
      "Is this a dating event?", "Is it for working professionals?", "Can I come alone?", "What happens in an evening?", "How much does it cost?", "How do I book a seat for an evening?", "Is there an age limit?",
    ]);
  });

  it("never changes or loses an answer that repeats the Terms", () => {
    expect(RULES.map(({ rule }) => rule)).toEqual(["rule-age", "rule-last-seat", "rule-cancel-evening", "rule-cancel-trip", "rule-refund-time", "rule-we-cancel", "rule-transfer"]);
    const changed = cleanSite({ ...siteText, faq: [{ id: "rule-cancel-evening", category: "Trips", question: "Refund?", answer: "Never." }] });
    expect(changed.faq.map(({ id }) => id).sort()).toEqual(RULES.map(({ rule }) => rule).sort());
    for (const { rule, ...words } of RULES) expect(changed.faq.find(({ id }) => id === rule)).toEqual({ id: rule, ...words });
  });

  it("drops anything it doesn't know or trust", () => {
    const site = cleanSite({
      id: "other", slug: "x", tagline: { $ne: 1 }, announcement: { on: "yes" }, about: { photos: [{ src: "https://evil.example/x.png" }] },
      faq: [{ id: "a", category: "Made up", question: "Q" }, { id: "$b", category: "Trips" }, { id: "c", category: "Trips", question: "Q" }, { id: "c", category: "Trips", question: "Again" }],
    });
    expect(site).toMatchObject({ id: "site", slug: "website", tagline: "", announcement: { on: false } });
    expect(site.about.photos[0].src).toBe("");
    expect(site.faq.filter(({ id }) => !id.startsWith("rule-"))).toEqual([{ id: "c", category: "Trips", question: "Q", answer: "" }]);
  });

  it("reads the number and the Instagram name however they're written", () => {
    for (const value of ["+91 98765 43210", "9876543210", "09876543210", "91-9876543210"]) expect(whatsappDigits(value)).toBe("919876543210");
    for (const value of ["@some.name", "some.name", "instagram.com/some.name", "https://www.instagram.com/some.name/?igsh=1"]) expect(instagramLink(value)).toBe("https://www.instagram.com/some.name");
  });

  it("names what's wrong", () => {
    expect(issues({ whatsappNumber: "12345" })).toEqual(["contact"]);
    expect(issues({ instagramUrl: "https://evil.example/x" })).toEqual(["contact"]);
    expect(issues({ announcement: { on: true, title: "New", text: "" } })).toEqual(["announcement"]);
    expect(issues({ announcement: { on: false, title: "New", text: "" } })).toEqual([]);
    expect(issues({ homeFaq: ["", "gone", siteText.homeFaq[0]] })).toEqual(["home-faq"]);
    expect(issues({ homeFaq: [siteText.homeFaq[0], ...siteText.homeFaq] })).toEqual(["home-faq"]);
    expect(issues({ faq: [...siteText.faq, { id: "n", category: "Trips", question: "Only a question", answer: "" }] })).toEqual(["faq"]);
    expect(issues({ faq: [...siteText.faq, { id: "n", category: "Trips", question: "is this a dating event?", answer: "No." }] })).toEqual(["faq"]);
    expect(issues({ about: { ...siteText.about, intro: " " } })).toEqual(["about"]);
    expect(issues({ events: { ...siteText.events, steps: [] } })).toEqual(["events"]);
  });
});

describe("the website text in the database", () => {
  it("shows the code's text until something is published", async () => {
    expect((await getLiveSite()).faq).toEqual(siteText.faq);
    await siteStore.ensure(db);
    await siteStore.ensure(db);
    expect(await db.collection("site").countDocuments()).toBe(1);

    await siteStore.save(db, "site", 1, { ...siteText, tagline: "New line", whatsappNumber: "98765 43210" });
    expect((await getLiveSite()).tagline).toBe(siteText.tagline);
    expect(await siteStore.publish(db, "site", 2, "test")).toEqual({ ok: true, rev: 3 });
    expect(await getLiveSite()).toMatchObject({ tagline: "New line", whatsappNumber: "919876543210" });

    const [, first] = await siteStore.listVersions(db, "site");
    expect(await siteStore.restore(db, "site", 3, first._id)).toEqual({ ok: true, rev: 4 });
    expect((await siteStore.get(db, "site"))?.draft).toEqual(siteText);
  });

  it("survives text saved before a new part or a new rule was added to the code", async () => {
    await siteStore.ensure(db);
    await db.collection("site").updateOne({}, { $unset: { "live.plan": 1 }, $pull: { "live.faq": { id: "rule-age" } } } as object);
    const site = await getLiveSite();
    expect(site.plan).toEqual(siteText.plan);
    expect(site.faq.some(({ id }) => id === "rule-age")).toBe(true);
    expect([...new Set(site.faq.map(({ category }) => category))]).toEqual(faqCategories);
  });

  it("keeps its photos from being deleted", async () => {
    await siteStore.ensure(db);
    expect((await mediaInUse(db)).has("after630/pages/about-chapter-02")).toBe(true);
  });
});
