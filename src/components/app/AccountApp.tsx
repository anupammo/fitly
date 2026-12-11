"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon3D from "@/components/Icon3D";
import Mascot from "./Mascot";
import { fx, useFamily, useHydrated } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import { deleteCloudCopy, refreshSession, signInWithGoogle, signOut, syncNow, useSync } from "@/lib/sync";

export function GoogleMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function ago(t: number | null) {
  if (!t) return tr("not yet");
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return tr("just now");
  if (s < 3600) return tr("{n} min ago", { n: Math.round(s / 60) });
  return tr("{n} h ago", { n: Math.round(s / 3600) });
}

export function GoogleButton({ next = "/account", label }: { next?: string; label?: string }) {
  useLang();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <button
        className="btn btn-lg google-btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          try {
            await signInWithGoogle(next);
          } catch {
            setErr(tr("Could not open Google sign-in. Check your internet and try again."));
            setBusy(false);
          }
        }}
      >
        <GoogleMark /> {busy ? tr("Opening Google…") : label ?? tr("Continue with Google")}
      </button>
      {err && <p className="form-error">{err}</p>}
    </>
  );
}

export default function AccountApp() {
  useLang();
  const hydrated = useHydrated();
  const sync = useSync();
  const family = useFamily();
  const [msg, setMsg] = useState<string | null>(null);
  const [, tick] = useState(0);

  // Coming back from Google: read the new session straight away.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("signedin")) {
      void refreshSession();
      window.history.replaceState(null, "", "/account");
    }
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  if (!hydrated || sync.phase === "loading") return <div className="skeleton" aria-busy="true" />;

  if (sync.phase === "unavailable")
    return (
      <div className="account">
        <h1>{tr("Account")}</h1>
        <p className="muted">{tr("Sign-in is being set up. Your family is safe on this phone in the meantime.")}</p>
      </div>
    );

  if (!sync.user)
    return (
      <div className="account">
        <div className="account-hero">
          <Mascot mood="wave" size={120} />
          <h1>{tr("Keep your family safe")}</h1>
          <p className="muted">{tr("Sign in once and your family's profiles, streaks and badges are backed up and follow you to every phone.")}</p>
        </div>
        <ul className="benefits">
          <li><Icon3D name="shield" size={34} /><span><b>{tr("Never lose progress")}</b> {tr("if your phone is lost, reset or replaced.")}</span></li>
          <li><Icon3D name="family" size={34} /><span><b>{tr("Same family on every phone.")}</b> {tr("Ticks from Papa's phone show up on yours.")}</span></li>
          <li><Icon3D name="crown" size={34} /><span><b>{tr("Keep your streaks and levels")}</b> {tr("when you reinstall the app.")}</span></li>
        </ul>
        <GoogleButton next="/account?signedin=1" />
        <p className="muted small consent-note">
          {tr(
            "By continuing, you agree that Fitly stores your family's profiles and check-ins in a secure cloud database linked to your Google account, so only you can read them. We never sell health data. You can delete the cloud copy at any time from this screen.",
          )}
        </p>
        {family.members.length > 0 && <p className="muted small">{tr(family.members.length > 1 ? "The {n} profiles on this phone will be added to your account." : "The 1 profile on this phone will be added to your account.", { n: family.members.length })}</p>}
      </div>
    );

  const u = sync.user;
  return (
    <div className="account">
      <div className="account-card card">
        {u.image ? <img src={u.image} alt="" className="account-photo" referrerPolicy="no-referrer" /> : <span className="account-photo initials">{(u.name || u.email).slice(0, 1).toUpperCase()}</span>}
        <div>
          <h1>{u.name || tr("Signed in")}</h1>
          <p className="muted small">{u.email}</p>
        </div>
      </div>

      <div className={`sync-status ${sync.phase}`} role="status">
        <Icon3D name={sync.phase === "error" ? "bell" : "shield"} size={30} />
        <div>
          <b>{sync.phase === "syncing" ? tr("Syncing…") : sync.phase === "error" ? tr("Not synced") : tr("Backed up")}</b>
          <p className="muted small">
            {sync.phase === "error"
              ? tr(sync.error ?? "")
              : `${tr(family.members.length === 1 ? "1 profile" : "{n} profiles", { n: family.members.length })} · ${tr("last sync {when}", { when: ago(sync.lastSync) })}`}
          </p>
        </div>
        <button className="btn ghost" disabled={sync.phase === "syncing"} onClick={() => void syncNow()}>
          {tr("Sync now")}
        </button>
      </div>

      <section className="section-tight">
        <h2>{tr("Use Fitly on another phone")}</h2>
        <p className="muted">{tr("Open Fitly on that phone, go to Account and sign in with the same Google account. Everyone's profiles and ticks appear there and stay in step.")}</p>
        <Link href="/family" className="btn secondary">
          {tr("Back to family")}
        </Link>
      </section>

      <section className="section-tight danger-zone">
        <button
          className="link-button"
          onClick={async () => {
            await signOut();
            fx({ kind: "toast", text: tr("Signed out. Your family is still on this phone.") });
          }}
        >
          {tr("Sign out")}
        </button>
        <button
          className="link-button danger"
          onClick={async () => {
            if (!window.confirm(tr("Delete your family's cloud copy? The profiles on this phone stay, but other phones stop syncing until you sync again."))) return;
            const ok = await deleteCloudCopy();
            if (!ok) return setMsg(tr("Could not delete right now. Try again when online."));
            await signOut();
            fx({ kind: "toast", text: tr("Cloud copy deleted. Your family is still on this phone.") });
          }}
        >
          {tr("Delete my cloud data")}
        </button>
        {msg && <p className="muted small">{msg}</p>}
      </section>
    </div>
  );
}
