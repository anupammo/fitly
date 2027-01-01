// Link preview for a shared BMI result (1200×630): the score large, its category in colour, and the
// Asian-Indian BMI scale with a marker, so the post reads like a clean health report, not an ad.
import { ImageResponse } from "next/og";
import { BRAND, LOGO_SVG_URI } from "./brand";
import { SITE } from "./site";
import { ogFonts } from "./og";

export type BmiBand = { name: string; from: number; to: number; color: string; note: string };

/** Asian-Indian cut-offs (Consensus Statement for India, 2009). */
export const BMI_BANDS: BmiBand[] = [
  { name: "Underweight", from: 12, to: 18.5, color: "#60a5fa", note: "Below the healthy range" },
  { name: "Healthy", from: 18.5, to: 23, color: "#34d399", note: "In the healthy range" },
  { name: "Overweight", from: 23, to: 25, color: "#fbbf24", note: "Slightly above the healthy range" },
  { name: "Obese", from: 25, to: 40, color: "#f87171", note: "Well above the healthy range" },
];
export const bmiBand = (b: number) => BMI_BANDS.find((x) => b < x.to) ?? BMI_BANDS[BMI_BANDS.length - 1];

const MIN = 14;
const MAX = 36;
const W = 1056; // scale width
const pos = (b: number) => Math.round(((Math.max(MIN, Math.min(MAX, b)) - MIN) / (MAX - MIN)) * W);

export function ogBmi(bmi: number, who: string | null, headers: Record<string, string>) {
  const band = bmiBand(bmi);
  const x = pos(bmi);
  const host = SITE.url.replace(/^https?:\/\//, "");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", fontFamily: "Inter, sans-serif", color: "#0f172a", background: "#f8fafc", padding: "44px 72px 40px" }}>
        <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 10, display: "flex", background: `linear-gradient(90deg, #0f9d6b, ${band.color})` }} />
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <img src={LOGO_SVG_URI} width={52} height={52} alt="" />
            <div style={{ display: "flex", fontSize: 38, fontWeight: 800, marginLeft: 14, letterSpacing: -1, color: "#0b3d2c" }}>
              <span>Fit</span>
              <span style={{ color: "#0f9d6b" }}>ly</span>
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 22, fontWeight: 600, letterSpacing: 3, color: "#475569" }}>BMI CHECK</div>
        </div>

        {/* Score */}
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: 40 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 30, fontWeight: 600, color: "#475569" }}>{who ? `${who}'s Body Mass Index` : "Body Mass Index"}</div>
            <div style={{ display: "flex", alignItems: "baseline", marginTop: 4 }}>
              <div style={{ display: "flex", fontSize: 168, fontWeight: 800, letterSpacing: -6, lineHeight: 1, color: "#0f172a" }}>{bmi.toFixed(1)}</div>
              <div style={{ display: "flex", fontSize: 30, fontWeight: 600, color: "#64748b", marginLeft: 16 }}>kg/m²</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: "auto", alignItems: "flex-end", marginBottom: 18 }}>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: "#0f172a", padding: "12px 30px", borderRadius: 999, background: band.color }}>{band.name}</div>
            <div style={{ display: "flex", fontSize: 26, color: "#475569", marginTop: 12 }}>{band.note}</div>
          </div>
        </div>

        {/* Scale */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 34, width: W }}>
          <div style={{ display: "flex", position: "relative", height: 30, fontSize: 22, color: "#64748b", fontWeight: 600 }}>
            {[18.5, 23, 25].map((v) => (
              <div key={v} style={{ position: "absolute", left: pos(v) - 30, width: 60, display: "flex", justifyContent: "center" }}>
                {String(v)}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", position: "relative", height: 56, alignItems: "center" }}>
            <div style={{ display: "flex", width: W, height: 30, borderRadius: 15, overflow: "hidden" }}>
              {BMI_BANDS.map((b) => (
                <div key={b.name} style={{ display: "flex", width: pos(b.to) - pos(b.from), background: b.color, opacity: b === band ? 1 : 0.35 }} />
              ))}
            </div>
            <div style={{ position: "absolute", left: x - 26, top: 2, width: 52, height: 52, borderRadius: 26, background: "#ffffff", border: "9px solid #0f172a", boxShadow: "0 4px 12px rgba(15,23,42,0.3)", display: "flex" }} />
          </div>
          <div style={{ display: "flex", position: "relative", height: 34, marginTop: 6, fontSize: 21 }}>
            {BMI_BANDS.map((b) => {
              const mid = (pos(b.from) + pos(b.to)) / 2;
              return (
                <div key={b.name} style={{ position: "absolute", left: mid - 80, width: 160, display: "flex", justifyContent: "center", fontWeight: b === band ? 800 : 600, color: b === band ? "#0f172a" : "#94a3b8" }}>
                  {b.name}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", fontSize: 22, color: "#64748b" }}>
          <div style={{ display: "flex" }}>Asian-Indian BMI guideline · a screening number, not a diagnosis</div>
          <div style={{ display: "flex", fontWeight: 600, color: "#0f9d6b" }}>Check yours free · {host}</div>
        </div>
      </div>
    ),
    { ...BRAND.ogSize, headers, fonts: ogFonts() },
  );
}
