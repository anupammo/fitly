"use client";
// Private doctor links on the health page: make a read-only link to this person's health summary
// for a doctor, choose how long it works and whether report files go with it, see how often it
// was opened, and stop it at any time. Needs sign-in (the copy is kept on Fitly's server).
import { useCallback, useEffect, useState } from "react";
import type { Member } from "@/lib/family";
import { liveHistory } from "@/lib/medical";
import { signInWithGoogle, useSync } from "@/lib/sync";
import { fx, getFamily, haptic } from "@/lib/useFamily";
import { locale, t as tr, useLang } from "@/lib/i18n";

type Row = { id: string; member_id: string; created_at: string; expires_at: string; views: number; last_view: string | null; files: number; mine: boolean };
const KEY = "fitly:doctorLinks:v1";
const DAYS = [1, 7, 30] as const;

/** Links made on this phone, so they can be copied again (the server keeps only a hash). */
const saved = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
};
const remember = (id: string, url: string | null) => {
  try {
    const all = saved();
    if (url) all[id] = url;
    else delete all[id];
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
};
const when = (iso: string) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short" });
const shareText = (name: string, url: string) => tr("{name}'s health summary from Fitly (private, read-only): {url}", { name, url });

export default function DoctorLinks({ member }: { member: Member }) {
  useLang();
  const sync = useSync();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [days, setDays] = useState<(typeof DAYS)[number]>(7);
  const [withFiles, setWithFiles] = useState(true);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ id: string; url: string } | null>(null);
  const [local, setLocal] = useState<Record<string, string>>({});
  const cloudFiles = liveHistory(member).reduce((n, e) => n + (e.files ?? []).filter((f) => f.cloud).length, 0);

  const load = useCallback(async () => {
    const res = await fetch("/api/doctor-links", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setRows(((await res.json()) as { links: Row[] }).links);
  }, []);
  useEffect(() => {
    setLocal(saved());
    if (sync.user) void load();
  }, [sync.user, load]);

  const make = async () => {
    setBusy(true);
    const m = getFamily().members.find((x) => x.id === member.id) ?? member;
    const res = await fetch("/api/doctor-links", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ member: m, days, files: withFiles }) }).catch(() => null);
    setBusy(false);
    const out = (await res?.json().catch(() => null)) as { id?: string; token?: string; error?: string } | null;
    if (!res?.ok || !out?.id || !out.token) return fx({ kind: "toast", text: tr(out?.error ?? "Couldn't make the link. Check the internet and try again.") });
    const url = `${window.location.origin}/d/${out.token}`;
    remember(out.id, url);
    setLocal(saved());
    setMade({ id: out.id, url });
    haptic();
    void load();
  };

  const copy = async (url: string) => {
    await navigator.clipboard.writeText(url).catch(() => {});
    fx({ kind: "toast", text: tr("Link copied") });
  };
  const send = async (url: string) => {
    const text = shareText(member.name, url);
    if (navigator.share) return void (await navigator.share({ text }).catch(() => {}));
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const stop = async (id: string) => {
    if (!window.confirm(tr("Stop this link? The doctor will no longer be able to open it."))) return;
    const res = await fetch("/api/doctor-links", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    if (!res?.ok) return fx({ kind: "toast", text: tr("Couldn't stop the link. Try again.") });
    remember(id, null);
    setLocal(saved());
    if (made?.id === id) setMade(null);
    fx({ kind: "toast", text: tr("Link stopped") });
    void load();
  };

  const mine = (rows ?? []).filter((r) => r.member_id === member.id);
  return (
    <section className="card health-sec" id="doctor-link" aria-labelledby="dl-title">
      <h2 id="dl-title" className="card-title">
        🩺 {tr("Private link for a doctor")}
      </h2>
      <p className="muted small">{tr("Send a doctor a read-only copy of this health summary. They open it without an app or sign-in. It stops working on the date you pick, or when you stop it.")}</p>
      {!sync.user ? (
        <>
          <p className="small">{tr("Sign in to make a private link. Until then, use the printable summary below.")}</p>
          <button type="button" className="btn btn-ghost" onClick={() => void signInWithGoogle(`/health?m=${member.id}#doctor-link`)}>
            {tr("Sign in with Google")}
          </button>
        </>
      ) : (
        <>
          <div className="chips" role="group" aria-label={tr("How long the link works")}>
            {DAYS.map((d) => (
              <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>
                {d === 1 ? tr("1 day") : tr("{n} days", { n: d })}
              </button>
            ))}
          </div>
          {cloudFiles > 0 && (
            <label className="check small">
              <input type="checkbox" checked={withFiles} onChange={(e) => setWithFiles(e.target.checked)} /> {tr("Include {n} report photos and PDFs", { n: cloudFiles })}
            </label>
          )}
          <button type="button" className="btn" disabled={busy} onClick={() => void make()}>
            {busy ? tr("Making the link…") : tr("Make a private link")}
          </button>
          <p className="muted small">{tr("The doctor sees the summary as it is now. Later changes need a new link. Anyone with the link can open it, so send it only to the doctor.")}</p>

          {made && (
            <div className="dl-made" role="status">
              <b>{tr("Link ready")}</b>
              <code className="dl-url">{made.url}</code>
              <div className="dl-actions">
                <button type="button" className="btn" onClick={() => void send(made.url)}>
                  {tr("Send to the doctor")}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => void copy(made.url)}>
                  {tr("Copy link")}
                </button>
              </div>
            </div>
          )}

          {mine.length > 0 && (
            <ul className="dl-list">
              {mine.map((r) => (
                <li key={r.id}>
                  <div>
                    <b>{tr("Made {date}, works until {end}", { date: when(r.created_at), end: when(r.expires_at) })}</b>
                    <small className="muted">
                      {r.views ? tr("Opened {n} times, last on {date}", { n: r.views, date: when(r.last_view ?? r.created_at) }) : tr("Not opened yet")}
                      {r.files ? ` · ${tr("{n} report files", { n: r.files })}` : ""}
                    </small>
                  </div>
                  <div className="dl-actions">
                    {local[r.id] && (
                      <button type="button" className="link-button small" onClick={() => void copy(local[r.id])}>
                        {tr("Copy")}
                      </button>
                    )}
                    <button type="button" className="link-button small danger" onClick={() => void stop(r.id)}>
                      {tr("Stop sharing")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
