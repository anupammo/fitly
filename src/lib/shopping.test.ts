import { describe, expect, it } from "vitest";
import { addShop, clearDone, guessCat, mergeShopping, shopItems, shopText, suggestions, updateShop } from "./shopping";
import { blankMember, defaultFamily, mergeFamily } from "./family";

const T = "2026-12-13T10:00:00.000Z";
describe("shopping list", () => {
  it("guesses sections in three languages", () => {
    expect(guessCat("Palak")).toBe("veg");
    expect(guessCat("आटा")).toBe("grains");
    expect(guessCat("ডিম")).toBe("protein");
    expect(guessCat("soap")).toBe("other");
  });
  it("adds without duplicates and clears ticked items", () => {
    let s = addShop(defaultFamily(), "Eggs", { qty: "12" }, T);
    s = addShop(s, "eggs", { qty: "6" }, T);
    expect(shopItems(s)).toHaveLength(1);
    expect(shopItems(s)[0].qty).toBe("6");
    s = updateShop(s, shopItems(s)[0].id, { done: true }, T);
    s = clearDone(s, T);
    expect(shopItems(s)).toHaveLength(0);
    expect(s.shopping).toHaveLength(1); // tombstone kept for sync
  });
  it("merges two phones: newer edit wins, removals stick", () => {
    const a = addShop(defaultFamily(), "Milk", {}, "2026-12-13T09:00:00.000Z");
    const id = a.shopping![0].id;
    const b = updateShop(a, id, { gone: true }, "2026-12-13T11:00:00.000Z");
    const m = mergeFamily(a, { ...b, savedAt: "2026-12-13T08:00:00.000Z" });
    expect(shopItems(m)).toHaveLength(0);
    expect(mergeShopping([{ id: "x", name: "y", cat: "other", done: true, gone: true, at: "2025-06-01" }], [], new Date("2026-12-13"))).toBeUndefined();
  });
  it("suggests for diet and conditions", () => {
    const veg = { ...blankMember("self", "2026-01-01"), name: "Asha", conditions: ["diabetes" as const] };
    const names = suggestions([veg]).map((x) => x.name);
    expect(names).toContain("Paneer or tofu");
    expect(names).toContain("Oats");
    expect(names).not.toContain("Eggs");
  });
  it("writes WhatsApp text by section", () => {
    const s = addShop(addShop(defaultFamily(), "Atta", { qty: "5 kg" }, T), "Palak", {}, T);
    expect(shopText(shopItems(s), (x) => x, "List")).toBe("List\n\n*Vegetables*\n• Palak\n\n*Grains and atta*\n• Atta – 5 kg");
  });
});
