"use client";
// The data-safety prompt on Today. Signed out, the family's data lives only in this browser, so
// once there is something to lose it asks to sign in or save a backup file: low on the page at
// first, at the top after a week of data. Signed in, it asks to link adults who are not linked
// yet. "Later" hides it for 3 days (7 for the linking ask).
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSync } from "@/lib/sync";
import { useFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import { dataDays, keepStorage, lastBackup, riskLevel } from "@/lib/dataSafety";
import { isAdult } from "./AccountsCard";

const KEY = "fitly:syncnudge:until";

export default function SyncNudge({ place = "bottom" }: { place?: "top" | "bottom" }) {
  useLang();
  const s = useFamily();
  const sync = useSync();
  const [hidden, setHidden] = useState(true);
  const [today, setToday] = useState("");
  const [backedUp, setBackedUp] = useState(0);
  useEffect(() => {
    try {
      setHidden(Number(localStorage.getItem(KEY) || 0) > Date.now());
    } catch {
      setHidden(false);
    }
    setBackedUp(lastBackup());
    setToday(new Date().toISOString().slice(0, 10));
  }, []);
  // Whoever has data on this phone: ask the browser to keep it.
  const some = s.members.length > 0 && dataDays(s) >= 1;
  useEffect(() => {
    if (place === "top" && some) void keepStorage();
  }, [place, some]);

  if (hidden || !today || sync.phase === "loading") return null;
  const signedIn = Boolean(sync.user);
  const risk = sync.phase === "unavailable" ? "none" : riskLevel(s, signedIn, backedUp);
  const unlinked = signedIn ? s.members.filter((m) => isAdult(m, today) && !m.account).length : 0;
  // One prompt at a time, in one place: urgent risk at the top, everything else at the bottom.
  const mine = place === "top" ? risk === "urgent" : risk === "soft" || (risk === "none" && unlinked > 0);
  if (!mine) return null;
  const hide = (days: number) => {
    try {
      localStorage.setItem(KEY, String(Date.now() + days * 864e5));
    } catch {}
    setHidden(true);
  };

  if (signedIn)
    return (
      <section className="card meds-ask sync-nudge" aria-label={tr("Sync on every device")}>
        <span className="meds-pill" aria-hidden>
          🔄
        </span>
        <p>
          <b>{tr("{n} adults not linked yet", { n: unlinked })}</b>
          <small className="muted">{tr("Invite them to sign in with their own Google account so their logs sync too.")}</small>
        </p>
        <div className="btn-row">
          <Link href="/family#accounts" className="btn small-btn">
            {tr("Link")}
          </Link>
          <button type="button" className="link-button" onClick={() => hide(7)}>
            {tr("Later")}
          </button>
        </div>
      </section>
    );

  const urgent = risk === "urgent";
  return (
    <section className={`card meds-ask sync-nudge ${urgent ? "sync-urgent" : ""}`} role={urgent ? "alert" : undefined} aria-label={tr("Keep your data safe")}>
      <span className="meds-pill" aria-hidden>
        {urgent ? "⚠️" : "🔒"}
      </span>
      <p>
        <b>{urgent ? tr("Your family's health data is only on this phone") : tr("Keep your data safe")}</b>
        <small className="muted">
          {urgent
            ? tr("Clearing the browser, a full phone or a new phone would lose it. Sign in with Google to keep a private copy, or save a backup file.")
            : tr("Sign in with Google so your logs are backed up and work on every phone in the family.")}
        </small>
      </p>
      <div className="btn-row">
        <Link href="/account" className="btn small-btn">
          {tr("Sign in")}
        </Link>
        <Link href="/settings#backup" className="btn btn-ghost small-btn">
          {tr("Backup file")}
        </Link>
        <button type="button" className="link-button" onClick={() => hide(3)}>
          {tr("Later")}
        </button>
      </div>
    </section>
  );
}
