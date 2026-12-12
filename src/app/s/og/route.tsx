// The preview image WhatsApp, Facebook and X show for a shared achievement link.
import { ImageResponse } from "next/og";
import { readShare } from "../share";
import { LOGO_SVG_URI } from "@/lib/brand";

export async function GET(req: Request) {
  const q = Object.fromEntries(new URL(req.url).searchParams);
  const s = readShare(q, true);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", background: "linear-gradient(135deg, #0f9d6b, #0b5f73)", color: "white", fontFamily: "sans-serif", padding: 60 }}>
        <div style={{ fontSize: 120, fontWeight: 800, display: "flex" }}>{s.big}</div>
        <div style={{ fontSize: 52, fontWeight: 800, textAlign: "center", marginTop: 10, display: "flex" }}>{s.title}</div>
        <div style={{ fontSize: 30, opacity: 0.9, textAlign: "center", marginTop: 16, display: "flex" }}>{s.sub}</div>
        <div style={{ position: "absolute", bottom: 32, left: 60, fontSize: 44, fontWeight: 800, display: "flex", alignItems: "center" }}>
          <img src={LOGO_SVG_URI} width={64} height={64} alt="" style={{ marginRight: 16 }} />
          <span>Fit</span>
          <span style={{ color: "#ffd166", marginLeft: "-0.1em" }}>ly</span>
        </div>
        <div style={{ position: "absolute", bottom: 44, right: 60, fontSize: 26, opacity: 0.9, display: "flex" }}>Free health app for Indian families</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, immutable" } },
  );
}
