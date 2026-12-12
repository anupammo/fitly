import { afterEach, describe, expect, it, vi } from "vitest";
import { tagLink, targetUrl } from "./share";

describe("link sharing", () => {
  afterEach(() => vi.unstubAllGlobals());
  const s = { title: "Fitly", text: "Try Fitly:", url: "https://fitly.app/" };

  it("builds each app's share address with the text and link encoded", () => {
    vi.stubGlobal("navigator", { userAgent: "Android" });
    vi.stubGlobal("document", {});
    expect(targetUrl("whatsapp", s)).toBe("https://wa.me/?text=Try%20Fitly%3A%20https%3A%2F%2Ffitly.app%2F");
    expect(targetUrl("telegram", s)).toContain("t.me/share/url?url=https%3A%2F%2Ffitly.app%2F&text=Try%20Fitly%3A");
    expect(targetUrl("x", s)).toContain("x.com/intent/post?text=");
    expect(targetUrl("linkedin", s)).toContain("share-offsite/?url=");
    expect(targetUrl("email", s)).toMatch(/^mailto:\?subject=Fitly&body=/);
    expect(targetUrl("sms", s)).toMatch(/^sms:\?body=/);
    expect(targetUrl("copy", s)).toBeNull();
  });

  it("uses the iPhone SMS form on Apple touch devices", () => {
    vi.stubGlobal("navigator", { userAgent: "iPhone" });
    vi.stubGlobal("document", { ontouchend: null });
    expect(targetUrl("sms", s)).toMatch(/^sms:&body=/);
  });

  it("tags only Fitly's own links with the channel", () => {
    vi.stubGlobal("window", { location: { origin: "https://fitly.app" } });
    const tagged = new URL(tagLink("https://fitly.app/tools/bmi", "whatsapp", "page"));
    expect(Object.fromEntries(tagged.searchParams)).toEqual({ utm_source: "share", utm_medium: "whatsapp", utm_campaign: "page" });
    expect(tagLink("https://example.com/x", "whatsapp")).toBe("https://example.com/x");
  });
});
