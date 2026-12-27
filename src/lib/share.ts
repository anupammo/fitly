"use client";
// Sharing achievements: a 4:5 image card for WhatsApp Status, Instagram and Facebook, and a link
// whose preview (the /s page) shows the same achievement and invites friends to start.
import { updateFamily } from "./useFamily";
import { BRAND } from "./brand";
import { getLang, locale, t } from "./i18n";
import { SHARE_LOOK } from "./shareLook";
import type { IconName } from "./family";

export type ShareKind = "streak" | "badge" | "level" | "perfect" | "week" | "challenge";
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
  /** Challenge kind (for the link preview). */
  challenge?: string;
  by?: string;
  emoji: string;
  /** 3D icon on the card; defaults by kind (badges pass their own). */
  icon?: IconName;
};

/** The link friends open. Only plain names go into the URL; others are left out. */
export function shareLink(spec: ShareSpec, origin = window.location.origin): string {
  const q = new URLSearchParams({ k: spec.kind });
  if (spec.n !== undefined) q.set("n", String(spec.n));
  if (spec.badge) q.set("b", spec.badge);
  if (spec.challenge) q.set("c", spec.challenge);
  const by = (spec.by ?? "").split(" ")[0];
  if (by && /^[\p{L} .'-]{1,24}$/u.test(by)) q.set("by", by);
  if (getLang() !== "en") q.set("l", getLang());
  return `${origin}/s?${q}`;
}

export function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, max = 3): string[] {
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
  if (lines.length > max) {
    const cut = lines.slice(0, max);
    cut[max - 1] = `${cut[max - 1].replace(/\s+\S*$/, "")}…`;
    return cut;
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const FONT = `"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Bengali", "Noto Sans Devanagari", sans-serif`;
export const font = (w: number, px: number) => `${w} ${px}px ${FONT}`;

export type ShareFormat = "post" | "story";

/**
 * Draw the card. "post" is 1080×1350 (4:5) for Instagram feed, Facebook and WhatsApp chats;
 * "story" is 1080×1920 (9:16) for WhatsApp Status and Instagram or Facebook Stories, with the
 * same layout moved clear of the top and bottom bars those apps draw over a story.
 */
export async function shareImage(spec: ShareSpec, footer: string, format: ShareFormat = "post"): Promise<Blob | null> {
  const story = format === "story";
  const W = 1080;
  const H = story ? 1920 : 1350;
  const top = story ? 200 : 0; // clear of the profile row and progress bar
  const bottom = story ? 220 : 0; // clear of the reply box
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const look = SHARE_LOOK[spec.kind] ?? SHARE_LOOK.streak;
  const icon = spec.icon ?? look.icon;
  const pad = 72;

  // Background: deep brand gradient with two soft glows.
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, "#04140f");
  bg.addColorStop(0.5, "#082a22");
  bg.addColorStop(1, "#0b3442");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  glow(W * 0.82, 300, 620, `${look.b}66`);
  glow(80, H - 120, 560, "rgba(15,157,107,0.30)");
  const accent = ctx.createLinearGradient(0, 0, W, 0);
  accent.addColorStop(0, look.a);
  accent.addColorStop(1, look.b);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, 10);

  const [logo, art] = await Promise.all([loadImage(BRAND.icon), loadImage(`/i3d/${icon}`)]);

  // Header: logo + word mark, and the kind of achievement as a chip.
  let x = pad;
  if (logo) {
    ctx.drawImage(logo, x, top + 64, 76, 76);
    x += 96;
  }
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = font(800, 58);
  ctx.fillStyle = "#fff";
  ctx.fillText("Fit", x, top + 122);
  ctx.fillStyle = "#ffd166";
  ctx.fillText("ly", x + ctx.measureText("Fit").width, top + 122);
  const chip = t(look.chip).toUpperCase();
  ctx.font = font(700, 26);
  const cw = ctx.measureText(chip).width + 48;
  roundRect(ctx, W - pad - cw, top + 78, cw, 50, 25);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = "#1c1206";
  ctx.textAlign = "center";
  ctx.fillText(chip, W - pad - cw / 2, top + 112);

  // Glass card with the icon, the number and the words.
  const cx = pad;
  const cy = top + 190;
  const cwid = W - pad * 2;
  const ch = story ? 980 : 800;
  roundRect(ctx, cx, cy, cwid, ch, 56);
  const glass = ctx.createLinearGradient(0, cy, 0, cy + ch);
  glass.addColorStop(0, "rgba(255,255,255,0.13)");
  glass.addColorStop(1, "rgba(255,255,255,0.04)");
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = font(800, 62);
  const titleLines = wrap(ctx, spec.title, cwid - 120, 3);
  ctx.font = font(500, 36);
  const subLines = wrap(ctx, spec.sub, cwid - 140, 2);
  const hasNum = spec.n !== undefined;
  const iconSize = hasNum ? 210 : 280;
  const blockH = iconSize + (hasNum ? 250 : 30) + titleLines.length * 74 + 20 + subLines.length * 48;
  let y = cy + Math.max(50, (ch - blockH) / 2);

  if (art) ctx.drawImage(art, W / 2 - iconSize / 2, y, iconSize, iconSize);
  else {
    ctx.font = font(400, iconSize * 0.75);
    ctx.fillText(spec.emoji, W / 2, y + iconSize * 0.8);
  }
  y += iconSize;
  if (hasNum) {
    ctx.font = font(800, 190);
    const numText = spec.kind === "week" || spec.kind === "challenge" ? `${spec.n}%` : String(spec.n);
    const tw = ctx.measureText(numText).width;
    const ng = ctx.createLinearGradient(W / 2 - tw / 2, 0, W / 2 + tw / 2, 0);
    ng.addColorStop(0, look.a);
    ng.addColorStop(1, look.b);
    ctx.fillStyle = ng;
    ctx.fillText(numText, W / 2, y + 175);
    ctx.font = font(600, 34);
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    if (look.unit) ctx.fillText(t(look.unit), W / 2, y + 228);
    y += 250;
  } else y += 30;
  ctx.fillStyle = "#fff";
  ctx.font = font(800, 62);
  for (const l of titleLines) {
    y += 74;
    ctx.fillText(l, W / 2, y - 14);
  }
  y += 20;
  ctx.font = font(500, 36);
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  for (const l of subLines) {
    y += 48;
    ctx.fillText(l, W / 2, y - 10);
  }

  // Footer: who, when, and a QR code friends can scan to start.
  const qrSize = 210;
  const qy = H - pad - qrSize - 20 - bottom;
  const link = shareLink(spec);
  try {
    const QR = await import("qrcode");
    const qr = document.createElement("canvas");
    await QR.toCanvas(qr, link, { width: qrSize - 24, margin: 0, errorCorrectionLevel: "M", color: { dark: "#062b16", light: "#ffffff" } });
    roundRect(ctx, W - pad - qrSize, qy, qrSize, qrSize, 28);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.drawImage(qr, W - pad - qrSize + 12, qy + 12);
    ctx.font = font(600, 24);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.textAlign = "center";
    ctx.fillText(t("Scan to join free"), W - pad - qrSize / 2, qy + qrSize + 36);
  } catch {
    // No QR code offline; the link in the message still works.
  }
  ctx.textAlign = "left";
  const by = (spec.by ?? "").trim();
  let fy = qy + 50;
  if (by) {
    ctx.font = font(800, 44);
    ctx.fillStyle = "#fff";
    ctx.fillText(by.length > 22 ? `${by.slice(0, 21)}…` : by, pad, fy);
    fy += 50;
  }
  ctx.font = font(500, 30);
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.fillText(new Date().toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }), pad, fy);
  fy += 64;
  ctx.font = font(700, 30);
  ctx.fillStyle = look.a;
  ctx.fillText(footer, pad, fy, W - pad * 3 - qrSize);
  fy += 42;
  ctx.font = font(500, 26);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillText(window.location.host, pad, fy);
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
export async function shareTo(target: ShareTarget, spec: ShareSpec, text: string, footer: string, format: ShareFormat = "post"): Promise<boolean> {
  const url = tagLink(shareLink(spec), target === "system" ? "native" : target, "achievement");
  const msg = `${text} ${url}`;
  try {
    if (target === "system") {
      const blob = await shareImage(spec, footer, format);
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
      const blob = await shareImage(spec, footer, format);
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
