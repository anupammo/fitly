import { describe, expect, it } from "vitest";
import { blankMember, defaultFamily } from "./family";
import { BackupError, backupLock, openBackup, packBackup, restoreInto } from "./backup";

const fam = { ...defaultFamily(), members: [{ ...blankMember("self", "2026-12-13", 0), id: "a", name: "Asha" }], savedAt: "2026-12-13T00:00:00Z" };
const key = Buffer.from(new Uint8Array(32).fill(7)).toString("base64");

describe("backup files", () => {
  it("cannot be read without the key and round-trips with it", async () => {
    const text = await packBackup({ family: fam, extras: { "fitly:alerts:v1": "{}" } }, { kind: "account", key });
    expect(text).not.toContain("Asha");
    expect(backupLock(text)).toBe("account");
    const back = await openBackup(text, { kind: "account", key });
    expect(back.family.members[0].name).toBe("Asha");
    expect(back.extras?.["fitly:alerts:v1"]).toBe("{}");
    const other = Buffer.from(new Uint8Array(32).fill(9)).toString("base64");
    await expect(openBackup(text, { kind: "account", key: other })).rejects.toBeInstanceOf(BackupError);
  });
  it("locks with a passphrase when signed out", async () => {
    const text = await packBackup({ family: fam }, { kind: "pass", pass: "mango tree 42" });
    expect(backupLock(text)).toBe("pass");
    await expect(openBackup(text, { kind: "pass", pass: "wrong" })).rejects.toMatchObject({ reason: "wrong-key" });
    expect((await openBackup(text, { kind: "pass", pass: "mango tree 42" })).family.members).toHaveLength(1);
  });
  it("rejects other files and merges on restore", async () => {
    expect(backupLock('{"a":1}')).toBeNull();
    await expect(openBackup("hello", { kind: "pass", pass: "x" })).rejects.toMatchObject({ reason: "not-fitly" });
    const here = { ...fam, members: [{ ...fam.members[0], id: "b", name: "Ravi" }] };
    expect(restoreInto(here, fam).members.map((m) => m.name).sort()).toEqual(["Asha", "Ravi"]);
  });
});
