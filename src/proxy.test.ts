import { describe, expect, it, vi } from "vitest";
import { unstable_doesMiddlewareMatch as matches } from "next/experimental/testing/server";
import { OLD_HOSTS } from "./lib/moveSite";

vi.mock("@/lib/auth/server", () => ({ authEnabled: () => false, getAuth: () => null }));
const { config } = await import("./proxy");

const MAIN = "fitly.anupammondal.in";
const runs = (host: string, path: string) => matches({ config, nextConfig: {}, url: `https://${host}${path}`, headers: { host } });

describe("where the proxy runs", () => {
  it("leaves ordinary page visits on the main address alone", () => {
    for (const p of ["/", "/today", "/blog", "/calories/banana", "/account?tab=family", "/icons/x.png", "/sw.js"]) expect(runs(MAIN, p), p).toBe(false);
  });
  it("finishes Google sign-in on any page", () => {
    for (const p of ["/?neon_auth_session_verifier=abc", "/account?a=1&neon_auth_session_verifier=abc"]) expect(runs(MAIN, p), p).toBe(true);
  });
  it("guards every API route on every address", () => {
    for (const h of [MAIN, ...OLD_HOSTS]) for (const p of ["/api/sync", "/api/auth/get-session", "/api/push/tick"]) expect(runs(h, p), h + p).toBe(true);
  });
  it("moves people from the old addresses, and from nowhere that only looks like the main one", () => {
    expect(OLD_HOSTS.length).toBeGreaterThan(0);
    for (const h of [...OLD_HOSTS, "fitlyxanupammondal.in", `${MAIN}.example.com`]) for (const p of ["/", "/today", "/calories/banana"]) expect(runs(h, p), h + p).toBe(true);
    for (const h of OLD_HOSTS) expect(runs(h, "/icons/x.png")).toBe(false);
  });
});

it("the matcher names the same sign-in code as the proxy", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync("src/proxy.ts", "utf8");
  const name = /const VERIFIER = "([^"]+)"/.exec(src)?.[1];
  expect(src).toContain(`key: "${name}"`);
});
