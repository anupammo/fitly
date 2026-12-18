"use client";
// A slim prompt on Today: sign in so this profile works on every device, or link the adults
// who are still unlinked. Hidden for a week once dismissed.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSync } from "@/lib/sync";
import { useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";
import { isAdult } from "./AccountsCard";

const KEY = "fitly:syncnudge:until";

export default function SyncNudge() {
  const s = useFamily();
  const sync = useSync();
  const [hidden, setHidden] = useState(true);
  const [today, setToday] = useState("");
  useEffect(() => {
    try {
      setHidden(Number(localStorage.getItem(KEY) || 0) > Date.now());
    } catch {
      setHidden(false);
    }
    setToday(new Date().toISOString().slice(0, 10));
  }, []);
  if (hidden || !today || sync.phase === "loading" || sync.phase === "unavailable") return null;
  const unlinked = s.members.filter((m) => isAdult(m, today) && !m.account).length;
  if (sync.user && !unlinked) return null;
  const hide = () => {
    try {
      localStorage.setItem(KEY, String(Date.now() + 7 * 864e5));
    } catch {}
    setHidden(true);
  };
  return (
    <section className="card meds-ask sync-nudge" aria-label={tr("Sync on every device")}>
      <span className="meds-pill" aria-hidden>
        🔄
      </span>
      <p>
        <b>{sync.user ? tr("{n} adults not linked yet", { n: unlinked }) : tr("Use Fitly on every device")}</b>
        <small className="muted">
          {sync.user ? tr("Invite them to sign in with their own Google account so their logs sync too.") : tr("Sign in with Google to back up and sync each adult's profile on their own phone.")}
        </small>
      </p>
      <div className="btn-row">
        <Link href="/family#accounts" className="btn small-btn">
          {sync.user ? tr("Link") : tr("Sign in")}
        </Link>
        <button type="button" className="link-button" onClick={hide}>
          {tr("Later")}
        </button>
      </div>
    </section>
  );
}
