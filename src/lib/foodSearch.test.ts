import { describe, expect, it } from "vitest";
import { FOODS } from "@/data/foods";
import { norm, searchFoods } from "./foodSearch";

const top = (q: string, n = 5) => searchFoods(q, FOODS, n).map((f) => f.slug);

describe("food search", () => {
  it("smooths spellings", () => {
    expect(norm("Daal")).toBe(norm("dal"));
    expect(norm("sabji")).toBe(norm("Sabzi"));
  });
  it("finds dal by any spelling", () => {
    expect(top("Daal", 30)).toEqual(expect.arrayContaining(["masoor-dal", "dal-tadka", "moong-dal"]));
    expect(top("masoor daal")[0]).toBe("masoor-dal");
    expect(top("dhal fry")[0]).toBe("dal-fry");
  });
  it("finds sabzi, fry and tea dishes", () => {
    expect(top("aloo fry")[0]).toBe("aloo-fry");
    expect(top("aloo bhaja")[0]).toBe("aloo-fry");
    expect(top("mixed sabji fry")).toContain("mixed-veg-fry");
    expect(top("lemon tea")[0]).toBe("lemon-tea");
    expect(top("lebu cha")).toContain("lemon-tea");
    expect(top("begun")).toContain("begun-bhaja");
  });
  it("searches Hindi and Bengali", () => {
    expect(top("मसूर")).toContain("masoor-dal");
    expect(top("আলু ভাজা")).toContain("aloo-fry");
  });
  it("ignores one letter", () => {
    expect(top("a")).toEqual([]);
  });
});
