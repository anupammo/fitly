// One design for every link preview (WhatsApp, Facebook, X, LinkedIn, Telegram): 1200×630, dark brand
// background, the logo, a coloured chip for the kind of page, a big title, and a glass tile with a
// 3D icon and the key number. Each page type gets its own accent colour so a feed of Fitly links
// still looks varied. Server only (rendered with next/og).
import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isValidElement, type ReactNode } from "react";
import type { Metadata } from "next";
import Icon3D from "@/components/Icon3D";
import type { IconName } from "./family";
import { BRAND, LOGO_SVG_URI } from "./brand";
import { SITE } from "./site";

export type Accent = "green" | "blue" | "orange" | "purple" | "gold" | "rose";

const ACCENTS: Record<Accent, { a: string; b: string; ink: string; glow: string }> = {
  green: { a: "#34d399", b: "#0f9d6b", ink: "#052e22", glow: "rgba(52,211,153,0.35)" },
  blue: { a: "#7dd3fc", b: "#2563eb", ink: "#0b1f4d", glow: "rgba(96,165,250,0.35)" },
  orange: { a: "#fdba74", b: "#ea580c", ink: "#431407", glow: "rgba(251,146,60,0.35)" },
  purple: { a: "#c4b5fd", b: "#7c3aed", ink: "#2e1065", glow: "rgba(167,139,250,0.35)" },
  gold: { a: "#fde68a", b: "#d97706", ink: "#422006", glow: "rgba(251,191,36,0.38)" },
  rose: { a: "#fda4af", b: "#e11d48", ink: "#4c0519", glow: "rgba(251,113,133,0.35)" },
};

export type OgCard = {
  /** Small label in the chip, e.g. "FREE CALCULATOR". */
  chip: string;
  title: string;
  sub?: string;
  icon: IconName;
  accent: Accent;
  /** Big number in the tile, e.g. "195" with label "kcal per katori". */
  stat?: { value: string; label: string };
  /** Extra facts under the subtitle, e.g. ["4 g protein", "43 g carbs"]. */
  facts?: string[];
};

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const attr = (k: string) => (k === "className" ? "class" : /^(viewBox|gradientUnits|stdDeviation|dx|dy)$/.test(k) ? k : k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`));

/** Plain SVG markup from the icon's React elements (enough for our own static SVG, no hooks or events). */
export function svgMarkup(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return esc(String(node));
  if (Array.isArray(node)) return node.map(svgMarkup).join("");
  if (!isValidElement(node)) return "";
  const { type, props } = node as { type: unknown; props: Record<string, unknown> & { children?: ReactNode } };
  if (typeof type === "function") return svgMarkup((type as (p: unknown) => ReactNode)(props));
  if (typeof type !== "string") return svgMarkup(props.children);
  const attrs = Object.entries(props)
    .filter(([k, v]) => k !== "children" && v !== undefined && v !== null && v !== false && typeof v !== "function" && typeof v !== "object")
    .map(([k, v]) => ` ${attr(k)}="${esc(String(v === true ? "" : v))}"`)
    .join("");
  return `<${type}${attrs}>${svgMarkup(props.children)}</${type}>`;
}

/** A 3D icon as an <img> source. The image renderer draws SVG files but not React components. */
export function iconUri(name: IconName, size = 220): string {
  const svg = svgMarkup(<Icon3D name={name} size={size} />).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

// The preview font only has Latin letters, so other scripts are dropped rather than drawn as boxes.
const latin = (s: string) =>
  s
    .replace(/[^\u0000-ɏ‑–—‘’“”…·]/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\(\s*\)/g, "")
    .trim();
/** Keep "12-day" and "cut-off" on one line: a non-breaking hyphen between letters or digits. */
const keepWords = (s: string) => s.replace(/(\w)-(\w)/g, "$1‑$2");
/** Cut long text at a word, with an ellipsis. */
const clip = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, "")}…`);

const host = () => SITE.url.replace(/^https?:\/\//, "");

type Font = { name: string; data: Buffer; weight: 400 | 600 | 800; style: "normal" };
let fonts: Font[] | null = null;
/** Inter in three weights (assets/fonts, SIL Open Font License). Without them titles would not be bold. */
export function ogFonts(): Font[] {
  if (fonts) return fonts;
  try {
    const load = (file: string) => readFileSync(join(process.cwd(), "assets", "fonts", file));
    fonts = [
      { name: "Inter", data: load("Inter-Regular.ttf"), weight: 400, style: "normal" },
      { name: "Inter", data: load("Inter-SemiBold.ttf"), weight: 600, style: "normal" },
      { name: "Inter", data: load("Inter-ExtraBold.ttf"), weight: 800, style: "normal" },
    ];
  } catch {
    fonts = []; // fall back to the built-in font
  }
  return fonts;
}

export function ogImage(card: OgCard, headers: Record<string, string> = { "Cache-Control": "public, max-age=86400" }) {
  const c = ACCENTS[card.accent];
  const title = keepWords(latin(card.title));
  const sub = card.sub ? clip(latin(card.sub), title.length > 36 ? 110 : 170) : "";
  const big = title.length > 60 ? 54 : title.length > 36 ? 64 : 76;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Inter, sans-serif", color: "white",
          background: "linear-gradient(135deg, #04140f 0%, #082a22 45%, #0b3442 100%)",
        }}
      >
        {/* Glows */}
        <div style={{ position: "absolute", top: -220, right: -160, width: 760, height: 760, borderRadius: 760, background: `radial-gradient(circle, ${c.glow} 0%, rgba(0,0,0,0) 65%)`, display: "flex" }} />
        <div style={{ position: "absolute", bottom: -300, left: -200, width: 700, height: 700, borderRadius: 700, background: "radial-gradient(circle, rgba(15,157,107,0.28) 0%, rgba(0,0,0,0) 65%)", display: "flex" }} />
        {/* Accent bar */}
        <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 8, background: `linear-gradient(90deg, ${c.a}, ${c.b})`, display: "flex" }} />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 0 48px 72px", width: 760 }}>
          {/* Brand */}
          <div style={{ display: "flex", alignItems: "center" }}>
            <img src={LOGO_SVG_URI} width={60} height={60} alt="" />
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800, marginLeft: 16, letterSpacing: -1 }}>
              <span>Fit</span>
              <span style={{ color: "#ffd166" }}>ly</span>
            </div>
            <div
              style={{
                display: "flex", marginLeft: 24, padding: "8px 18px", borderRadius: 999, fontSize: 20, fontWeight: 600, letterSpacing: 2,
                color: c.ink, background: `linear-gradient(90deg, ${c.a}, ${c.b})`,
              }}
            >
              {latin(card.chip).toUpperCase()}
            </div>
          </div>

          {/* Title block */}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: big, fontWeight: 800, lineHeight: 1.06, letterSpacing: -1.5 }}>{title}</div>
            {sub && <div style={{ display: "flex", fontSize: 28, lineHeight: 1.35, color: "rgba(255,255,255,0.78)", marginTop: 18 }}>{sub}</div>}
            {card.facts && card.facts.length > 0 && (
              <div style={{ display: "flex", marginTop: 22 }}>
                {card.facts.slice(0, 4).map((f) => (
                  <div key={f} style={{ display: "flex", fontSize: 22, fontWeight: 600, padding: "8px 16px", marginRight: 10, borderRadius: 14, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.14)" }}>
                    {latin(f)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{ display: "flex", alignItems: "center", fontSize: 22, color: "rgba(255,255,255,0.7)" }}>
            <span style={{ display: "flex", color: c.a, fontWeight: 600 }}>{host()}</span>
            <span style={{ display: "flex", margin: "0 14px" }}>·</span>
            <span style={{ display: "flex" }}>Free · No sign-up · English, Hindi, Bengali</span>
          </div>
        </div>

        {/* Hero tile */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 440 }}>
          <div
            style={{
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 360, height: 400, borderRadius: 44,
              background: "linear-gradient(160deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))", border: "1px solid rgba(255,255,255,0.18)",
              boxShadow: "0 30px 60px rgba(0,0,0,0.35)",
            }}
          >
            <img src={iconUri(card.icon, card.stat ? 170 : 230)} width={card.stat ? 170 : 230} height={card.stat ? 170 : 230} alt="" />
            {card.stat && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 8 }}>
                <div style={{ display: "flex", fontSize: card.stat.value.length > 6 ? 56 : 84, fontWeight: 800, letterSpacing: -2, color: c.a }}>{latin(card.stat.value)}</div>
                <div style={{ display: "flex", fontSize: 24, color: "rgba(255,255,255,0.8)", marginTop: 2, textAlign: "center", maxWidth: 300 }}>{latin(card.stat.label)}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    { ...BRAND.ogSize, headers, fonts: ogFonts() },
  );
}

/** Open Graph and X card tags for a page, pointing at its own preview image. */
export function shareMeta({ title, description, image, alt, type = "website" }: { title: string; description: string; image: string; alt?: string; type?: "website" | "article" }): Pick<Metadata, "openGraph" | "twitter"> {
  const img = { url: image, ...BRAND.ogSize, alt: alt ?? title };
  return {
    openGraph: { title, description, type, siteName: SITE.name, locale: "en_IN", images: [img] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
