"use client";
// Save the family to a locked ".fitly" file and bring it back. Signed in, the file is locked with
// the family's key and opens only in Fitly signed in to this family; signed out, with a passphrase.
import { useRef, useState } from "react";
import { backupLock, backupName, BackupError, openBackup, packBackup, restoreInto, type BackupLock } from "@/lib/backup";
import { getFamily, fx, replaceFamily } from "@/lib/useFamily";
import { syncNow, useSync } from "@/lib/sync";
import { setAlertPrefs, cleanPrefs } from "@/lib/alerts";
import { t as tr, useLang } from "@/lib/i18n";
import Icon3D from "@/components/Icon3D";
import { markBackedUp } from "@/lib/dataSafety";

const EXTRA_KEYS = ["fitly:alerts:v1", "fitly:lang"];

async function accountKey(): Promise<string | null> {
  const res = await fetch("/api/backup/key", { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) return null;
  return ((await res.json()) as { key?: string }).key ?? null;
}

export default function BackupCard() {
  useLang();
  const sync = useSync();
  const signedIn = Boolean(sync.user);
  const [mode, setMode] = useState<"idle" | "save-pass" | "open-pass">("idle");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const pending = useRef<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const extras = () => {
    const out: Record<string, string> = {};
    for (const k of EXTRA_KEYS) {
      try {
        const v = localStorage.getItem(k);
        if (v !== null) out[k] = v;
      } catch {}
    }
    return out;
  };

  const deliver = async (text: string) => {
    const name = backupName();
    const file = new File([text], name, { type: "application/octet-stream" });
    // On phones, the share menu lets them keep it in Drive, WhatsApp "Message yourself" or Files.
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] }) && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ files: [file], title: name });
        return;
      } catch {}
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const save = async (lock: BackupLock) => {
    setBusy(true);
    try {
      await deliver(await packBackup({ family: getFamily(), extras: extras() }, lock));
      markBackedUp();
      setMsg(tr("Backup saved. Keep the file somewhere safe; only Fitly can open it."));
      setMode("idle");
      setPass("");
      setPass2("");
    } catch {
      setMsg(tr("Could not make the backup. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const startSave = async () => {
    setMsg(null);
    if (!signedIn) return setMode("save-pass");
    setBusy(true);
    const key = await accountKey().catch(() => null);
    setBusy(false);
    if (!key) return setMsg(tr("Could not reach Fitly to lock the backup. Check your internet."));
    await save({ kind: "account", key });
  };

  const finishOpen = async (lock: BackupLock) => {
    const text = pending.current;
    if (!text) return;
    setBusy(true);
    try {
      const b = await openBackup(text, lock);
      replaceFamily(restoreInto(getFamily(), b.family));
      for (const [k, v] of Object.entries(b.extras ?? {})) {
        if (k === "fitly:alerts:v1") {
          try {
            setAlertPrefs(cleanPrefs(JSON.parse(v)));
          } catch {}
        } else if (EXTRA_KEYS.includes(k)) {
          try {
            localStorage.setItem(k, v);
          } catch {}
        }
      }
      pending.current = null;
      setMode("idle");
      setPass("");
      fx({ kind: "toast", text: tr("Backup restored: {n} profiles.", { n: b.family.members.length }) });
      setMsg(tr("Restored. Anything already on this phone was kept and merged."));
      if (signedIn) void syncNow();
    } catch (e) {
      const r = e instanceof BackupError ? e.reason : "damaged";
      setMsg(
        tr(
          r === "wrong-key"
            ? lock.kind === "pass"
              ? "That passphrase doesn't open this backup."
              : "This backup belongs to another family. Sign in with an account in that family to open it."
            : r === "not-fitly"
              ? "This isn't a Fitly backup file."
              : "This backup file is damaged.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const picked = async (f: File | undefined) => {
    setMsg(null);
    if (!f) return;
    if (f.size > 20_000_000) return setMsg(tr("This isn't a Fitly backup file."));
    const text = await f.text();
    const lock = backupLock(text);
    if (!lock) return setMsg(tr("This isn't a Fitly backup file."));
    pending.current = text;
    if (lock === "pass") return setMode("open-pass");
    if (!signedIn) return setMsg(tr("This backup is locked to a family account. Sign in with Google first, then restore it."));
    setBusy(true);
    const key = await accountKey().catch(() => null);
    setBusy(false);
    if (!key) return setMsg(tr("Could not reach Fitly to unlock the backup. Check your internet."));
    await finishOpen({ kind: "account", key });
  };

  return (
    <div className="backup-card">
      <p className="muted small">
        {tr(
          signedIn
            ? "Your family is also backed up to your account automatically. A backup file is an extra copy: it is locked, so only Fitly signed in to your family can open it."
            : "Save a locked copy of your family to a file. Choose a passphrase; you need it to restore.",
        )}
      </p>
      <div className="row-gap">
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void startSave()}>
          <Icon3D name="download" size={20} /> {tr("Save backup file")}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => fileInput.current?.click()}>
          <Icon3D name="shield" size={20} /> {tr("Restore from a file")}
        </button>
        <input ref={fileInput} type="file" accept=".fitly,application/octet-stream" hidden onChange={(e) => void picked(e.target.files?.[0]).finally(() => (e.target.value = ""))} />
      </div>
      {mode === "save-pass" && (
        <form
          className="backup-pass"
          onSubmit={(e) => {
            e.preventDefault();
            if (pass.length < 6) return setMsg(tr("Use at least 6 characters."));
            if (pass !== pass2) return setMsg(tr("The two passphrases don't match."));
            void save({ kind: "pass", pass });
          }}
        >
          <input type="password" autoComplete="new-password" placeholder={tr("Passphrase")} value={pass} onChange={(e) => setPass(e.target.value)} />
          <input type="password" autoComplete="new-password" placeholder={tr("Repeat passphrase")} value={pass2} onChange={(e) => setPass2(e.target.value)} />
          <button type="submit" className="btn btn-sm" disabled={busy}>
            {tr("Lock and save")}
          </button>
          <p className="muted small">{tr("Fitly can't recover a forgotten passphrase.")}</p>
        </form>
      )}
      {mode === "open-pass" && (
        <form
          className="backup-pass"
          onSubmit={(e) => {
            e.preventDefault();
            void finishOpen({ kind: "pass", pass });
          }}
        >
          <input type="password" autoComplete="current-password" placeholder={tr("Passphrase")} value={pass} onChange={(e) => setPass(e.target.value)} autoFocus />
          <button type="submit" className="btn btn-sm" disabled={busy || !pass}>
            {tr("Unlock and restore")}
          </button>
        </form>
      )}
      {msg && (
        <p className="small backup-msg" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
