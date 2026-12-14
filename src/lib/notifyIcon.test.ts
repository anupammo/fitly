import { describe, expect, it } from "vitest";
import { notifyIcon } from "./notifyIcon";

const k = (tag: string, body?: string) => notifyIcon(tag, body)?.replace(/^\/icons\/notify\/|\.png$/g, "");

describe("notifyIcon", () => {
  it("picks the topic from the reminder id first", () => {
    expect(k("n-water-am")).toBe("water");
    expect(k("w-water2")).toBe("water");
    expect(k("q-sleep")).toBe("sleep");
    expect(k("w-bed")).toBe("sleep");
    expect(k("q-meals")).toBe("meals");
    expect(k("n-lunch")).toBe("meals");
    expect(k("w-meds")).toBe("meds");
    expect(k("q-desk")).toBe("move");
    expect(k("q-move")).toBe("move");
    expect(k("w-fruit")).toBe("fruit");
    expect(k("q-work")).toBe("work");
    expect(k("n-streak")).toBe("checklist");
    expect(k("q-tip", "Humid weather: add salt and lemon to a glass of water")).toBe("tip");
    expect(k("fitly-welcome", "We'll nudge you for water")).toBe("bell");
  });
  it("falls back to the text, then to none", () => {
    expect(k("r-abc123", "Evening walk: 20 minutes")).toBe("move");
    expect(k("fitly-test", "Time for a glass of water!")).toBe("water");
    expect(k("fam-xyz", "Call me when you are free")).toBe("family");
    expect(notifyIcon("r-abc", "Something else")).toBeNull();
  });
});
