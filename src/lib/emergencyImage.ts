"use client";
// The emergency card as a 1080×1920 picture for the lock screen: the top third stays clear for
// the clock, then name, a big blood group, the chosen facts and a QR code whose text any phone
// camera can read without the internet or the app.
import type { Member } from "./family";
import type { CardFact } from "./medical";
import { font, roundRect, wrap } from "./share";

export async function emergencyImage(m: Member, facts: CardFact[], qrText: string, labels: { title: string; scan: string; updated: string }): Promise<Blob | null> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const pad = 70;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#3a0710");
  bg.addColorStop(0.35, "#120608");
  bg.addColorStop(1, "#0c0c0f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Clear of the lock-screen clock.
  let y = 600;
  roundRect(ctx, pad, y, W - pad * 2, 1220, 40);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // Red band with the title.
  ctx.save();
  roundRect(ctx, pad, y, W - pad * 2, 120, 40);
  ctx.clip();
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(pad, y, W - pad * 2, 120);
  ctx.restore();
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(pad, y + 80, W - pad * 2, 40);
  ctx.fillStyle = "#fff";
  ctx.font = font(800, 48);
  ctx.textBaseline = "middle";
  ctx.fillText(`✚ ${labels.title}`, pad + 40, y + 62);
  ctx.textBaseline = "alphabetic";
  y += 200;

  const inner = pad + 40;
  const blood = facts.find((f) => f.key === "blood");
  const right = W - pad - 40;
  if (blood) {
    // Blood group badge on the right.
    ctx.beginPath();
    ctx.arc(right - 95, y + 10, 95, 0, Math.PI * 2);
    ctx.fillStyle = "#c8102e";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = font(900, blood.value.length > 2 ? 70 : 84);
    ctx.fillText(blood.value, right - 95, y + 38);
    ctx.font = font(700, 22);
    ctx.fillText("BLOOD", right - 95, y - 34);
    ctx.textAlign = "left";
  }
  const nameW = W - inner * 2 - (blood ? 220 : 0);
  ctx.fillStyle = "#14141a";
  ctx.font = font(800, 64);
  const nameLines = wrap(ctx, m.name, nameW, 2);
  for (const l of nameLines) {
    ctx.fillText(l, inner, y);
    y += 70;
  }
  const age = facts.find((f) => f.key === "age");
  if (age) {
    ctx.font = font(500, 34);
    ctx.fillStyle = "#555";
    ctx.fillText(age.value, inner, y);
  }
  y = Math.max(y + 30, blood ? 960 : y + 30);

  // The rest of the facts, leaving room for the QR code at the bottom.
  const qrSize = 230;
  const limit = 600 + 1220 - qrSize - 70;
  const rows = facts.filter((f) => f.key !== "blood" && f.key !== "age");
  for (const f of rows) {
    if (y > limit - 60) break;
    ctx.font = font(700, 26);
    ctx.fillStyle = f.key === "allergies" ? "#c8102e" : "#777";
    ctx.fillText(f.label.toUpperCase(), inner, y);
    y += 40;
    ctx.font = font(f.key === "contacts" ? 700 : 500, 34);
    ctx.fillStyle = "#14141a";
    for (const l of wrap(ctx, f.value, W - inner * 2, f.key === "notes" ? 2 : 3)) {
      if (y > limit) break;
      ctx.fillText(l, inner, y);
      y += 42;
    }
    y += 12;
  }

  // QR code with the same text.
  const qy = 600 + 1220 - qrSize - 40;
  try {
    const QR = await import("qrcode");
    const qr = document.createElement("canvas");
    await QR.toCanvas(qr, qrText, { width: qrSize, margin: 0, errorCorrectionLevel: "L", color: { dark: "#14141a", light: "#ffffff" } });
    ctx.drawImage(qr, inner, qy, qrSize, qrSize);
    ctx.font = font(600, 28);
    ctx.fillStyle = "#555";
    const tx = inner + qrSize + 40;
    for (const [i, l] of wrap(ctx, labels.scan, right - tx, 3).entries()) ctx.fillText(l, tx, qy + 60 + i * 38);
    ctx.font = font(500, 24);
    ctx.fillStyle = "#888";
    ctx.fillText(labels.updated, tx, qy + qrSize - 10);
  } catch {
    // Without the QR code the card still has everything written on it.
  }
  return new Promise((res) => canvas.toBlob((b) => res(b), "image/png"));
}
