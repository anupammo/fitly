// The picture on the right of a notification shows what it is about (a glass of water, a moon,
// a plate), so it reads at a glance; the Fitly mark stays as the small icon on the left.
// Self-contained: the service worker embeds this function's source.
export function notifyIcon(tag: string, body?: string): string | null {
  const find = (s: string) =>
    /welcome/.test(s) ? "bell"
    : /water|glass|💧/.test(s) ? "water"
    : /meds|medicine|pill|vitamin|💊/.test(s) ? "meds"
    : /sleep|bed|wind down|😴/.test(s) ? "sleep"
    : /meal|breakfast|lunch|dinner|snack|thali|tiffin|🍽/.test(s) ? "meals"
    : /fruit|veg/.test(s) ? "fruit"
    : /walk|move|step|desk|play|workout|yoga|🚶/.test(s) ? "move"
    : /tip/.test(s) ? "tip"
    : /work/.test(s) ? "work"
    : /streak|checklist|task|✅/.test(s) ? "checklist"
    : null;
  // The reminder's own id decides first (its text may be in Hindi or mention other things).
  // Medicine doses ("m-…") and planned sessions ("p-…") carry random ids, so their prefix decides.
  const fixed = /^m-/.test(tag) ? "meds" : /^p-/.test(tag) ? "move" : null;
  const topic = fixed ?? (tag.startsWith("fam-") ? null : find(tag.toLowerCase())) ?? find((body ?? "").toLowerCase()) ?? (tag.startsWith("fam-") ? "family" : null);
  return topic ? `/icons/notify/${topic}.png` : null;
}
