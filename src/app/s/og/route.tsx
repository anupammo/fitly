// The preview image WhatsApp, Facebook and X show for a shared achievement link.
import { ogImage, type Accent } from "@/lib/og";
import type { IconName } from "@/lib/family";
import { readShare } from "../share";
import { ogBmi } from "@/lib/ogBmi";

const LOOK: Record<string, { icon: IconName; accent: Accent; chip: string; label: string }> = {
  streak: { icon: "flame", accent: "orange", chip: "Health streak", label: "days in a row" },
  level: { icon: "star", accent: "gold", chip: "Level up", label: "healthy-habit level" },
  perfect: { icon: "medal", accent: "green", chip: "Perfect day", label: "of today's tasks done" },
  week: { icon: "gauge", accent: "blue", chip: "Weekly report", label: "of family goals hit" },
  badge: { icon: "trophy", accent: "gold", chip: "Badge earned", label: "new badge" },
  challenge: { icon: "rocket", accent: "rose", chip: "Family challenge", label: "of the family goal" },
};

export async function GET(req: Request) {
  const q = Object.fromEntries(new URL(req.url).searchParams);
  const s = readShare(q, true);
  if (q.k === "bmi") {
    const raw = String(q.by ?? "").slice(0, 24);
    const who = /^[A-Za-z .'-]{1,24}$/.test(raw) ? raw.trim() : null;
    return ogBmi(Number(s.big), who, { "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable" });
  }
  const look = LOOK[String(q.k)] ?? { icon: "heart" as IconName, accent: "green" as Accent, chip: "Fitly", label: "" };
  const big = q.k === "level" ? String(Math.max(0, Math.min(999, Number(q.n) || 0))) : q.k === "badge" ? "" : s.big;
  return ogImage(
    {
      chip: look.chip,
      title: s.title,
      sub: `${s.sub}. Join free and build healthy habits together.`,
      icon: look.icon,
      accent: look.accent,
      stat: big ? { value: big, label: look.label } : undefined,
    },
    { "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable" },
  );
}
