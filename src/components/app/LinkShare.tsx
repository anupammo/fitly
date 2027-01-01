"use client";
// Sharing a link to Fitly from anywhere: the header button (every page), the homepage "Healthier
// together" section, and any "Share with family" button.
// Order follows how people in India share: the phone's own menu first, WhatsApp next, then the
// rest, plus a QR code for showing someone in person or moving from a laptop to a phone.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getLang, t as tr, useLang } from "@/lib/i18n";
import { countShare, shareLinkTo, tagLink, type LinkShare, type LinkTarget } from "@/lib/share";
import { BRAND } from "@/lib/brand";
import { fx } from "@/lib/useFamily";

/** Pages with a person's own data: share the app itself, never the page address. */
const PRIVATE = ["/today", "/family", "/rewards", "/reminders", "/report", "/dashboard", "/account", "/checkin", "/tracker", "/join", "/settings", "/shopping", "/kitchen", "/challenges", "/growth"];

export const inviteText = () =>
  tr("I'm using Fitly to keep our family healthy: a daily checklist, rewards and reminders. It's free and works in English, Hindi and Bengali. Try it:");

/** A page can offer something better to share than its address (a calculator result). */
let pageShare: LinkShare | null = null;
export const setPageShare = (s: LinkShare | null) => {
  pageShare = s;
};

/** A shared BMI result: its link preview shows the score on the BMI scale (see app/s/og). */
export function bmiShare(bmi: number, name?: string): LinkShare {
  const q = new URLSearchParams({ k: "bmi", n: String(Math.round(bmi * 10)) });
  const by = (name ?? "").trim().split(/\s+/)[0];
  if (by && /^[\p{L} .'-]{1,24}$/u.test(by)) q.set("by", by);
  if (getLang() !== "en") q.set("l", getLang());
  return {
    title: by ? tr("{name}'s BMI: {bmi}", { name: by, bmi: bmi.toFixed(1) }) : tr("My BMI: {bmi}", { bmi: bmi.toFixed(1) }),
    text: tr("I checked my BMI with the Indian guideline on Fitly. Check yours free:"),
    url: `${window.location.origin}/s?${q}`,
  };
}

/** What the header button shares on the page you are on. */
export function currentShare(): { share: LinkShare; invite: boolean } {
  if (pageShare) return { share: pageShare, invite: false };
  const { origin, pathname, search } = window.location;
  const home = { title: "Fitly", text: inviteText(), url: `${origin}/` };
  if (pathname === "/" || PRIVATE.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return { share: home, invite: true };
  // Only the achievement page needs its query; elsewhere it could carry codes or tracking.
  const url = `${origin}${pathname}${pathname === "/s" ? search : ""}`;
  const title = document.title.replace(/\s*\|\s*Fitly\s*$/, "");
  return { share: { title, text: tr("Found this useful on Fitly:") + ` ${title}`, url }, invite: false };
}

const TARGETS: { id: Exclude<LinkTarget, "system">; label: string; color: string; glyph: React.ReactNode }[] = [
  { id: "whatsapp", label: "WhatsApp", color: "#25d366", glyph: <path d="M5 19l1.2-3.6A7 7 0 1 1 9 18.3Z M9.5 9.5c.3 1.8 1.7 3.5 3.8 4.3l1-1 1.6.8c-.2 1-1 1.6-2 1.5-3-.4-5.6-3-6-6-.1-1 .5-1.8 1.5-2l.8 1.6Z" /> },
  { id: "telegram", label: "Telegram", color: "#229ed9", glyph: <path d="M4 11.5 19 5.5l-2.5 13-5-3.6-2.4 2.3.3-3.6 6.6-6-8.2 5Z" /> },
  { id: "facebook", label: "Facebook", color: "#1877f2", glyph: <path d="M13.5 20v-6.5h2.2l.4-2.6h-2.6V9.2c0-.8.3-1.3 1.4-1.3h1.3V5.6a17 17 0 0 0-2-.1c-2 0-3.3 1.2-3.3 3.4v2h-2.2v2.6h2.2V20" /> },
  { id: "x", label: "X", color: "#111", glyph: <path d="M5.5 5h3.6l3.3 4.6L16.4 5h2l-5 5.8 5.6 8.2h-3.6l-3.6-5.1L7.4 19h-2l5.4-6.2Z" /> },
  { id: "linkedin", label: "LinkedIn", color: "#0a66c2", glyph: <path d="M6.5 9.5h2.6V18H6.5Zm1.3-4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm3.2 4h2.5v1.2c.4-.7 1.3-1.4 2.6-1.4 2.7 0 3.2 1.7 3.2 4V18h-2.6v-4.1c0-1 0-2.2-1.4-2.2s-1.6 1-1.6 2.1V18H11Z" /> },
  { id: "email", label: "Email", color: "#ea4335", glyph: <path d="M4.5 7h15v10h-15Zm0 0 7.5 6 7.5-6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /> },
  { id: "sms", label: "SMS", color: "#5b6b73", glyph: <path d="M5 6.5h14v9H10l-4 3v-3H5Z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" /> },
  { id: "copy", label: "Copy link", color: "#0f9d6b", glyph: <path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5l-1 1m1.5 4.5a3.5 3.5 0 0 0-5 0L6 14.5a3.5 3.5 0 0 0 5 5l1-1" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /> },
];

export function TargetIcon({ id, size = 44 }: { id: (typeof TARGETS)[number]["id"]; size?: number }) {
  const t = TARGETS.find((x) => x.id === id)!;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="target-icon">
      <circle cx="12" cy="12" r="12" fill={t.color} />
      <g fill="#fff">{t.glyph}</g>
    </svg>
  );
}

/** A QR code of the link with the Fitly logo in the middle. */
export function QrCode({ url, size = 200 }: { url: string; size?: number }) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    // Loaded only when a QR code is shown. High error correction keeps it readable under the logo.
    void import("qrcode").then((q) =>
      q.toString(url, { type: "svg", errorCorrectionLevel: "H", margin: 1, color: { dark: "#0b3d2c", light: "#ffffff" } }).then((s) => live && setSvg(s)),
    );
    return () => {
      live = false;
    };
  }, [url]);
  return (
    <div className="qr" style={{ width: size, height: size }} role="img" aria-label={tr("QR code to open this link")}>
      {svg ? <div className="qr-svg" dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="skeleton" />}
      <img src="/icons/icon.svg" alt="" className="qr-logo" />
    </div>
  );
}

export function LinkShareSheet({ share, heading, note, campaign = "share", onClose }: { share: LinkShare; heading: string; note?: string; campaign?: string; onClose: () => void }) {
  useLang();
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState(false);
  const [native, setNative] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNative(typeof navigator.share === "function");
    // Keyboard and screen reader: focus moves into the sheet, Escape closes, focus goes back after.
    const before = document.activeElement as HTMLElement | null;
    sheet.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !sheet.current) return;
      const items = [...sheet.current.querySelectorAll<HTMLElement>("button, a[href]")];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = scroll;
      before?.focus?.();
    };
  }, [onClose]);

  const go = async (target: LinkTarget) => {
    const ok = await shareLinkTo(target, share, campaign);
    if (!ok) return;
    countShare();
    if (target === "copy") {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      return;
    }
    fx({ kind: "xp", amount: 10, label: tr("Shared") });
    onClose();
  };

  let host = share.url;
  try {
    host = new URL(share.url).host;
  } catch {}

  // Rendered on <body>: the header's frosted-glass effect would otherwise trap a fixed sheet inside it.
  return createPortal(
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div ref={sheet} className="sheet link-sheet" role="dialog" aria-modal="true" aria-labelledby="link-sheet-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <h2 id="link-sheet-title">{heading}</h2>
        {/* What the other person will see */}
        <div className="link-preview">
          <img src={BRAND.icon} alt="" width={48} height={48} />
          <div>
            <b>{share.title}</b>
            <small>{host}</small>
          </div>
        </div>
        {native && (
          <button type="button" className="btn btn-lg share-main" onClick={() => go("system")}>
            <ShareGlyph /> {tr("Share via other apps")}
          </button>
        )}
        <div className="link-targets">
          {TARGETS.map((x) => (
            <button key={x.id} type="button" onClick={() => go(x.id)} aria-label={x.id === "copy" && copied ? tr("Copied!") : tr(x.label)}>
              <TargetIcon id={x.id} />
              <small aria-live={x.id === "copy" ? "polite" : undefined}>{x.id === "copy" && copied ? tr("Copied!") : tr(x.label)}</small>
            </button>
          ))}
        </div>
        <button type="button" className="link-button qr-toggle" aria-expanded={qr} onClick={() => setQr((v) => !v)}>
          {qr ? tr("Hide QR code") : tr("Show QR code")}
        </button>
        {qr && (
          <div className="qr-box">
            <QrCode url={tagLink(share.url, "qr", campaign)} />
            <p className="muted small">{tr("Point a phone camera at this code to open the link.")}</p>
          </div>
        )}
        {note && <p className="muted small">{note}</p>}
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          {tr("Close")}
        </button>
      </div>
    </div>,
    document.body,
  );
}

export function ShareGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="m8.2 10.8 7.6-4.5M8.2 13.2l7.6 4.5" />
    </svg>
  );
}

/** Header button on every page: shares this page, or the app on personal pages. */
export function HeaderShare() {
  useLang();
  const [open, setOpen] = useState<null | ReturnType<typeof currentShare>>(null);
  return (
    <>
      <button type="button" className="header-share" aria-label={tr("Share")} title={tr("Share")} onClick={() => setOpen(currentShare())}>
        <ShareGlyph size={18} />
      </button>
      {open && (
        <LinkShareSheet
          share={open.share}
          heading={open.invite ? tr("Invite your family to Fitly") : tr("Share this page")}
          note={open.invite ? tr("Only a link to Fitly is shared. Your family's health details stay private.") : undefined}
          campaign={open.invite ? "invite" : "page"}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

/** "Share with family" button that opens the invite sheet straight away. */
export function InviteButton({ className = "btn secondary btn-lg", label }: { className?: string; label?: string }) {
  useLang();
  const [open, setOpen] = useState(false);
  const share = () => ({ title: "Fitly", text: inviteText(), url: `${window.location.origin}/` });
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <ShareGlyph /> {label ?? tr("Share with family")}
      </button>
      {open && <LinkShareSheet share={share()} heading={tr("Invite your family to Fitly")} campaign="invite" onClose={() => setOpen(false)} />}
    </>
  );
}

/** Homepage section: one-tap WhatsApp, more options, and a QR code on large screens. */
export function HomeShare() {
  useLang();
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<string | null>(null);
  useEffect(() => setOrigin(window.location.origin), []);
  const share = { title: "Fitly", text: inviteText(), url: `${origin ?? ""}/` };
  return (
    <section className="section home-share" aria-labelledby="home-share-title">
      <div className="home-share-text">
        <h2 id="home-share-title">{tr("Healthier together")}</h2>
        <p className="lead">{tr("Families who track together keep their streaks longer. Send Fitly to your family group in one tap.")}</p>
        <div className="btn-row">
          <button type="button" className="btn btn-lg btn-whatsapp" onClick={() => void shareLinkTo("whatsapp", share, "home").then((ok) => ok && countShare())}>
            <TargetIcon id="whatsapp" size={24} /> {tr("Share on WhatsApp")}
          </button>
          <button type="button" className="btn secondary btn-lg" onClick={() => setOpen(true)}>
            <ShareGlyph /> {tr("More ways to share")}
          </button>
        </div>
      </div>
      {origin && (
        <div className="home-share-qr">
          <QrCode url={`${origin}/?utm_source=share&utm_medium=qr&utm_campaign=home`} size={168} />
          <p className="muted small">{tr("Scan to open Fitly on your phone")}</p>
        </div>
      )}
      {open && <LinkShareSheet share={share} heading={tr("Invite your family to Fitly")} campaign="home" onClose={() => setOpen(false)} />}
    </section>
  );
}

/** "Share my BMI" button: the link preview shows the score, its category and the BMI scale. */
export function BmiShareButton({ bmi, name, className = "btn secondary" }: { bmi: number; name?: string; className?: string }) {
  useLang();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <ShareGlyph size={16} /> {tr("Share my BMI")}
      </button>
      {open && (
        <LinkShareSheet
          share={bmiShare(bmi, name)}
          heading={tr("Share your BMI")}
          note={tr("The preview shows the BMI number, its category and first name only. Nothing else from Fitly is shared.")}
          campaign="bmi"
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
