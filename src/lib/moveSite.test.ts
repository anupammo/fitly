// Carrying a browser's saved data from the old address (lib/moveSite.ts, components/app/MoveIn.tsx).
import { describe, expect, it } from "vitest";
import { applyMove } from "@/components/app/MoveIn";
import { blankMember, defaultFamily, STORAGE_KEY } from "./family";
import { movePage, SKIP_KEYS } from "./moveSite";

const today = "2027-01-01";
const store = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};
const fam = (name: string, logs = {}) => {
  const m = { ...blankMember("self", today), name };
  return { ...defaultFamily(), members: [m], activeId: m.id, logs };
};

describe("moving data to the new address", () => {
  it("brings the family and settings into an empty browser", () => {
    const s = store();
    const moved = applyMove({ v: 1, keys: { [STORAGE_KEY]: JSON.stringify(fam("Asha")), "fitly:lang": "bn" } }, s);
    expect(moved).toBe(true);
    expect(JSON.parse(s.m.get(STORAGE_KEY)!).members[0].name).toBe("Asha");
    expect(s.m.get("fitly:lang")).toBe("bn");
  });
  it("merges with a family already here and keeps this browser's settings", () => {
    const here = fam("Asha", { [today]: {} });
    const old = { ...here, logs: { "2026-12-30": { [here.members[0].id]: { water: 5 } } } };
    const s = store({ [STORAGE_KEY]: JSON.stringify(here), "fitly:lang": "hi" });
    applyMove({ v: 1, keys: { [STORAGE_KEY]: JSON.stringify(old), "fitly:lang": "bn" } }, s);
    const got = JSON.parse(s.m.get(STORAGE_KEY)!);
    expect(got.members).toHaveLength(1);
    expect(got.logs["2026-12-30"][here.members[0].id].water).toBe(5);
    expect(s.m.get("fitly:lang")).toBe("hi");
  });
  it("ignores push state, other sites' keys and empty families", () => {
    const s = store();
    const moved = applyMove({ v: 1, keys: { "fitly:push": "on", "other:key": "x", [STORAGE_KEY]: JSON.stringify(defaultFamily()) } }, s);
    expect(moved).toBe(false);
    expect(s.m.size).toBe(0);
    expect(SKIP_KEYS.test("fitly:push-hash")).toBe(true);
  });
  it("builds a moving page that points to the new address only", () => {
    const html = movePage("https://fitly.anupammondal.in");
    expect(html).toContain('"to":"https://fitly.anupammondal.in"');
    expect(html).toContain('<meta name="robots" content="noindex">');
  });
});
