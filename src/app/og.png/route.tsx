// The link-preview picture for every page without one of its own (home, Today, tools, blog...).
// WhatsApp, Facebook, X and Telegram show it when someone shares a Fitly link.
import { ImageResponse } from "next/og";
import { BRAND, LOGO_SVG_URI } from "@/lib/brand";

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", background: "linear-gradient(135deg, #0f9d6b, #0b5f73)", color: "white", fontFamily: "sans-serif" }}>
        <img src={LOGO_SVG_URI} width={200} height={200} alt="" />
        <div style={{ display: "flex", fontSize: 110, fontWeight: 800, marginTop: 24 }}>
          <span>Fit</span>
          <span style={{ color: "#ffd166", marginLeft: "-0.1em" }}>ly</span>
        </div>
        <div style={{ display: "flex", fontSize: 36, opacity: 0.92, marginTop: 8 }}>Free health app for Indian families</div>
        <div style={{ display: "flex", fontSize: 28, opacity: 0.8, marginTop: 14 }}>Daily checklist · Rewards · Reminders · Indian food calories</div>
      </div>
    ),
    { ...BRAND.ogSize, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
