import { describe, expect, it } from "vitest";
import { doctorCopy, fileIds, hashToken, newLinkId, newToken, LINK_ID, TOKEN, isPreviewBot } from "./doctorLinks";

const member = {
  id: "m1", name: "Papa", birthYear: 1960, sex: "male", heightCm: 170, weightKg: 72, conditions: ["bp"], createdAt: "2026-01-01",
  account: "papa@example.com", photo: "data:image/png;base64,xx", routine: { wake: "06:00" },
  meds: [{ id: "a", name: "Amlodipine", dose: "5 mg", times: ["08:00"], food: "any" }],
  medical: {
    blood: "B+", hide: { blood: true }, updatedAt: "x",
    entries: [
      { id: "e1", kind: "test", date: "2026-11-01", title: "Lipid profile", at: "x", files: [{ id: "fabc12345", name: "a.jpg", mime: "image/jpeg", size: 1, at: "x", cloud: true }, { id: "fzzz99999", name: "b.pdf", mime: "application/pdf", size: 1, at: "x" }] },
    ],
  },
};

describe("doctor links", () => {
  it("keeps only what the summary shows", () => {
    const c = doctorCopy(member, () => true) as unknown as Record<string, unknown>;
    expect(c.name).toBe("Papa");
    expect(c.meds).toHaveLength(1);
    expect(c.account).toBeUndefined();
    expect(c.photo).toBeUndefined();
    expect(c.routine).toBeUndefined();
    expect((c.medical as Record<string, unknown>).hide).toBeUndefined();
  });

  it("includes only report files the server has for this family", () => {
    const c = doctorCopy(member, (id) => id === "fabc12345")!;
    expect(c.medical!.entries![0].files!.map((f) => f.id)).toEqual(["fabc12345"]);
    const none = doctorCopy(member, () => false)!;
    expect(none.medical!.entries![0].files).toBeUndefined();
    expect(fileIds(member)).toEqual(["fabc12345", "fzzz99999"]);
  });

  it("rejects things that are not profiles", () => {
    expect(doctorCopy({ name: "x" }, () => true)).toBeNull();
    expect(doctorCopy("hello", () => true)).toBeNull();
    expect(doctorCopy({ ...member, __proto__: { admin: true } }, () => true)).not.toBeNull();
  });

  it("makes unguessable tokens and stores only their hash", () => {
    const t = newToken();
    expect(TOKEN.test(t)).toBe(true);
    expect(newToken()).not.toBe(t);
    expect(hashToken(t)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(t)).not.toContain(t);
    expect(LINK_ID.test(newLinkId())).toBe(true);
  });

  it("does not count chat link previews as the doctor opening it", () => {
    expect(isPreviewBot("WhatsApp/2.23.20.0")).toBe(true);
    expect(isPreviewBot("facebookexternalhit/1.1")).toBe(true);
    expect(isPreviewBot("Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36")).toBe(false);
  });
});
