// Food values check against IFCT 2017, in two steps.
//   node scripts/food-check.mjs export   writes docs/handoff/food-check.csv (one row per food)
//   node scripts/food-check.mjs apply    reads the filled-in CSV back: for every row with
//        checked = yes it updates the values in src/data/foods.ts (from the per-100 g IFCT columns
//        and the serving weight) and lists the food in src/data/verified.ts.
// Blank IFCT cells keep the app's current value. Run `npm run check` afterwards.
import fs from "node:fs";

const FOODS = "src/data/foods.ts", VER = "src/data/verified.ts", CSV = "docs/handoff/food-check.csv";
const COLS = ["slug", "name", "hindi", "category", "serving", "grams", "kcal", "protein_g", "carbs_g", "fat_g", "fiber_g", "diet",
  "app_kcal_per_100g", "app_protein_per_100g", "app_carbs_per_100g", "app_fat_per_100g", "app_fiber_per_100g",
  "checked", "ifct_code", "serving_grams", "ifct_kcal_per_100g", "ifct_protein_per_100g", "ifct_carbs_per_100g", "ifct_fat_per_100g", "ifct_fiber_per_100g", "reviewer", "notes"];
const ROW = /^(\s*)(\["[^"]+",.*\]),\s*$/;

const src = fs.readFileSync(FOODS, "utf8");
const rows = src.split("\n").map((line, i) => { const m = ROW.exec(line); return m ? { i, indent: m[1], row: JSON.parse(m[2]) } : null; }).filter(Boolean);
const q = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const r1 = (n) => Math.round(n * 10) / 10;

function parseCsv(text) {
  const out = []; let row = [], cell = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') inQ = false; else cell += c; }
    else if (c === '"') inQ = true; else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); out.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  return out.filter((r) => r.some((x) => x.trim()));
}

const mode = process.argv[2];
if (mode === "export") {
  const lines = [COLS.join(",")];
  for (const { row } of rows) {
    const [slug, name, hindi, category, serving, grams, kcal, protein, carbs, fat, fiber, diet] = row;
    const k = 100 / grams;
    lines.push([slug, name, hindi, category, serving, grams, kcal, protein, carbs, fat, fiber, diet,
      Math.round(kcal * k), r1(protein * k), r1(carbs * k), r1(fat * k), r1(fiber * k), "", "", "", "", "", "", "", "", "", ""].map(q).join(","));
  }
  fs.writeFileSync(CSV, "\uFEFF" + lines.join("\n") + "\n");
  console.log(`Wrote ${rows.length} foods to ${CSV}`);
} else if (mode === "apply") {
  const [head, ...body] = parseCsv(fs.readFileSync(CSV, "utf8").replace(/^\uFEFF/, ""));
  const col = Object.fromEntries(head.map((h, i) => [h.trim(), i]));
  const lines = src.split("\n");
  const ver = {};
  let changed = 0;
  const today = new Date().toISOString().slice(0, 10);
  for (const cells of body) {
    const get = (k) => (cells[col[k]] ?? "").trim();
    if (!/^y(es)?$/i.test(get("checked"))) continue;
    const hit = rows.find((r) => r.row[0] === get("slug"));
    if (!hit) { console.warn(`Unknown food: ${get("slug")}`); continue; }
    const row = [...hit.row];
    const grams = Number(get("serving_grams")) || row[5];
    const per = (k, idx, round) => { const v = get(k); return v === "" ? (grams === row[5] ? row[idx] : round(row[idx] * grams / row[5])) : round((Number(v) * grams) / 100); };
    const next = [row[0], row[1], row[2], row[3], row[4], grams, per("ifct_kcal_per_100g", 6, Math.round), per("ifct_protein_per_100g", 7, r1), per("ifct_carbs_per_100g", 8, r1), per("ifct_fat_per_100g", 9, r1), per("ifct_fiber_per_100g", 10, r1), row[11]];
    if (next.some((v, i) => Number.isNaN(v) && i > 4)) { console.warn(`Bad number for ${row[0]}, skipped`); continue; }
    if (JSON.stringify(next) !== JSON.stringify(row)) { lines[hit.i] = `${hit.indent}${JSON.stringify(next).replace(/","/g, '", "').replace(/,(?=[\d"])/g, ", ")},`; changed++; }
    ver[row[0]] = `${today} ${get("reviewer") || "dietitian"}${get("ifct_code") ? ` IFCT ${get("ifct_code")}` : ""}`;
  }
  fs.writeFileSync(FOODS, lines.join("\n"));
  const old = fs.readFileSync(VER, "utf8");
  const keep = Object.fromEntries([...old.matchAll(/^\s+"([^"]+)": "([^"]*)",$/gm)].map((m) => [m[1], m[2]]));
  const all = { ...keep, ...ver };
  const body2 = Object.entries(all).sort().map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n");
  fs.writeFileSync(VER, old.replace(/export const VERIFIED: Record<string, string> = \{[\s\S]*\};/, `export const VERIFIED: Record<string, string> = {${body2 ? `\n${body2}\n` : ""}};`));
  console.log(`Verified ${Object.keys(ver).length} foods (${changed} with changed values). Run npm run check.`);
} else {
  console.log("Usage: node scripts/food-check.mjs export | apply");
}
