"use client";
// "Share" button and sheet: a preview of the achievement card and one-tap targets.
import { useEffect, useState } from "react";
import { t as tr, useLang } from "@/lib/i18n";
import { countShare, shareImage, shareTo, type ShareSpec, type ShareTarget } from "@/lib/share";
import { fx } from "@/lib/useFamily";

const TARGETS: { id: ShareTarget; label: string; icon: string }[] = [
  { id: "whatsapp", label: "WhatsApp", icon: "🟢" },
  { id: "facebook", label: "Facebook", icon: "📘" },
  { id: "x", label: "X", icon: "✖️" },
  { id: "copy", label: "Copy link", icon: "🔗" },
  { id: "download", label: "Save image", icon: "⬇️" },
];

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
  const footer = tr("Free health app for Indian families");
  useEffect(() => {
    let url: string | null = null;
    void shareImage(spec, footer).then((b) => {
      if (b) setPreview((url = URL.createObjectURL(b)));
    });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (url) URL.revokeObjectURL(url);
    };
  }, [spec, footer, onClose]);

  const go = async (target: ShareTarget) => {
    const ok = await shareTo(target, spec, text, footer);
    if (!ok) return;
    countShare();
    if (target === "copy") fx({ kind: "toast", text: tr("Link copied. Paste it anywhere to share.") });
    else fx({ kind: "xp", amount: 10, label: tr("Shared") });
    onClose();
  };

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="sheet share-sheet" role="dialog" aria-modal="true" aria-label={tr("Share your achievement")} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <h2>{tr("Share your achievement")}</h2>
        <p className="muted small">{tr("Inspire friends and family. Your health details are never shared, only this card.")}</p>
        <div className="share-preview">{preview ? <img src={preview} alt={spec.title} /> : <div className="skeleton" />}</div>
        <button type="button" className="btn btn-lg share-main" onClick={() => go("system")}>
          {tr("Share to Status, Instagram and more")}
        </button>
        <div className="share-targets">
          {TARGETS.map((x) => (
            <button key={x.id} type="button" onClick={() => go(x.id)}>
              <span aria-hidden>{x.icon}</span>
              <small>{tr(x.label)}</small>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {tr("Close")}
        </button>
      </div>
    </div>
  );
}
