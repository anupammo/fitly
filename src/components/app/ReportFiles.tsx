"use client";
// Report photos and PDFs on one health-history record: thumbnails, a full-size viewer, attach
// (camera or files) and delete. Uploads to the family's cloud when signed in; pending ones are
// sent later by UploadPending.
import { useEffect, useRef, useState } from "react";
import type { HealthEntry, FileRef } from "@/lib/medical";
import { FILES_PER_ENTRY, FileError, delLocal, getLocal, fileRef, loadFile, pendingUploads, prepare, putLocal, removeCloud, upload, withFile, withoutFile } from "@/lib/healthFiles";
import { fx, getFamily, haptic, updateFamily } from "@/lib/useFamily";
import { useSync } from "@/lib/sync";
import { t as tr, useLang } from "@/lib/i18n";

const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

function markCloud(memberId: string, entryId: string, id: string) {
  updateFamily((s) => {
    const m = s.members.find((x) => x.id === memberId);
    const e = m?.medical?.entries?.find((x) => x.id === entryId);
    const ref = e?.files?.find((f) => f.id === id);
    return e && ref && !ref.cloud ? withFile(s, memberId, e, { ...ref, cloud: true }) : s;
  });
}

export default function ReportFiles({ memberId, entry }: { memberId: string; entry: HealthEntry }) {
  useLang();
  const sync = useSync();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<FileRef | null>(null);
  const files = entry.files ?? [];

  const add = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    let e = entry;
    for (const f of Array.from(list).slice(0, FILES_PER_ENTRY - files.length)) {
      try {
        const { blob, mime } = await prepare(f);
        const ref = fileRef(f.name || tr("Report"), mime, blob.size);
        await putLocal(ref.id, blob);
        updateFamily((s) => withFile(s, memberId, e, ref));
        e = getFamily().members.find((m) => m.id === memberId)?.medical?.entries?.find((x) => x.id === entry.id) ?? e;
        if (sync.user) {
          const err = await upload(memberId, ref, blob);
          if (err) fx({ kind: "toast", text: tr(err) });
          else markCloud(memberId, entry.id, ref.id);
        }
      } catch (err) {
        fx({ kind: "toast", text: err instanceof FileError ? tr(err.message) : tr("Could not add this file.") });
      }
    }
    haptic(8);
    setBusy(false);
    if (input.current) input.current.value = "";
  };

  const remove = async (ref: FileRef) => {
    if (!window.confirm(tr("Delete this report file from every phone in the family?"))) return;
    updateFamily((s) => {
      const e = s.members.find((m) => m.id === memberId)?.medical?.entries?.find((x) => x.id === entry.id);
      return e ? withoutFile(s, memberId, e, ref.id) : s;
    });
    setOpen(null);
    await delLocal(ref.id);
    if (sync.user) await removeCloud(ref.id);
  };

  return (
    <div className="rf">
      {files.length > 0 && (
        <ul className="rf-list">
          {files.map((f) => (
            <li key={f.id}>
              <Thumb file={f} onOpen={() => setOpen(f)} />
            </li>
          ))}
        </ul>
      )}
      {files.length < FILES_PER_ENTRY && (
        <>
          <button type="button" className="link-button rf-add" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? tr("Adding…") : `📎 ${files.length ? tr("Add another") : tr("Attach report photo or PDF")}`}
          </button>
          <input ref={input} type="file" accept="image/*,application/pdf" multiple hidden onChange={(ev) => void add(ev.target.files)} />
        </>
      )}
      {open && <Viewer file={open} onClose={() => setOpen(null)} onDelete={() => void remove(open)} />}
    </div>
  );
}

function useBlobUrl(file: FileRef) {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let u: string | null = null;
    let live = true;
    void loadFile(file).then((b) => {
      if (!live) return;
      u = b ? URL.createObjectURL(b) : null;
      setUrl(u);
    });
    return () => {
      live = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [file]);
  return url;
}

function Thumb({ file, onOpen }: { file: FileRef; onOpen: () => void }) {
  const pdf = file.mime === "application/pdf";
  const url = useBlobUrl(file);
  return (
    <button type="button" className="rf-thumb" onClick={onOpen} aria-label={tr("Open {name}", { name: file.name })}>
      {pdf || !url ? <span aria-hidden>{pdf ? "📄" : url === null ? "⚠️" : "⏳"}</span> : <img src={url} alt="" />}
      {!file.cloud && <span className="rf-pending" title={tr("Only on this phone so far")} aria-hidden>⬆</span>}
    </button>
  );
}

function Viewer({ file, onClose, onDelete }: { file: FileRef; onClose: () => void; onDelete: () => void }) {
  const url = useBlobUrl(file);
  const pdf = file.mime === "application/pdf";
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="sheet-backdrop rf-viewer" role="dialog" aria-modal="true" aria-label={file.name} onClick={onClose}>
      <div className="rf-box" onClick={(e) => e.stopPropagation()}>
        <div className="rf-head">
          <b>{file.name}</b>
          <small className="muted">
            {kb(file.size)} · {file.cloud ? tr("Shared with the family") : tr("Only on this phone so far")}
          </small>
          <button type="button" className="btn btn-ghost small-btn" onClick={onClose} aria-label={tr("Close")}>
            ✕
          </button>
        </div>
        {url === undefined ? (
          <p className="muted">{tr("Loading…")}</p>
        ) : url === null ? (
          <p className="notice">{tr("This file is not on this phone and could not be downloaded. Sign in, or check your internet.")}</p>
        ) : pdf ? (
          <p>
            <a className="btn" href={url} download={file.name.endsWith(".pdf") ? file.name : `${file.name}.pdf`}>
              📄 {tr("Open the PDF")}
            </a>
          </p>
        ) : (
          <img className="rf-full" src={url} alt={file.name} />
        )}
        <div className="row-actions">
          {url && !pdf && (
            <a className="btn btn-ghost" href={url} download={`${file.name.replace(/\.[a-z]+$/i, "")}.jpg`}>
              ⬇ {tr("Save")}
            </a>
          )}
          <button type="button" className="link-button danger" onClick={onDelete}>
            {tr("Delete")}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Sends report files taken offline or before signing in, once signed in. */
export function UploadPending() {
  const sync = useSync();
  useEffect(() => {
    if (!sync.user) return;
    let stop = false;
    void (async () => {
      for (const p of pendingUploads(getFamily())) {
        if (stop) return;
        const blob = await getLocal(p.ref.id);
        if (!blob) continue; // taken on another phone that has not uploaded yet
        if (!(await upload(p.memberId, p.ref, blob))) markCloud(p.memberId, p.entry.id, p.ref.id);
      }
    })();
    return () => {
      stop = true;
    };
  }, [sync.user, sync.lastSync]);
  return null;
}

