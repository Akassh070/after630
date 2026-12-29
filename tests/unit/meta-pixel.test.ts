import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type FbqLike = { queue: unknown[][]; disablePushState?: boolean };

describe("meta pixel helper", () => {
  beforeEach(() => {
    vi.resetModules();
    (globalThis as unknown as { window: Record<string, unknown> }).window = {};
  });
  afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  it("sends nothing until the pixel is initialised (i.e. no ID configured)", async () => {
    const { trackMetaEvent } = await import("@/lib/meta-pixel");
    trackMetaEvent("PageView");
    expect((globalThis as unknown as { window: { fbq?: unknown } }).window.fbq).toBeUndefined();
  });

  it("queues init then events, in order, before fbevents.js has loaded", async () => {
    const { initMetaPixel, trackMetaEvent } = await import("@/lib/meta-pixel");
    initMetaPixel("1234567890123456");
    initMetaPixel("1234567890123456"); // second init for the same ID is ignored
    trackMetaEvent("PageView");
    trackMetaEvent("Contact", { method: "whatsapp" });
    const fbq = (globalThis as unknown as { window: { fbq: FbqLike } }).window.fbq;
    // Meta's script must not record page changes, clicks or forms by itself.
    expect(fbq.disablePushState).toBe(true);
    expect(fbq.queue).toEqual([
      ["set", "autoConfig", false, "1234567890123456"],
      ["init", "1234567890123456"],
      ["track", "PageView"],
      ["track", "Contact", { method: "whatsapp" }],
    ]);
  });

  it("keeps analytics off booking forms and booking results", async () => {
    const { isPrivatePath } = await import("@/lib/meta-pixel");
    for (const path of ["/booking/a630_1", "/events/an-evening/book", "/trips/a-trip/book"]) expect(isPrivatePath(path)).toBe(true);
    for (const path of ["/", "/events/an-evening", "/trips/a-trip", "/events/book-club"]) expect(isPrivatePath(path)).toBe(false);
  });

  it("classifies contact links", async () => {
    const { contactMethodForHref } = await import("@/lib/meta-pixel");
    expect(contactMethodForHref("https://wa.me/917016617715?text=hi")).toBe("whatsapp");
    expect(contactMethodForHref("mailto:hello@example.com")).toBeNull();
    expect(contactMethodForHref("https://www.instagram.com/after630club")).toBeNull();
    expect(contactMethodForHref("/contact")).toBeNull();
    expect(contactMethodForHref(null)).toBeNull();
  });
});

describe("meta pixel config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses the official pixel ID from site.ts by default", async () => {
    const { siteConfig } = await import("@/lib/config");
    expect(siteConfig.metaPixelId).toBe("991343213555216");
  });

  it("accepts a numeric ID from the env override and rejects junk", async () => {
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "1234567890123456");
    expect((await import("@/lib/config")).siteConfig.metaPixelId).toBe("1234567890123456");
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "<script>");
    expect((await import("@/lib/config")).siteConfig.metaPixelId).toBeNull();
  });
});
