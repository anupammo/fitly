import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily, mergeFamily } from "./family";
import { cleanEntry, cleanFiles, saveEntry } from "./medical";
import { fileRef, pendingUploads, withFile, withoutFile } from "./healthFiles";

describe("report files", () => {
  it("keeps only safe file references", () => {
    expect(cleanFiles([{ id: "fabc12345", name: "x", mime: "image/jpeg", size: 1, at: "" }, { id: "../etc", mime: "image/jpeg", size: 1 }, { id: "fabc99999", mime: "text/html", size: 1 }])).toEqual([{ id: "fabc12345", name: "x", mime: "image/jpeg", size: 1, at: "" }]);
    expect(cleanFiles("x")).toBeUndefined();
  });
  it("attaches, syncs, marks uploaded and removes", () => {
    const m = { ...blankMember("self", "2026-12-01"), id: "a", name: "A" };
    const e = cleanEntry({ kind: "test", title: "HbA1c", date: "2026-12-01" }, "2026-12-01T00:00:00Z")!;
    let s = saveEntry({ ...defaultFamily(), members: [m] }, "a", e);
    const ref = fileRef("report.jpg", "image/jpeg", 1000);
    expect(ref.id).toMatch(/^f[a-z0-9]{6,24}$/);
    s = withFile(s, "a", s.members[0].medical!.entries![0], ref);
    expect(pendingUploads(s).map((p) => p.ref.id)).toEqual([ref.id]);
    // Another phone without the file merges and keeps it.
    const other = saveEntry({ ...defaultFamily(), members: [m] }, "a", e);
    const merged = mergeFamily(other, s);
    expect(merged.members[0].medical!.entries![0].files?.[0].id).toBe(ref.id);
    const up = withFile(s, "a", s.members[0].medical!.entries![0], { ...ref, cloud: true });
    expect(pendingUploads(up)).toEqual([]);
    expect(withoutFile(up, "a", up.members[0].medical!.entries![0], ref.id).members[0].medical!.entries![0].files).toEqual([]);
  });
});
