"use client";
// Signs-in state and background sync: pulls on open, pushes a few seconds after each change,
// and again when the app comes back to the foreground or the phone comes back online.
import { useEffect } from "react";
import { useFamily } from "@/lib/useFamily";
import { hasLocalChanges, startSync, syncNow, useSync } from "@/lib/sync";
import { clearPeople, loadPeople } from "@/lib/people";

export default function SyncAgent() {
  const family = useFamily();
  const { user } = useSync();

  useEffect(() => {
    void startSync();
    let last = 0;
    const wake = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 30_000) return;
      last = Date.now();
      void syncNow();
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, []);

  // Who shares this family, for avatars and for linking profiles to the right Google account.
  const uid = user?.id;
  useEffect(() => {
    if (uid) void loadPeople(true);
    else clearPeople();
  }, [uid]);

  useEffect(() => {
    if (!user || !hasLocalChanges(family)) return;
    const t = setTimeout(() => void syncNow(), 3000);
    return () => clearTimeout(t);
  }, [family, user]);

  return null;
}
