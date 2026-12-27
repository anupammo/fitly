// End-to-end smoke test: a new family's first visit, the way a real person would do it.
// Run against a running build:  npm run build && npm start   then   npm run smoke [-- http://localhost:3000]
// Needs Playwright with Chromium (npx playwright install chromium). Exits 1 on the first failure.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const BASE = (process.argv[2] || process.env.SMOKE_URL || "http://localhost:3000").replace(/\/$/, "");
const steps = [];
const errors = [];
const ok = (name) => (steps.push(name), console.log(`  ✓ ${name}`));

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["Pixel 5"] });
const p = await ctx.newPage();
p.on("pageerror", (e) => errors.push(e.message));
try {
  // 1. First visit: create a profile.
  await p.goto(`${BASE}/today`);
  await p.getByRole("button", { name: "Create my profile" }).click();
  await p.waitForTimeout(1000); // the sheet slides in
  await p.fill("#mf-name", "Asha");
  await p.fill("#mf-year", "1990");
  await p.waitForTimeout(300);
  await p.getByRole("button", { name: "Female", exact: true }).click();
  for (let i = 0; i < 6; i++) {
    if (await p.locator("#checklist").count()) break;
    const submit = p.locator('form button[type="submit"]').last();
    if (!(await submit.isVisible().catch(() => false))) break;
    // Last step: agree to store the health data (required).
    const consent = p.locator("label.consent input[type=checkbox]").first();
    if (await consent.isVisible().catch(() => false)) await consent.check();
    await submit.click();
    await p.waitForTimeout(400);
  }
  await p.waitForSelector("#checklist", { timeout: 15000 });
  ok("new profile created, Today shows the checklist");

  // The welcome tour opens for a new family; skip it like a person would.
  const skip = p.locator(".sheet-backdrop.tour").getByRole("button", { name: "Skip" });
  await skip.waitFor({ timeout: 5000 }).catch(() => {});
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
    ok("welcome tour shown and skipped");
  }
  // A gentle health warning may cover the bottom of the screen; close it if present.
  const close = p.locator(".alert-banner button[aria-label]").first();
  if (await close.isVisible().catch(() => false)) await close.click().catch(() => {});

  // 2. Tick the first task.
  const before = await p.locator(".hero-card b").first().innerText();
  await p.locator("#checklist button").first().click({ timeout: 10000 });
  await p.waitForTimeout(800);
  // A task may open a sheet with its own buttons; tap the main one if so.
  const sheetBtn = p.locator('[role="dialog"] button.btn').first();
  if (await sheetBtn.isVisible().catch(() => false)) {
    await sheetBtn.click();
    await p.waitForTimeout(500);
    await p.keyboard.press("Escape").catch(() => {});
  }
  const stored = await p.evaluate(() => JSON.parse(localStorage.getItem("fitly:family:v1") || "{}"));
  if (!stored.members?.length || !Object.keys(stored.logs ?? {}).length) throw new Error("tick was not saved");
  ok(`first tick saved (progress was ${before})`);

  // 3. Data survives a reload.
  await p.reload();
  await p.waitForSelector("#checklist", { timeout: 15000 });
  ok("data still there after reload");

  // 4. Share page opens with a preview image.
  const share = await p.goto(`${BASE}/s?k=streak&n=3&by=Asha&l=hi`);
  if (share?.status() !== 200) throw new Error(`share page ${share?.status()}`);
  if (!(await p.locator("h1").innerText()).includes("Asha")) throw new Error("share page title wrong");
  const og = await p.request.get(`${BASE}/s/og?k=streak&n=3&by=Asha`);
  if (og.status() !== 200 || !(og.headers()["content-type"] ?? "").includes("image")) throw new Error("share image missing");
  ok("share page (in Hindi) and its preview image");

  // 5. Language switch.
  await p.goto(`${BASE}/settings`);
  await p.locator('[role="radiogroup"] button[lang="hi-IN"]').click();
  await p.waitForFunction(() => document.documentElement.lang === "hi-IN", null, { timeout: 15000 });
  await p.locator('[role="radiogroup"] button[lang="en-IN"]').click();
  ok("switched to Hindi and back");

  // 6. Works offline once loaded.
  await p.goto(`${BASE}/today`);
  await p.waitForTimeout(4000);
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForSelector("#checklist", { timeout: 15000 });
  await ctx.setOffline(false);
  ok("Today opens offline");

  // 7. Health check.
  const h = await p.request.get(`${BASE}/api/health`);
  if (![200, 503].includes(h.status())) throw new Error(`/api/health ${h.status()}`);
  ok(`/api/health answers ${h.status()}${h.status() === 503 ? " (no database here)" : ""}`);

  if (errors.length) throw new Error(`page errors: ${errors.slice(0, 3).join(" | ")}`);
  console.log(`\nSmoke test passed: ${steps.length} steps.`);
} catch (e) {
  console.error(`\n  ✗ ${e.message}\nSmoke test FAILED after ${steps.length} steps.`);
  await p.screenshot({ path: "smoke-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
