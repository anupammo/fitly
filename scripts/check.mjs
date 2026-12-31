// Release check, in place of CI: types, unit tests, production build, then the end-to-end smoke
// test against that build. Run before every deploy:  npm run check
// Stops at the first failure and exits 1. Needs Playwright with Chromium for the smoke step.
import { spawn, spawnSync } from "node:child_process";

const PORT = process.env.CHECK_PORT || "3100";
const run = (name, cmd, args) => {
  const t = Date.now();
  process.stdout.write(`\n▶ ${name}\n`);
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) {
    console.error(`\n✗ ${name} failed. Fix it before deploying.`);
    process.exit(1);
  }
  console.log(`✓ ${name} (${Math.round((Date.now() - t) / 1000)} s)`);
};

run("Type check", "npx", ["tsc", "--noEmit"]);
run("Unit tests", "npx", ["vitest", "run"]);
run("Browser extension build", "node", ["extension/build.mjs"]);
run("Production build", "npx", ["next", "build"]);

process.stdout.write(`\n▶ Start the build on port ${PORT}\n`);
const server = spawn("npx", ["next", "start", "-p", PORT], { stdio: "ignore", detached: process.platform !== "win32" });
const stop = () => {
  try {
    process.platform === "win32" ? server.kill() : process.kill(-server.pid);
  } catch {}
};
process.on("exit", stop);
let up = false;
for (let i = 0; i < 60 && !up; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  up = await fetch(`http://localhost:${PORT}/`).then((r) => r.ok, () => false);
}
if (!up) {
  console.error("✗ The build did not start.");
  process.exit(1);
}
run("End-to-end smoke test", "node", ["scripts/smoke.mjs", `http://localhost:${PORT}`]);
console.log("\nAll checks passed. Safe to deploy.");
process.exit(0);
