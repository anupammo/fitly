"use client";
// "Share" button and sheet: a preview of the achievement card and one-tap targets.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { t as tr, useLang } from "@/lib/i18n";
import { countShare, shareImage, shareTo, type ShareFormat, type ShareSpec, type ShareTarget } from "@/lib/share";
import { fx } from "@/lib/useFamily";
import { TargetIcon } from "./LinkShare";

const TARGETS: { id: ShareTarget; label: string }[] = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "facebook", label: "Facebook" },
  { id: "x", label: "X" },
  { id: "copy", label: "Copy link" },
  { id: "download", label: "Save image" },
];

function Glyph({ id }: { id: ShareTarget }) {
  if (id === "whatsapp" || id === "facebook" || id === "x" || id === "copy") return <TargetIcon id={id} size={40} />;
  return (
    <svg width={40} height={40} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#f0642a" />
      <path d="M12 6v8m-3.5-3.5L12 14l3.5-3.5M7 17.5h10" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ShareButton({ spec, text, label, className = "btn btn-ghost btn-sm" }: { spec: ShareSpec; text: string; label?: string; className?: string }) {
  useLang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <span aria-hidden>📣</span> {label ?? tr("Share")}
      </button>
      {open && <ShareSheet spec={spec} text={text} onClose={() => setOpen(false)} />}
    </>
  );
}

export default function ShareSheet({ spec, text, onClose }: { spec: ShareSpec; text: string; onClose: () => void }) {
  useLang();
  const [preview, setPreview] = useState<string | null>(null);
  const [format, setFormat] = useState<ShareFormat>("post");
  const footer = tr("Free health app for Indian families");
  useEffect(() => {
    let url: string | null = null;
    setPreview(null);
    void shareImage(spec, footer, format).then((b) => {
      if (b) setPreview((url = URL.createObjectURL(b)));
    });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (url) URL.revokeObjectURL(url);
    };
  }, [spec, footer, onClose, format]);

  const go = async (target: ShareTarget) => {
    const ok = await shareTo(target, spec, text, footer, format);
    if (!ok) return;
    countShare();
    if (target === "copy") fx({ kind: "toast", text: tr("Link copied. Paste it anywhere to share.") });
    else fx({ kind: "xp", amount: 10, label: tr("Shared") });
    onClose();
  };

  return createPortal(
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="sheet share-sheet" role="dialog" aria-modal="true" aria-label={tr("Share your achievement")} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <h2>{tr("Share your achievement")}</h2>
        <p className="muted small">{tr("Inspire friends and family. Your health details are never shared, only this card.")}</p>
        <div className="share-format" role="radiogroup" aria-label={tr("Card size")}>
          {(
            [
              ["post", "Post", "4:5 · feed and chats"],
              ["story", "Status", "9:16 · Status and Stories"],
            ] as [ShareFormat, string, string][]
          ).map(([id, label, hint]) => (
            <button key={id} type="button" role="radio" aria-checked={format === id} onClick={() => setFormat(id)}>
              <b>{tr(label)}</b>
              <small>{tr(hint)}</small>
            </button>
          ))}
        </div>
        <div className={`share-preview${format === "story" ? " story" : ""}`}>{preview ? <img src={preview} alt={spec.title} /> : <div className="skeleton" />}</div>
        <button type="button" className="btn btn-lg share-main" onClick={() => go("system")}>
          {tr(format === "story" ? "Share to Status and Stories" : "Share to Status, Instagram and more")}
        </button>
        <div className="share-targets">
          {TARGETS.map((x) => (
            <button key={x.id} type="button" onClick={() => go(x.id)}>
              <Glyph id={x.id} />
              <small>{tr(x.label)}</small>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {tr("Close")}
        </button>
      </div>
    </div>,
    document.body,
  );
}
