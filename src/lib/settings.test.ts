import { describe, expect, it } from "vitest";
import { cleanHandle, formatPhone, maskPhone, normalizePhone } from "./settings";
import { cleanRegion } from "./location";
import { regionLabel } from "./regions";

describe("phone numbers", () => {
  it("accepts the ways people type Indian mobiles", () => {
    for (const v of ["9876543210", "98765 43210", "098765-43210", "+91 98765 43210", "0091 9876543210", "919876543210"]) expect(normalizePhone(v)).toBe("+919876543210");
  });
  it("rejects numbers that can't be Indian mobiles", () => {
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("5876543210")).toBeNull(); // mobiles start with 6-9
    expect(normalizePhone("98765432101")).toBeNull();
  });
  it("uses the chosen country code and length", () => {
    expect(normalizePhone("50 123 4567", "+971")).toBe("+971501234567");
    expect(normalizePhone("+44 7911 123456")).toBe("+447911123456");
    expect(normalizePhone("1234", "+971")).toBeNull();
  });
  it("spaces a saved number for reading", () => {
    expect(formatPhone("+919876543210")).toBe("+91 98765 43210");
    expect(formatPhone(null)).toBe("");
  });
  it("masks all but the last four digits", () => {
    expect(maskPhone("+919876543210")).toBe("+91 ••••• •3210");
    expect(maskPhone(null)).toBe("");
  });
});

describe("social handles", () => {
  it("takes @names, plain names and profile links", () => {
    expect(cleanHandle("instagram", "@asha.fit")).toBe("asha.fit");
    expect(cleanHandle("instagram", "https://www.instagram.com/asha.fit/?hl=en")).toBe("asha.fit");
    expect(cleanHandle("linkedin", "linkedin.com/in/asha-roy")).toBe("asha-roy");
    expect(cleanHandle("x", "https://twitter.com/asha")).toBe("asha");
    expect(cleanHandle("facebook", "https://m.facebook.com/profile.php?id=1000123")).toBe("1000123");
  });
  it("refuses links to other sites and odd text", () => {
    expect(cleanHandle("instagram", "https://evil.example/asha")).toBeNull();
    expect(cleanHandle("youtube", "my channel name")).toBeNull();
    expect(cleanHandle("x", "")).toBeNull();
  });
});

describe("locations", () => {
  it("keeps the filled fields, trims them and checks the PIN code", () => {
    expect(cleanRegion({ country: "India", state: " West Bengal ", district: "Kolkata", block: "", city: "Kolkata", pin: "700001" })).toEqual({ country: "India", state: "West Bengal", district: "Kolkata", city: "Kolkata", pin: "700001" });
    expect(cleanRegion({ country: "India", state: "Delhi", pin: "12345" }).pin).toBeUndefined();
    expect(cleanRegion({ country: "Nepal", state: "Bagmati", pin: "440001" }).pin).toBeUndefined();
  });
  it("shows the district only when it differs from the town", () => {
    expect(regionLabel({ country: "India", state: "Bihar", district: "Gaya", city: "Bodh Gaya" })).toBe("Bodh Gaya, Gaya, Bihar, India");
    expect(regionLabel({ country: "India", state: "West Bengal", district: "Kolkata", city: "Kolkata" })).toBe("Kolkata, West Bengal, India");
  });
});

import { linkAccount, safePhoto, defaultFamily, blankMember } from "./family";
describe("Google photo on profiles", () => {
  it("keeps only Google picture links", () => {
    expect(safePhoto("https://lh3.googleusercontent.com/a/abc=s96-c")).toBeTruthy();
    expect(safePhoto("https://evil.example.com/x.png")).toBeUndefined();
    expect(safePhoto("javascript:alert(1)")).toBeUndefined();
  });
  it("links one profile per account", () => {
    const a = { ...blankMember("self", "2026-01-01"), id: "a" };
    const b = { ...blankMember("spouse", "2026-01-01"), id: "b" };
    let s = { ...defaultFamily(), members: [a, b] };
    s = linkAccount(s, "a", "u1", "https://lh3.googleusercontent.com/a/x=s96-c");
    expect(s.members[0].photo).toContain("googleusercontent");
    s = linkAccount(s, "b", "u1", null);
    expect(s.members[0].account).toBeUndefined();
    expect(s.members[1].account).toBe("u1");
    expect(s.members[1].photo).toBeUndefined();
  });
});

import { SETUP_IDS, SETUP_XP, setupItems, newlyDone } from "./setup";
import { SETUP_STEPS, mergeFamily, badges } from "./family";
describe("setup meter", () => {
  it("matches the badge constants", () => {
    expect(SETUP_IDS.length).toBe(SETUP_STEPS);
    expect(SETUP_XP).toBe(20);
  });
  it("remembers steps once and merges them across phones", () => {
    const a = { ...blankMember("self", "2026-01-01"), id: "a" };
    const s = { ...defaultFamily(), members: [a], region: { country: "India", state: "Bihar" } };
    const items = setupItems(s, { signedIn: true, langChosen: false, pushOn: false });
    expect(newlyDone(s, items).sort()).toEqual(["backup", "place"]);
    const m = mergeFamily({ ...s, setup: ["place"] }, { ...s, setup: ["backup"], savedAt: "2027" });
    expect(m.setup).toEqual(["backup", "place"]);
    const all = { ...s, setup: [...SETUP_IDS] };
    expect(badges(all, "2026-12-12").find((b) => b.id === "all-set")?.earned).toBe(true);
  });
});

describe("photo links survive sync", () => {
  it("keeps a newer link from the other phone even when this copy is newer overall", async () => {
    const { mergeFamily, linkAccount, defaultFamily, blankMember } = await import("./family");
    const base = defaultFamily();
    const a = { ...blankMember("self", "2026-01-01", 0), id: "a", name: "Anupam" };
    const b = { ...blankMember("spouse", "2026-01-01", 1), id: "b", name: "Priya" };
    const fam = { ...base, members: [a, b], savedAt: "2026-01-01T00:00:00Z" };
    const wife = { ...linkAccount(fam, "b", "acc-wife", "https://lh3.googleusercontent.com/x", "2026-02-01T00:00:00Z"), savedAt: "2026-02-01T00:00:00Z" };
    const husband = { ...fam, members: [a, { ...b, weightKg: 60 }], savedAt: "2026-03-01T00:00:00Z" };
    const merged = mergeFamily(husband, wife);
    const pb = merged.members.find((m) => m.id === "b")!;
    expect(pb.account).toBe("acc-wife");
    expect(pb.photo).toContain("googleusercontent");
    expect(pb.weightKg).toBe(60);
    // Unlinking later wins too.
    const un = { ...linkAccount(wife, null, "acc-wife", null, "2026-04-01T00:00:00Z"), savedAt: "2026-04-01T00:00:00Z" };
    expect(mergeFamily(husband, un).members.find((m) => m.id === "b")!.account).toBeUndefined();
  });
  it("matches a joiner to the profile with their first name", async () => {
    const { nameMatch } = await import("./sync");
    const ms = [{ name: "Anupam", account: "x" }, { name: "Priya" }, { name: "Mini" }];
    expect(nameMatch(ms, "Priya Sharma")?.name).toBe("Priya");
    expect(nameMatch(ms, "Anupam M")).toBeUndefined();
    expect(nameMatch([...ms, { name: "priya k" }], "Priya")).toBeUndefined();
  });
});

describe("social links from share or paste", () => {
  it("finds the network and handle in shared text", async () => {
    const { detectSocial } = await import("./settings");
    expect(detectSocial("Check out my profile https://www.instagram.com/priya.s?igsh=abc")).toEqual({ network: "instagram", handle: "priya.s" });
    expect(detectSocial("https://x.com/anupam_m")).toEqual({ network: "x", handle: "anupam_m" });
    expect(detectSocial("https://www.linkedin.com/in/anupam-m-123/")).toEqual({ network: "linkedin", handle: "anupam-m-123" });
    expect(detectSocial("https://www.instagram.com/p/xyz/")).toBeNull();
    expect(detectSocial("hello")).toBeNull();
  });
});
