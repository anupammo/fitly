"use client";
// Sharing achievements: a square image card for WhatsApp Status, Instagram and Facebook, and a link
// whose preview (the /s page) shows the same achievement and invites friends to start.
import { updateFamily } from "./useFamily";
import { BRAND } from "./brand";

export type ShareKind = "streak" | "badge" | "level" | "perfect" | "week";
export type ShareSpec = {
  kind: ShareKind;
  /** Big number on the card: streak days, level, score. */
  n?: number;
  /** Main line, already translated. */
  title: string;
  /** Second line, already translated. */
  sub: string;
  /** Badge id (for the link preview). */
  badge?: string;
  by?: string;
  emoji: string;
};

/** The link friends open. Only plain names go into the URL; others are left out. */
export function shareLink(spec: ShareSpec, origin = window.location.origin): string {
  const q = new URLSearchParams({ k: spec.kind });
  if (spec.n !== undefined) q.set("n", String(spec.n));
  if (spec.badge) q.set("b", spec.badge);
  const by = (spec.by ?? "").split(" ")[0];
  if (by && /^[\p{L} .'-]{1,24}$/u.test(by)) q.set("by", by);
  return `${origin}/s?${q}`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const tryLine = line ? `${line} ${w}` : w;
    if (ctx.measureText(tryLine).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = tryLine;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/** Draw the 1080×1080 card. */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

export async function shareImage(spec: ShareSpec, footer: string): Promise<Blob | null> {
  const size = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#0f9d6b");
  g.addColorStop(1, "#0b5f73");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // Soft circles
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  for (const [x, y, r] of [[900, 160, 260], [120, 980, 300], [980, 900, 140]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const font = (w: number, px: number) => `${w} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Bengali", "Noto Sans Devanagari", sans-serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = font(400, 200);
  ctx.fillText(spec.emoji, size / 2, 330);
  if (spec.n !== undefined) {
    ctx.font = font(800, 220);
    ctx.fillText(String(spec.n), size / 2, 560);
  }
  ctx.font = font(800, 64);
  let y = spec.n !== undefined ? 670 : 520;
  for (const l of wrap(ctx, spec.title, 900)) {
    ctx.fillText(l, size / 2, y);
    y += 78;
  }
  ctx.font = font(500, 40);
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  y += 10;
  for (const l of wrap(ctx, spec.sub, 900)) {
    ctx.fillText(l, size / 2, y);
    y += 52;
  }
  // Brand bar
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, size - 130, size, 130);
  // Logo, then the word mark. Without the logo file (offline, blocked) the word mark still shows.
  const logo = await loadImage(BRAND.icon);
  let x = 60;
  if (logo) {
    ctx.drawImage(logo, x, size - 106, 82, 82);
    x += 100;
  }
  ctx.fillStyle = "#fff";
  ctx.font = font(800, 54);
  ctx.textAlign = "left";
  ctx.fillText("Fit", x, size - 48);
  const fw = ctx.measureText("Fit").width;
  ctx.fillStyle = "#ffd166";
  ctx.fillText("ly", x + fw, size - 48);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = font(500, 34);
  ctx.textAlign = "right";
  ctx.fillText(footer, size - 60, size - 52);
  return new Promise((res) => canvas.toBlob((b) => res(b), "image/png"));
}

/** Count a share once it has been handed to another app (earns the "Inspiration" badge). */
export function countShare() {
  updateFamily((s) => ({ ...s, shares: (s.shares ?? 0) + 1 }));
}

export type ShareTarget = "system" | "whatsapp" | "facebook" | "x" | "copy" | "download";

/** Every app a plain link can go to. */
export type LinkTarget = "system" | "whatsapp" | "telegram" | "facebook" | "x" | "linkedin" | "email" | "sms" | "copy";
export type LinkShare = { title: string; text: string; url: string };

/** Adds where the share went (utm tags), so the owner can see which channel brings new families.
 *  Only Fitly's own links are tagged. */
export function tagLink(url: string, medium: string, campaign = "share"): string {
  try {
    const u = new URL(url, window.location.origin);
    if (u.origin !== window.location.origin) return url;
    u.searchParams.set("utm_source", "share");
    u.searchParams.set("utm_medium", medium);
    u.searchParams.set("utm_campaign", campaign);
    return u.href;
  } catch {
    return url;
  }
}

const isApple = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && "ontouchend" in document;

/** The web address that opens each app's own "share" screen. */
export function targetUrl(target: LinkTarget, s: LinkShare): string | null {
  const msg = `${s.text} ${s.url}`;
  const e = encodeURIComponent;
  switch (target) {
    case "whatsapp":
      return `https://wa.me/?text=${e(msg)}`;
    case "telegram":
      return `https://t.me/share/url?url=${e(s.url)}&text=${e(s.text)}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${e(s.url)}`;
    case "x":
      return `https://x.com/intent/post?text=${e(s.text)}&url=${e(s.url)}`;
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${e(s.url)}`;
    case "email":
      return `mailto:?subject=${e(s.title)}&body=${e(msg)}`;
    case "sms":
      return `sms:${isApple() ? "&" : "?"}body=${e(msg)}`;
    default:
      return null;
  }
}

/** Share a link: the phone's own share menu, an app, or the clipboard. False if cancelled or failed. */
export async function shareLinkTo(target: LinkTarget, share: LinkShare, campaign = "share"): Promise<boolean> {
  const s = { ...share, url: tagLink(share.url, target === "system" ? "native" : target, campaign) };
  try {
    if (target === "system") {
      if (!navigator.share) return false;
      await navigator.share({ title: s.title, text: s.text, url: s.url });
      return true;
    }
    if (target === "copy") {
      await navigator.clipboard.writeText(`${s.text} ${s.url}`);
      return true;
    }
    const href = targetUrl(target, s);
    if (!href) return false;
    if (href.startsWith("mailto:") || href.startsWith("sms:")) window.location.href = href;
    else window.open(href, "_blank", "noopener");
    return true;
  } catch {
    return false; // closed the share menu, or the clipboard was blocked
  }
}

/** Hand the achievement to another app. Returns false if nothing happened (cancelled or failed). */
export async function shareTo(target: ShareTarget, spec: ShareSpec, text: string, footer: string): Promise<boolean> {
  const url = tagLink(shareLink(spec), target === "system" ? "native" : target, "achievement");
  const msg = `${text} ${url}`;
  try {
    if (target === "system") {
      const blob = await shareImage(spec, footer);
      const file = blob ? new File([blob], "fitly.png", { type: "image/png" }) : null;
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: msg });
        return true;
      }
      if (navigator.share) {
        await navigator.share({ text, url });
        return true;
      }
      target = "whatsapp";
    }
    if (target === "whatsapp" || target === "facebook" || target === "x") {
      window.open(targetUrl(target, { title: text, text, url })!, "_blank", "noopener");
      return true;
    }
    if (target === "copy") {
      await navigator.clipboard.writeText(msg);
      return true;
    }
    if (target === "download") {
      const blob = await shareImage(spec, footer);
      if (!blob) return false;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "fitly-achievement.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      return true;
    }
  } catch {
    return false; // user closed the share sheet
  }
  return false;
}
