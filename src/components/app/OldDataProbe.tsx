"use client";
// The Android app from v1.2.0 opens the new address. A phone that used the old address keeps that
// data under the old address, so on the app's first open here with no family yet, visit the old
// address once: it sends any saved data back through /move (lib/moveSite.ts), or returns at once.
import { useEffect } from "react";
import { parseFamily, STORAGE_KEY } from "@/lib/family";
import { OLD_HOSTS, PROBE_KEY } from "@/lib/moveSite";
import { SITE } from "@/lib/site";

export default function OldDataProbe() {
  useEffect(() => {
    try {
      const u = new URL(window.location.href);
      const source = u.searchParams.get("source") ?? "";
      if (!source.startsWith("android") || !OLD_HOSTS[0]) return;
      if (!SITE.url.startsWith("http") || u.host !== new URL(SITE.url).host) return;
      if (localStorage.getItem(PROBE_KEY)) return;
      localStorage.setItem(PROBE_KEY, "1");
      if (parseFamily(localStorage.getItem(STORAGE_KEY)).members.length) return;
      window.location.replace(`${new URL(SITE.url).protocol}//${OLD_HOSTS[0]}/today?source=android-probe`);
    } catch {}
  }, []);
  return null;
}
