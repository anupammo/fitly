import { describe, expect, it, vi } from "vitest";
vi.mock("./db", () => ({ sql: () => () => [] }));
vi.mock("./webpush", () => ({ getWebPush: () => null, pushEnabled: () => false }));
import { problems } from "./ops";

describe("ops alerts", () => {
  it("alerts on any sync error, but only on bursts of push failures and crashes", () => {
    expect(problems([{ kind: "sync-error", n: 1 }])).toEqual(["sync-error ×1"]);
    expect(problems([{ kind: "push-fail", n: 4 }, { kind: "crash", n: 2 }, { kind: "sync-busy", n: 5 }])).toEqual([]);
    expect(problems([{ kind: "push-fail", n: 5 }, { kind: "crash", n: 3 }])).toEqual(["push-fail ×5", "crash ×3"]);
    expect(problems([{ kind: "other", n: 99 }])).toEqual([]);
  });
});
