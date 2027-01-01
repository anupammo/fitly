// Moving from the old address (fitly-virid-phi.vercel.app) to fitly.anupammondal.in.
// A browser visiting the old address gets a tiny page that carries what Fitly saved in that browser
// (localStorage) to the new address in the URL fragment (never sent to any server), where /move
// merges it in. Nothing is deleted on the old address, so it stays as a backup. Report photos
// (IndexedDB) are too big to carry; they are already in the cloud for signed-in families, and
// anyone not signed in who has some is asked to sign in first. Crawlers and non-page requests get
// a plain permanent redirect.

/** Old addresses that forward to the main one. */
export const OLD_HOSTS = (process.env.NEXT_PUBLIC_OLD_HOSTS ?? "fitly-virid-phi.vercel.app")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

/** Set by "Sign in first": the old address works normally for 15 minutes. */
export const STAY_COOKIE = "fitly-stay";

/** Set on the new address once the Android app has checked the old one for saved data. */
export const PROBE_KEY = "fitly:old-probe";

/** Local keys that are not worth carrying: per-browser or per-address state. Push is left out on
 *  purpose so the new address asks to turn reminders on again (its own subscription). */
export const SKIP_KEYS = /^fitly:(old-probe|fx|clock-offset|push|push-hash|reminders-fired:|alerts-shown:|apply-update|config:v1|install-dismissed|viewing)/;

/** Fragments above this length are refused by some browsers; the page offers sign-in instead. */
export const MAX_FRAGMENT = 1_500_000;

export function movePage(newOrigin: string): string {
  const cfg = JSON.stringify({ to: newOrigin, skip: SKIP_KEYS.source, max: MAX_FRAGMENT, stay: STAY_COOKIE });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Fitly has moved</title>
<style>body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#f6faf8;color:#12261d;display:grid;place-items:center;min-height:100vh}
main{max-width:420px;padding:24px;text-align:center}h1{font-size:22px;margin:0 0 8px}p{margin:0 0 14px;color:#41524a}
a.b,button{display:inline-block;margin:4px;padding:10px 16px;border-radius:10px;border:0;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}
.p{background:#067a52;color:#fff}.s{background:#fff;color:#12261d;border:1px solid #cfdcd5}[hidden]{display:none}</style></head>
<body><main>
<h1>Fitly has moved</h1>
<p id="go">Taking you to <b>fitly.anupammondal.in</b> with your family's data…</p>
<div id="ask" hidden>
<p>Your report photos are saved only in this browser. Sign in with Google here first so they are saved to your family's cloud. After 15 minutes Fitly moves you to the new address by itself.</p>
<button class="s" id="stay" type="button">Sign in first</button>
<button class="p" id="move" type="button">Move without the photos</button>
</div>
<noscript><p><a class="b p" href="https://fitly.anupammondal.in">Open fitly.anupammondal.in</a></p></noscript>
</main>
<script>
(async () => {
  const C = ${cfg};
  const to = location.pathname + location.search;
  const skip = new RegExp(C.skip);
  const keys = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("fitly:") && !skip.test(k)) keys[k] = localStorage.getItem(k);
    }
  } catch (e) {}
  async function leave(url) {
    // The old address's offline copy would otherwise keep serving old pages.
    try { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
    location.replace(url);
  }
  if (!Object.keys(keys).length) return leave(C.to + to);
  let files = 0;
  try {
    const dbs = indexedDB.databases ? await indexedDB.databases() : [{ name: "fitly-files" }];
    if (dbs.some((d) => d.name === "fitly-files")) {
      files = await new Promise((ok) => {
        const r = indexedDB.open("fitly-files");
        r.onerror = () => ok(0);
        r.onsuccess = () => {
          try { const q = r.result.transaction("files").objectStore("files").count(); q.onsuccess = () => ok(q.result); q.onerror = () => ok(0); }
          catch (e) { ok(0); }
        };
      });
    }
  } catch (e) {}
  let signedIn = false;
  try { const r = await fetch("/api/auth/get-session", { cache: "no-store" }); const j = r.ok ? await r.json() : null; signedIn = !!(j && j.user); } catch (e) {}
  let data = "";
  try {
    const gz = new Blob([JSON.stringify({ v: 1, keys, to })]).stream().pipeThrough(new CompressionStream("gzip"));
    const bytes = new Uint8Array(await new Response(gz).arrayBuffer());
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    data = btoa(bin).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
  } catch (e) {}
  const link = data && data.length <= C.max ? C.to + "/move#d=" + data : "";
  if (link && (!files || signedIn)) return leave(link);
  document.getElementById("go").hidden = true;
  document.getElementById("ask").hidden = false;
  document.getElementById("stay").onclick = () => location.replace("/account?stay=1");
  const mv = document.getElementById("move");
  if (!link) { mv.textContent = "Open the new address"; mv.onclick = () => leave(C.to + to); }
  else mv.onclick = () => leave(link);
})();
</script></body></html>`;
}
