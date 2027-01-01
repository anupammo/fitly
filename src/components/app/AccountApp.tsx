"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon3D from "@/components/Icon3D";
import Mascot from "./Mascot";
import { fx, useFamily, useHydrated } from "@/lib/useFamily";
import { locale, t as tr, useLang } from "@/lib/i18n";
import {
  createInvite, deleteCloudCopy, deletedProfiles, familyPeople, restoreDeleted, type DeletedProfile, joinFamily, pendingInvite, refreshSession, rememberInvite, removeFromFamily, signInWithGoogle, signOut, syncNow, useSync,
  type FamilyPerson,
} from "@/lib/sync";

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

/** Shown only to admins: the server answers 404 for everyone else. */
function OwnerLink() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    fetch("/api/admin/me", { cache: "no-store" })
      .then((r) => setAdmin(r.ok))
      .catch(() => {});
  }, []);
  if (!admin) return null;
  return (
    <a href="/admin" className="card card-icon settings-link-card owner-link">
      <Icon3D name="crown" size={40} />
      <span>
        <h3>Owner dashboard</h3>
        <p>Users, activity, feature use, feedback and app settings.</p>
      </span>
    </a>
  );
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
      <p className="small muted consent-line">
        {tr("By signing in you agree to the")} <Link href="/terms">{tr("Terms")}</Link> {tr("and")} <Link href="/privacy">{tr("Privacy policy")}</Link>.
      </p>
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
  const [invite, setInvite] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [returned, setReturned] = useState(false);

  // Coming back from Google: read the new session straight away. An invite link (?invite=code)
  // is remembered across the Google round trip.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const code = q.get("invite");
    if (code && /^[a-z0-9]{6,32}$/.test(code)) rememberInvite(code);
    setInvite(pendingInvite());
    if (q.has("signedin")) {
      setReturned(true);
      void refreshSession();
    }
    // Drop our own params but keep Neon's one-time sign-in code: the auth client reads it from the address.
    if (q.has("signedin") || code) {
      q.delete("signedin");
      q.delete("invite");
      const rest = q.toString();
      window.history.replaceState(null, "", rest ? `/account?${rest}` : "/account");
    }
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  // Signed in with an invite waiting: join that family.
  useEffect(() => {
    if (!sync.user || !invite || joining) return;
    setJoining(true);
    void joinFamily(invite).then((r) => {
      setJoining(false);
      setInvite(null);
      if (r.ok) fx({ kind: "confetti" });
      setMsg(r.ok ? tr("You now share this family. Changes on either phone show up on both.") : tr(r.error));
      if (!r.ok) rememberInvite(null);
    });
  }, [sync.user, invite, joining]);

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
          {invite ? (
            <>
              <h1>{tr("You're invited to share a family")}</h1>
              <p className="muted">{tr("Sign in with your own Google account. You'll see the same family profiles, ticks and rewards, and changes on either phone show up on both.")}</p>
            </>
          ) : (
            <>
              <h1>{tr("Keep your family safe")}</h1>
              <p className="muted">{tr("Sign in once and your family's profiles, streaks and badges are backed up and follow you to every phone.")}</p>
            </>
          )}
        </div>
        <ul className="benefits">
          <li><Icon3D name="shield" size={34} /><span><b>{tr("Never lose progress")}</b> {tr("if your phone is lost, reset or replaced.")}</span></li>
          <li><Icon3D name="family" size={34} /><span><b>{tr("Same family on every phone.")}</b> {tr("Ticks from Papa's phone show up on yours.")}</span></li>
          <li><Icon3D name="crown" size={34} /><span><b>{tr("Keep your streaks and levels")}</b> {tr("when you reinstall the app.")}</span></li>
        </ul>
        {returned && (
          <p className="form-error">
            {tr("Google sign-in didn't finish. Please try again. If it keeps happening, open Fitly in Chrome rather than inside WhatsApp or another app.")}
          </p>
        )}
        <GoogleButton next="/account?signedin=1" label={invite ? tr("Sign in with Google to join") : undefined} />
        <p className="muted small consent-note">
          {tr(
            "By continuing, you agree that Fitly stores your family's profiles and check-ins in a secure cloud database linked to your Google account, so only you and the family members you invite can read them. We never sell health data. You can delete the cloud copy at any time from this screen.",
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

      {joining && <p className="notice">{tr("Joining the family…")}</p>}
      {msg && !joining && <p className="notice">{msg}</p>}
      <ShareFamily />

      <OwnerLink />

      <Link href="/dashboard" className="card card-icon settings-link-card">
        <Icon3D name="gauge" size={40} />
        <span>
          <h3>{tr("Insights dashboard")}</h3>
          <p>{tr("Trends over 7, 30 and 90 days")}</p>
        </span>
      </Link>

      <Link href="/settings" className="card card-icon settings-link-card">
        <Icon3D name="shield" size={40} />
        <span>
          <h3>{tr("Settings")}</h3>
          <p>{tr("Language, verified mobile and WhatsApp, where your family lives, and social profiles.")}</p>
        </span>
      </Link>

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
      </section>
    </div>
  );
}

/** Invite a spouse or parent: they sign in with their own Google account and share this family. */
function ShareFamily() {
  useLang();
  const sync = useSync();
  const [info, setInfo] = useState<{ owner: boolean; people: FamilyPerson[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const load = () => void familyPeople().then(setInfo);
  useEffect(load, [sync.lastSync]);

  const invite = async () => {
    setBusy(true);
    setErr(null);
    const url = await createInvite();
    setBusy(false);
    if (!url) return setErr(tr("Could not create a link right now. Try again."));
    setLink(url);
    const text = `${tr("Join our family on Fitly. Open this link and sign in with your Google account to see and update our family:")}\n${url}`;
    try {
      if (navigator.share) return void (await navigator.share({ title: tr("Join our family on Fitly"), text }));
    } catch {
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const remove = async (p: FamilyPerson) => {
    const question = p.you
      ? tr("Stop sharing this family? You keep a copy on this phone and in your account.")
      : tr("Remove {name} from your family? Their phone keeps a copy but stops syncing.", { name: p.name || p.email });
    if (!window.confirm(question)) return;
    const e = await removeFromFamily(p.you ? undefined : p.id);
    setErr(e ? tr(e) : null);
    load();
  };

  const others = info?.people.filter((p) => !p.you) ?? [];
  return (
    <section className="section-tight share-family card">
      <div className="share-head">
        <Icon3D name="family" size={40} />
        <div>
          <h2>{tr("Share with your family")}</h2>
          <p className="muted small">
            {tr("Your wife, husband or parents sign in with their own Google account on their phone and see the same family: profiles, ticks, rewards and reminders.")}
          </p>
        </div>
      </div>
      {info && info.people.length > 1 && (
        <ul className="people">
          {info.people.map((p) => (
            <li key={p.id}>
              {p.image ? <img src={p.image} alt="" referrerPolicy="no-referrer" /> : <span className="initials">{(p.name || p.email).slice(0, 1).toUpperCase()}</span>}
              <span>
                <b>{p.you ? tr("You") : p.name || p.email}</b>
                <small className="muted">{p.owner ? tr("Started this family") : tr("Joined")}</small>
              </span>
              {(info.owner && !p.you) || (p.you && !p.owner) ? (
                <button className="link-button danger" onClick={() => void remove(p)}>
                  {p.you ? tr("Leave") : tr("Remove")}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {others.length === 0 && info && <p className="muted small">{tr("No one else shares this family yet.")}</p>}
      <button className="btn" disabled={busy} onClick={() => void invite()}>
        {busy ? "…" : tr("Invite to sync with this family")}
      </button>
      {link && (
        <p className="muted small">
          {tr("Link sent. It lets one person join, within 7 days:")} <span className="mono">{link}</span>
        </p>
      )}
      {err && <p className="form-error">{err}</p>}
      <RecentlyDeleted key={sync.lastSync ?? 0} />
    </section>
  );
}

/** Profiles deleted in the last 14 days, from the cloud's daily copies, with their logs. */
function RecentlyDeleted() {
  const [list, setList] = useState<DeletedProfile[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => void deletedProfiles().then(setList), []);
  if (!list.length && !msg) return null;
  const restore = async (p: DeletedProfile) => {
    setBusy(p.id);
    const e = await restoreDeleted(p.id);
    setBusy(null);
    setMsg(e ? tr(e) : tr("{name} is back, with their logs.", { name: p.name }));
    if (!e) setList((l) => l.filter((x) => x.id !== p.id));
  };
  return (
    <div className="recently-deleted">
      <h3>{tr("Recently deleted profiles")}</h3>
      <p className="muted small">{tr("Deleted by mistake? Bring a profile back with its logs. Kept for 14 days.")}</p>
      <ul className="people">
        {list.map((p) => (
          <li key={p.id}>
            <span className="initials">{(p.name || "?").slice(0, 1).toUpperCase()}</span>
            <span>
              <b>{p.name || tr("No name")}</b>
              <small className="muted">{tr("Saved copy from {date}", { date: new Date(`${p.day}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short" }) })}</small>
            </span>
            <button className="link-button" disabled={busy !== null} onClick={() => void restore(p)}>
              {busy === p.id ? "…" : tr("Restore")}
            </button>
          </li>
        ))}
      </ul>
      {msg && <p className="muted small" role="status">{msg}</p>}
    </div>
  );
}
