// Builds the Fitly browser extension for Chrome and Edge (one package) and Firefox.
//   npm run ext          -> extension/dist/{chrome,firefox}/ and extension/packages/*.zip
// The checklist, merge and translation code is bundled from src/lib, so the extension ticks tasks
// exactly as the app does. Bump VERSION for each store upload.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const VERSION = "1.0.0";
const root = path.dirname(new URL(import.meta.url).pathname);
const repo = path.join(root, "..");
const SITES = ["https://fitly.anupammondal.in/*", "https://fitly-virid-phi.vercel.app/*"];

const base = {
  manifest_version: 3,
  name: "Fitly – family health checklist",
  short_name: "Fitly",
  version: VERSION,
  description: "Tick your family's daily Fitly checklist from the toolbar: water, steps, meals, sleep and medicines. Syncs with your Fitly account.",
  homepage_url: "https://fitly.anupammondal.in",
  icons: { 16: "icons/icon-16.png", 32: "icons/icon-32.png", 48: "icons/icon-48.png", 128: "icons/icon-128.png" },
  action: { default_popup: "popup.html", default_title: "Fitly", default_icon: { 16: "icons/icon-16.png", 32: "icons/icon-32.png" } },
  permissions: ["storage", "alarms", "notifications"],
  host_permissions: SITES,
};

const targets = {
  chrome: { ...base, background: { service_worker: "background.js" }, minimum_chrome_version: "116" },
  firefox: {
    ...base,
    background: { scripts: ["background.js"] },
    browser_specific_settings: {
      gecko: {
        id: "fitly@anupammondal.in",
        strict_min_version: "140.0",
        // Firefox's data disclosure: the extension sends your family's health checklist to Fitly.
        data_collection_permissions: { required: ["healthInfo", "personallyIdentifyingInfo"] },
      },
      gecko_android: { strict_min_version: "142.0" },
    },
  },
};

for (const [name, manifest] of Object.entries(targets)) {
  const out = path.join(root, "dist", name);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  await build({
    entryPoints: { popup: path.join(root, "src/popup.ts"), background: path.join(root, "src/background.ts") },
    outdir: out,
    bundle: true,
    format: "iife",
    target: name === "chrome" ? "chrome116" : "firefox140",
    minify: true,
    legalComments: "none",
    alias: { "@": path.join(repo, "src") },
    logLevel: "warning",
  });
  fs.cpSync(path.join(root, "static"), out, { recursive: true });
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
  fs.mkdirSync(path.join(root, "packages"), { recursive: true });
  const zip = path.join(root, "packages", `fitly-${name === "chrome" ? "chrome-edge" : "firefox"}-${VERSION}.zip`);
  fs.rmSync(zip, { force: true });
  execFileSync("zip", ["-qr", "-X", zip, "."], { cwd: out });
  console.log(`${name}: ${path.relative(repo, zip)} (${Math.round(fs.statSync(zip).size / 1024)} KB)`);
}

// Source package for Firefox review (AMO asks for it when code is minified).
const src = path.join(root, "packages", `fitly-extension-source-${VERSION}.zip`);
fs.rmSync(src, { force: true });
execFileSync("git", ["archive", "--format=zip", "-o", src, "HEAD"], { cwd: repo });
console.log(`source: ${path.relative(repo, src)} (${Math.round(fs.statSync(src).size / 1024)} KB)`);
