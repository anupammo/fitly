"use client";
// Delete my account: removes everything Fitly keeps on the server for this person, the sign-in itself,
// this phone's notifications and (if chosen) everything stored on this phone.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { disablePush } from "@/lib/pushClient";
import { signOut, signInWithGoogle, useSync } from "@/lib/sync";
import { fx } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";

export function eraseThisPhone() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("fitly:")) localStorage.removeItem(k);
  } catch {}
}

export default function DeleteAccount({ standalone = false }: { standalone?: boolean }) {
  useLang();
  const router = useRouter();
  const sync = useSync();
  const [open, setOpen] = useState(standalone);
  const [word, setWord] = useState("");
  const [wipe, setWipe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const signedIn = sync.phase !== "signed-out" && !!sync.user;

  const run = async () => {
    setBusy(true);
    setMsg(null);
    await disablePush().catch(() => {});
    const res = await fetch("/api/account", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: "DELETE" }) }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      const j = res ? ((await res.json().catch(() => ({}))) as { error?: string }) : {};
      setMsg(j.error ? tr(j.error) : tr("Could not reach Fitly. Check your internet and try again."));
      return;
    }
    await signOut().catch(() => {});
    if (wipe) eraseThisPhone();
    fx({ kind: "toast", text: tr("Your account and its data are deleted.") });
    router.push("/");
    if (wipe) setTimeout(() => window.location.reload(), 400);
  };

  if (!signedIn) {
    return (
      <div className="delete-box">
        <p className="small">{tr("To delete an account, sign in with the Google account you used in Fitly.")}</p>
        <button type="button" className="btn btn-sm" onClick={() => void signInWithGoogle("/delete-account")}>
          {tr("Sign in with Google")}
        </button>
        <p className="small muted">
          {tr("Never signed in? Then Fitly has nothing about you on its servers. To erase this phone's data:")}{" "}
          <button
            type="button"
            className="link-button danger"
            onClick={() => {
              if (!confirm(tr("Erase every profile, log and setting on this phone? This cannot be undone."))) return;
              eraseThisPhone();
              window.location.href = "/";
            }}
          >
            {tr("Erase this phone")}
          </button>
        </p>
      </div>
    );
  }

  if (!open)
    return (
      <button type="button" className="link-button danger" onClick={() => setOpen(true)}>
        {tr("Delete my account")}
      </button>
    );

  return (
    <div className="delete-box" role="group" aria-label={tr("Delete my account")}>
      <p className="small">
        <b>{tr("This permanently deletes:")}</b>
      </p>
      <ul className="small">
        <li>{tr("your family's cloud copy (if you started the family; people who joined keep their own copy)")}</li>
        <li>{tr("your mobile, WhatsApp, social profiles and settings")}</li>
        <li>{tr("invite links, the backup key and this phone's notifications")}</li>
        <li>{tr("your Fitly sign-in ({email})", { email: sync.user?.email ?? "" })}</li>
      </ul>
      <p className="small muted">{tr("Backup files you saved can no longer be opened. Download a readable copy first if you want one.")}</p>
      <label className="check-row small">
        <input type="checkbox" checked={wipe} onChange={(e) => setWipe(e.target.checked)} /> {tr("Also erase everything on this phone")}
      </label>
      <label className="field">
        <span className="label small">{tr("Type DELETE to confirm")}</span>
        <input value={word} onChange={(e) => setWord(e.target.value)} autoCapitalize="characters" autoComplete="off" />
      </label>
      <div className="delete-actions">
        <button type="button" className="btn btn-danger" disabled={busy || word.trim().toUpperCase() !== "DELETE"} onClick={() => void run()}>
          {busy ? tr("Deleting…") : tr("Delete my account")}
        </button>
        {!standalone && (
          <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
            {tr("Cancel")}
          </button>
        )}
      </div>
      {msg && (
        <p className="backup-msg is-bad" role="alert">
          {msg}
        </p>
      )}
    </div>
  );
}
