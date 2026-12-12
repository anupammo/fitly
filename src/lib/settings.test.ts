import { describe, expect, it } from "vitest";
import { cleanHandle, maskPhone, normalizePhone } from "./settings";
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
