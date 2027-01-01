// End-to-end test: the packaged Chrome extension against the real Fitly website code.
//   npm i --no-save playwright && npx playwright install chromium
//   npm run build && node extension/e2e.mjs
// Your account and the live site are never touched: the browser is told that fitly.anupammondal.in is
// this computer. Pages come from `next start`; sign-in and the database are replaced by a made-up
// family kept in memory, merged with the app's own code (src/lib/family, familyGuard).
// Needs openssl (Git for Windows includes it). Options: HEADED=1 shows the browser, EXT_DIR=<folder>
// tests an unpacked build instead of the zip. Takes up to 12 minutes (it waits for real reminders).
import { build } from "esbuild";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";

const { chromium } = createRequire(import.meta.url)("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fitly-e2e-"));
const shots = path.join(here, "dist", "e2e");
fs.mkdirSync(shots, { recursive: true });
const HOST = "fitly.anupammondal.in";
const SITE = `https://${HOST}`;
const WEB = 3457, TLS = 8457;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, every = 250) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(every)) { const v = await fn(); if (v) return v; }
  return null;
};
const results = [];
const check = (step, ok, note = "") => { results.push({ step, ok, note }); console.log(`${ok ? "PASS" : "FAIL"}  ${step}${note ? "  - " + note : ""}`); };

// --- The app's own family code ---
await build({
  stdin: { contents: `export * from "@/lib/family"; export { cleanUpload, keepProfiles } from "@/lib/familyGuard";`, resolveDir: repo },
  outfile: path.join(tmp, "lib.mjs"), bundle: true, format: "esm", platform: "node", alias: { "@": path.join(repo, "src") }, logLevel: "error",
});
const lib = await import(pathToFileURL(path.join(tmp, "lib.mjs")).href);
const today = lib.localIso();
const USER = { id: "e2e-user", name: "Test User", email: "test@example.com", emailVerified: true, image: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
const me = { ...lib.blankMember("self", today), id: "e2eself", name: "Test User", account: USER.id };
const ticks = lib.dailyTasks(me, today).filter((t) => t.target === 1);
const water = lib.dailyTasks(me, today).find((t) => t.icon === "water");
const [A, B] = [ticks[0], ticks[1]];
// Task B starts ticked, so step 2 has something to untick. Built-in reminders are off, so only the test one fires.
let db = lib.parseFamily(JSON.stringify({
  ...lib.defaultFamily(), members: [me], activeId: me.id, savedAt: new Date().toISOString(),
  reminders: lib.defaultReminders().map((r) => ({ ...r, enabled: false })), logs: { [today]: { [me.id]: { [B.id]: 1 } } },
}));
const logged = (task) => db.logs[today]?.[me.id]?.[task.id] ?? 0;

// --- Website (next start) behind a local https front that answers sign-in and sync ---
const web = spawn(process.execPath, [path.join(repo, "node_modules/next/dist/bin/next"), "start", "-p", String(WEB)], { cwd: repo, stdio: "ignore" });
const findSsl = ["openssl", "C:\\Program Files\\Git\\usr\\bin\\openssl.exe"].find((x) => { try { execFileSync(x, ["version"], { stdio: "ignore" }); return true; } catch { return false; } });
if (!findSsl) { web.kill(); throw new Error("openssl not found"); }
const key = path.join(tmp, "k.pem"), cert = path.join(tmp, "c.pem");
execFileSync(findSsl, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", `/CN=${HOST}`, "-keyout", key, "-out", cert], { stdio: "ignore" });
const front = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, async (req, res) => {
  const p = new URL(req.url, SITE).pathname;
  const json = (code, body) => res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(body));
  if (p === "/api/auth/get-session")
    return json(200, { user: USER, session: { id: "s", token: "t", userId: USER.id, expiresAt: new Date(Date.now() + 864e5).toISOString(), createdAt: USER.createdAt, updatedAt: USER.updatedAt } });
  if (p === "/api/family") return json(200, { owner: true, people: [] });
  if (p === "/api/sync" && req.method === "GET") return json(200, { data: db, now: Date.now() });
  if (p === "/api/sync" && req.method === "PUT") {
    const parts = []; for await (const c of req) parts.push(c);
    const raw = Buffer.concat(parts);
    const incoming = lib.cleanUpload(JSON.parse(req.headers["x-fitly-gzip"] === "1" ? gunzipSync(raw) : raw).data);
    if (!incoming) return json(400, { error: "Not a Fitly family" });
    db = lib.mergeFamily(lib.keepProfiles(incoming, db, true).upload, db);
    return json(200, { data: db, now: Date.now() });
  }
  if (p.startsWith("/api/")) return json(401, {});
  const up = http.request({ host: "127.0.0.1", port: WEB, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  up.on("error", () => res.writeHead(502).end());
  req.pipe(up);
});
await new Promise((r) => front.listen(TLS, "127.0.0.1", r));

let ctx;
try {
  if (!(await until(() => fetch(`http://127.0.0.1:${WEB}/today`).then((r) => r.ok, () => false), 60000))) throw new Error("next start did not answer: run `npm run build` first");

  // --- Browser with the packaged extension ---
  let dir = process.env.EXT_DIR;
  if (!dir) {
    dir = path.join(tmp, "ext"); fs.mkdirSync(dir);
    const zip = fs.readdirSync(path.join(here, "packages")).filter((f) => /^fitly-chrome-edge-.*\.zip$/.test(f)).sort().at(-1);
    const file = path.join(here, "packages", zip);
    try { execFileSync("unzip", ["-q", file, "-d", dir], { stdio: "ignore" }); } catch { execFileSync("tar", ["-xf", file, "-C", dir]); }
    console.log(`Testing ${zip}\n`);
  }
  ctx = await chromium.launchPersistentContext(path.join(tmp, "profile"), {
    channel: "chromium", headless: !process.env.HEADED, ignoreHTTPSErrors: true, locale: "en-IN", viewport: { width: 1100, height: 800 },
    args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`, `--host-resolver-rules=MAP ${HOST} 127.0.0.1:${TLS}, MAP fitly-virid-phi.vercel.app 127.0.0.1:${TLS}`, "--ignore-certificate-errors", "--no-proxy-server"],
  });
  const sw = () => ctx.serviceWorkers()[0];
  await until(() => sw(), 15000);
  const id = new URL(sw().url()).host;
  const site = ctx.pages()[0];
  const openPopup = async () => {
    const p = await ctx.newPage();
    await p.setViewportSize({ width: 380, height: 600 });
    await p.goto(`chrome-extension://${id}/popup.html`);
    await p.locator(".tasks").waitFor({ timeout: 15000 });
    await p.locator("#status", { hasText: "Synced" }).waitFor({ timeout: 15000 });
    return p;
  };
  const visit = async (url) => {
    await site.bringToFront();
    await site.goto(SITE + url);
    await site.waitForLoadState("networkidle").catch(() => {});
    const skip = site.locator(".sheet-backdrop.tour").getByRole("button", { name: "Skip" });
    if (await skip.waitFor({ timeout: 2500 }).then(() => true, () => false)) await skip.click();
  };
  const box = (t) => site.locator("#checklist").getByRole("checkbox", { name: t.title, exact: true });
  const isOn = async (t) => (await box(t).getAttribute("aria-checked")) === "true";

  // The website signs in and loads the family from the (stand-in) cloud.
  await visit("/today");
  await box(A).waitFor({ timeout: 20000 });
  await until(() => isOn(B), 15000);
  check("0. Start: website shows the family, same ticks as the cloud", !(await isOn(A)) && (await isOn(B)));

  // 1. Popup tick -> website
  let pop = await openPopup();
  await pop.getByRole("button", { name: A.title, exact: true }).click();
  await until(() => logged(A) === 1, 10000);
  await visit("/today");
  check("1. Tick in the popup shows on /today after a reload", !!(await until(() => isOn(A), 10000)), A.title);

  // 2. Website untick -> popup refresh button
  await box(B).click();
  await until(() => logged(B) === 0, 30000);
  await pop.bringToFront();
  const pb = pop.getByRole("button", { name: B.title, exact: true });
  const before = await pb.getAttribute("aria-pressed");
  await pop.locator("#refresh").click();
  const unticked = await until(async () => (await pb.getAttribute("aria-pressed")) === "false", 10000);
  check("2. Untick on /today reaches the popup with the refresh button", before === "true" && !!unticked && logged(B) === 0, B.title);

  // 3. Water + 1
  const w0 = logged(water);
  await pop.getByRole("button", { name: `More: ${water.title}`, exact: true }).click();
  await until(() => logged(water) === w0 + 1, 10000);
  await visit("/today");
  const wtxt = new RegExp(`\\b${w0 + 1} of ${water.target}\\b`);
  check("3. Water + in the popup adds exactly 1 on /today", !!(await until(async () => wtxt.test(await site.locator("#checklist").innerText()), 10000)) && logged(water) === w0 + 1, `${w0} -> ${logged(water)}`);
  await site.screenshot({ path: path.join(shots, "today.png"), fullPage: true });
  await pop.bringToFront(); await pop.screenshot({ path: path.join(shots, "popup-en.png") });
  await pop.close();

  // 4. Reminders
  const row = (label) => site.locator("main li").filter({ has: site.getByRole("checkbox", { name: new RegExp(`^${label} `) , includeHidden: true }) });
  const addReminder = async (label) => {
    await visit("/reminders");
    await site.getByRole("button", { name: "+ Add reminder" }).click();
    await row("Medicine").getByLabel("Reminder text").fill(label);
    const at = lib.hhmmOf((new Date().getHours() * 60 + new Date().getMinutes() + 2) % 1440);
    await row(label).getByLabel("Time").fill(at);
    await until(() => db.reminders.some((r) => r.label === label && r.time === at), 30000);
    return { at, due: new Date(new Date().setHours(...at.split(":").map(Number), 0, 0)).getTime() };
  };
  const shown = (label) => sw().evaluate(async (l) => {
    const all = await chrome.notifications.getAll();
    const c = (await chrome.storage.local.get("cache")).cache;
    const r = c?.data?.reminders.find((x) => x.label === l);
    return Object.keys(all).find((k) => r && k.startsWith(`fitly|${r.id}|`)) ?? null;
  }, label);
  const remove = async (label) => {
    await visit("/reminders");
    await row(label).getByRole("button", { name: "Delete" }).click();
    return until(() => !db.reminders.some((r) => r.label === label), 30000);
  };

  let r = await addReminder("E2E one");
  pop = await openPopup();
  await pop.locator("#remind").check();
  await pop.close();
  console.log(`      (waiting for the ${r.at} reminder)`);
  const nid = await until(() => shown("E2E one"), r.due - Date.now() + 75000, 1000);
  check("4a. Reminder becomes a notification within about a minute", !!nid && Date.now() >= r.due, nid ? `${Math.round((Date.now() - r.due) / 1000)} s after ${r.at}` : "none");
  if (nid) {
    const opened = ctx.waitForEvent("page", { timeout: 10000 }).catch(() => null);
    await sw().evaluate((n) => chrome.notifications.onClicked.dispatch(n), nid);
    const page = await opened;
    await page?.waitForURL(/^https:/, { timeout: 10000 }).catch(() => {});
    check("4b. Clicking it opens Fitly (click event sent by the test)", !!page && page.url().startsWith(SITE), page?.url() ?? "no tab");
    await page?.close();
  }
  check("4c. Test reminder removed", !!(await remove("E2E one")));

  // 4d. The same, with reminders already on and the popup left closed.
  r = await addReminder("E2E two");
  console.log(`      (waiting for the ${r.at} reminder, popup closed)`);
  const late = await until(() => shown("E2E two"), r.due - Date.now() + 6.5 * 60000, 1000);
  check("4d. New website reminder arrives without opening the popup (within about 6 minutes)", !!late, late ? `${Math.round((Date.now() - r.due) / 1000)} s after ${r.at}` : "none");
  await remove("E2E two");

  // 5. Hindi
  pop = await openPopup();
  const en = await pop.locator("#open").innerText();
  await pop.locator("#lang").selectOption("hi");
  await until(async () => (await pop.locator("#open").innerText()) !== en, 5000);
  const parts = await pop.locator("#open, #remind-label, .progress b, .tasks .txt b").allInnerTexts();
  const missed = parts.filter((x) => !/[\u0900-\u097F]/.test(x));
  check("5. Popup changes to Hindi", missed.length === 0, missed.length ? `still English: ${missed.join("; ")}` : `${parts.length} texts checked`);
  await pop.screenshot({ path: path.join(shots, "popup-hi.png") });
  await pop.reload(); await pop.locator(".tasks").waitFor();
  check("5b. Hindi is remembered when the popup is reopened", /[\u0900-\u097F]/.test(await pop.locator("#open").innerText()));
} catch (e) {
  check("Test run", false, e.message);
  await ctx?.pages()[0]?.screenshot({ path: path.join(shots, "error.png") }).catch(() => {});
} finally {
  await ctx?.close().catch(() => {});
  front.closeAllConnections(); front.close(); web.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
}
const bad = results.filter((x) => !x.ok).length;
console.log(`\n${results.length - bad} passed, ${bad} failed. Screenshots: ${shots}`);
process.exit(bad ? 1 : 0);
