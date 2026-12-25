"use client";
// Optional PIN lock for the health file on this phone. After 5 minutes away it asks again. The PIN
// is kept only as a salted SHA-256 hash in this phone's storage. Forgot it: sign in with Google
// again, and a fresh sign-in (under 5 minutes old) removes the lock.
import { useEffect, useState } from "react";
import { signInWithGoogle, signOut, useSync } from "@/lib/sync";
import { fx } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";

const KEY = "fitly:healthLock:v1";
const OPEN = "fitly:healthOpen:v1";
const AWAY_MS = 5 * 60_000;
const TRIES = 5;

type Lock = { salt: string; hash: string; fails?: number; waitUntil?: number };

const read = (): Lock | null => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v.salt === "string" && typeof v.hash === "string" ? v : null;
  } catch {
    return null;
  }
};
const write = (v: Lock | null) => {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch {}
};
const touch = () => {
  try {
    sessionStorage.setItem(OPEN, String(Date.now()));
  } catch {}
};
const stillOpen = () => {
  try {
    return Date.now() - Number(sessionStorage.getItem(OPEN) ?? 0) < AWAY_MS;
  } catch {
    return false;
  }
};

async function hash(pin: string, salt: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${pin}`));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const hasHealthLock = () => read() !== null;

export async function setHealthPin(pin: string | null) {
  if (!pin) return write(null);
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
  write({ salt, hash: await hash(pin, salt) });
  touch();
}

export const validPin = (p: string) => /^\d{4,6}$/.test(p);

export default function HealthLock({ children }: { children: React.ReactNode }) {
  useLang();
  const sync = useSync();
  const [locked, setLocked] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const check = () => setLocked(read() !== null && !stillOpen());
    check();
    // A fresh Google sign-in started from "Forgot PIN" removes the lock.
    if (new URLSearchParams(window.location.search).get("pinreset") && read())
      void fetch("/api/auth/get-session", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { session?: { createdAt?: string } } | null) => {
          const at = j?.session?.createdAt ? new Date(j.session.createdAt).getTime() : 0;
          if (Date.now() - at < AWAY_MS) {
            write(null);
            setLocked(false);
            fx({ kind: "toast", text: tr("PIN removed. Set a new one at the bottom of the health file.") });
          }
        })
        .catch(() => {});
    // Keep it open while in use; lock again after 5 minutes away.
    const onVis = () => (document.visibilityState === "visible" ? check() : touch());
    const keep = () => touch();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointerdown", keep);
    window.addEventListener("keydown", keep);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointerdown", keep);
      window.removeEventListener("keydown", keep);
    };
  }, []);

  if (locked === null) return null;
  if (!locked) return <>{children}</>;

  const lock = read();
  const waiting = lock?.waitUntil && lock.waitUntil > Date.now();
  const tryPin = async () => {
    const l = read();
    if (!l) return setLocked(false);
    if (l.waitUntil && l.waitUntil > Date.now()) return;
    if ((await hash(pin, l.salt)) === l.hash) {
      write({ salt: l.salt, hash: l.hash });
      touch();
      setPin("");
      setErr(null);
      return setLocked(false);
    }
    const fails = (l.fails ?? 0) + 1;
    write({ ...l, fails: fails >= TRIES ? 0 : fails, ...(fails >= TRIES ? { waitUntil: Date.now() + AWAY_MS } : {}) });
    setPin("");
    setErr(fails >= TRIES ? tr("Too many tries. Wait 5 minutes.") : tr("Wrong PIN. {n} tries left.", { n: TRIES - fails }));
  };
  return (
    <section className="card health-lock" aria-labelledby="lock-title">
      <span aria-hidden className="health-lock-icon">
        🔒
      </span>
      <h1 id="lock-title">{tr("Health file is locked")}</h1>
      <p className="muted">{tr("Enter this phone's health PIN.")}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void tryPin();
        }}
      >
        <input
          className="pin-input"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          aria-label={tr("PIN")}
          autoFocus
          disabled={!!waiting}
        />
        <button className="btn" type="submit" disabled={!validPin(pin) || !!waiting}>
          {tr("Unlock")}
        </button>
      </form>
      {(err || waiting) && (
        <p className="form-error" role="alert">
          {err ?? tr("Too many tries. Wait 5 minutes.")}
        </p>
      )}
      <details className="muted small">
        <summary>{tr("Forgot the PIN?")}</summary>
        {sync.user ? (
          <>
            <p>{tr("Sign in with Google again. A fresh sign-in removes the lock, and nothing else changes.")}</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={async () => {
                const m = new URLSearchParams(window.location.search).get("m");
                await signOut();
                await signInWithGoogle(`/health?pinreset=1${m ? `&m=${m}` : ""}`);
              }}
            >
              {tr("Sign in again to remove the lock")}
            </button>
          </>
        ) : (
          <p>{tr("Sign in with Google on the Account screen first; then a fresh sign-in can remove the lock.")}</p>
        )}
      </details>
    </section>
  );
}

/** Set, change or remove the PIN (shown at the bottom of the health file, already unlocked). */
export function HealthLockSettings() {
  useLang();
  const [on, setOn] = useState(false);
  const [editing, setEditing] = useState(false);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  useEffect(() => setOn(hasHealthLock()), []);
  const save = async () => {
    await setHealthPin(a);
    setOn(true);
    setEditing(false);
    setA("");
    setB("");
    fx({ kind: "toast", text: tr("Health file locked with a PIN on this phone ✅") });
  };
  return (
    <section className="card health-sec" aria-labelledby="lockset-title">
      <h2 id="lockset-title" className="card-title">
        🔒 {tr("Lock the health file")}
      </h2>
      <p className="muted small">{tr("Asks for a PIN on this phone after 5 minutes away. The emergency lock-screen image still works for others.")}</p>
      {editing ? (
        <form
          className="lock-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (validPin(a) && a === b) void save();
          }}
        >
          <input type="password" inputMode="numeric" maxLength={6} placeholder={tr("New PIN (4 to 6 digits)")} value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ""))} aria-label={tr("New PIN (4 to 6 digits)")} />
          <input type="password" inputMode="numeric" maxLength={6} placeholder={tr("Type it again")} value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, ""))} aria-label={tr("Type it again")} />
          {b.length >= 4 && a !== b && <p className="form-error">{tr("The two PINs don't match.")}</p>}
          <div className="row-actions">
            <button className="btn" type="submit" disabled={!validPin(a) || a !== b}>
              {tr("Save PIN")}
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => setEditing(false)}>
              {tr("Cancel")}
            </button>
          </div>
        </form>
      ) : (
        <div className="row-actions">
          <button className="btn btn-ghost" type="button" onClick={() => setEditing(true)}>
            {on ? tr("Change PIN") : tr("Set a PIN")}
          </button>
          {on && (
            <button
              className="link-button danger"
              type="button"
              onClick={() => {
                void setHealthPin(null);
                setOn(false);
                fx({ kind: "toast", text: tr("PIN lock turned off") });
              }}
            >
              {tr("Turn off")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
