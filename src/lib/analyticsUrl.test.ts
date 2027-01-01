import { describe, expect, it } from "vitest";
import { cleanUrl } from "@/components/SiteAnalytics";

describe("analytics URL cleaning", () => {
  it("drops query strings, hashes and private tokens", () => {
    expect(cleanUrl("https://x.in/s?k=bmi&n=245&by=Asha")).toBe("https://x.in/s");
    expect(cleanUrl("https://x.in/join?c=SECRET#a")).toBe("https://x.in/join");
    expect(cleanUrl("https://x.in/d/AbCdEfGhIjKlMnOpQrStUvWxYz012345")).toBe("https://x.in/d/[link]");
    expect(cleanUrl("https://x.in/health?m=a#vaccines")).toBe("https://x.in/health");
    expect(cleanUrl("not a url")).toBeNull();
  });
});
