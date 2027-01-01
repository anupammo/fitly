"use client";
// Receives what Fitly saved in a browser at the old address (see lib/moveSite.ts) and merges it
// into this address: the family is merged like a sync (nothing logged on either side is lost),
// other settings are kept only where this address has none yet.
import { useEffect, useState } from "react";
import { mergeFamily, parseFamily, STORAGE_KEY } from "@/lib/family";
import { useT } from "@/lib/i18n";
import { SKIP_KEYS } from "@/lib/moveSite";

type Payload = { v: number; keys: Record<string, string | null>; to?: string };

async function decode(b64: string): Promise<Payload | null> {
  try {
    const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    const p = JSON.parse(text) as Payload;
    return p && p.v === 1 && p.keys && typeof p.keys === "object" ? p : null;
  } catch {
    return null;
  }
}

/** Only paths on this site, so a crafted link cannot send people elsewhere. */
const safePath = (to?: string) => (to && to.startsWith("/") && !to.startsWith("//") && !to.startsWith("/move") ? to : "/today");

export function applyMove(p: Payload, store: Pick<Storage, "getItem" | "setItem">) {
  let family = false;
  for (const [k, v] of Object.entries(p.keys)) {
    if (typeof v !== "string" || !k.startsWith("fitly:") || SKIP_KEYS.test(k)) continue;
    if (k === STORAGE_KEY) {
      const incoming = parseFamily(v);
      if (!incoming.members.length) continue;
      const here = parseFamily(store.getItem(STORAGE_KEY));
      const merged = here.members.length ? mergeFamily(here, incoming) : incoming;
      store.setItem(STORAGE_KEY, JSON.stringify({ ...merged, activeId: here.activeId ?? incoming.activeId }));
      family = true;
    } else if (store.getItem(k) === null) store.setItem(k, v);
  }
  return family;
}

export default function MoveIn() {
  const tr = useT();
  const [state, setState] = useState<"working" | "failed">("working");
  useEffect(() => {
    const m = /^#d=([A-Za-z0-9_-]+)$/.exec(window.location.hash);
    // Take the data out of the address bar and history at once.
    window.history.replaceState(null, "", "/move");
    if (!m) {
      window.location.replace("/today");
      return;
    }
    void decode(m[1]).then((p) => {
      if (!p) return setState("failed");
      try {
        applyMove(p, localStorage);
      } catch {
        return setState("failed");
      }
      window.location.replace(safePath(p.to));
    });
  }, []);
  return (
    <section className="card" style={{ textAlign: "center", margin: "48px auto", maxWidth: 420 }}>
      {state === "working" ? (
        <p role="status">{tr("Bringing your family's data to the new address…")}</p>
      ) : (
        <>
          <p role="alert">{tr("Your data could not be moved. It is still safe at the old address.")}</p>
          <p>
            <a className="btn" href="https://fitly-virid-phi.vercel.app/account?stay=1">{tr("Sign in there to copy it to the cloud")}</a>
          </p>
        </>
      )}
    </section>
  );
}
