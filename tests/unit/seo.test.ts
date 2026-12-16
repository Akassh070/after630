import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { siteConfig } from "@/lib/config";

describe("launch SEO defaults (no env vars set)", () => {
  it("uses the real domain, never localhost", () => {
    expect(siteConfig.siteUrl).toBe("https://after630.club");
    expect(robots().sitemap).toBe("https://after630.club/sitemap.xml");
    for (const entry of sitemap()) expect(entry.url.startsWith("https://after630.club/")).toBe(true);
  });

  it("allows crawling", () => {
    expect(robots().rules).toEqual({ userAgent: "*", allow: "/" });
  });

  it("lists the approved legal pages in the sitemap", () => {
    expect(siteConfig.legalApproved).toBe(true);
    const urls = sitemap().map((e) => e.url);
    for (const legal of ["/privacy", "/terms", "/cancellation-refunds"]) {
      expect(urls).toContain(`https://after630.club${legal}`);
    }
    expect(urls).toContain("https://after630.club/trips");
  });

  it("lists only the live Himachal trip in the public sitemap", () => {
    const tripUrls = sitemap().map(({ url }) => url).filter((url) => url.startsWith("https://after630.club/trips/"));
    expect(tripUrls).toEqual(["https://after630.club/trips/15-strangers-and-stories"]);
  });
});

describe("analytics and structured data", () => {
  it("accepts only real GA4 Measurement IDs", async () => {
    const { readGoogleAnalyticsId } = await import("@/lib/config");
    expect(readGoogleAnalyticsId("G-ABC123XYZ9")).toBe("G-ABC123XYZ9");
    expect(readGoogleAnalyticsId(" g-abc123xyz9 ")).toBe("G-ABC123XYZ9");
    for (const bad of [undefined, "", "UA-12345-1", "G-", "G-abc'); alert(1"]) {
      expect(readGoogleAnalyticsId(bad)).toBeNull();
    }
  });

  it("builds FAQPage and Event schema only from real data", async () => {
    const { eventSchema, faqSchema } = await import("@/lib/structured-data");
    const { publicEvents } = await import("@/lib/events/repository");
    expect(faqSchema([{ question: "Q?", answer: "A." }]).mainEntity[0]).toMatchObject({
      name: "Q?",
      acceptedAnswer: { text: "A." },
    });
    const event = publicEvents[0];
    expect(eventSchema({ ...event, startsAt: undefined })).toBeNull();
    const schema = eventSchema({ ...event, startsAt: "2026-12-27" });
    expect(schema?.location.address.addressCountry).toBe("IN");
    expect(schema?.organizer).toEqual({ "@id": "https://after630.club/#organization" });
  });
});
