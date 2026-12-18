// "Fitu", Fitly's coach: a glossy vector character whose face and arms follow the mood.
import type { Mood } from "@/lib/family";
import { t as tr, useLang } from "@/lib/i18n";

export default function Mascot({ mood = "wave", size = 88 }: { mood?: Mood; size?: number }) {
  const eyes =
    mood === "sleepy" ? (
      <g stroke="#0b3d2c" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M37 50q4 3 8 0" />
        <path d="M55 50q4 3 8 0" />
      </g>
    ) : mood === "proud" ? (
      <g stroke="#0b3d2c" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M37 51q4-5 8 0" />
        <path d="M55 51q4-5 8 0" />
      </g>
    ) : (
      <g fill="#0b3d2c">
        <ellipse cx="41" cy="49" rx="3.6" ry={mood === "worried" ? 4.6 : 4.2} />
        <ellipse cx="59" cy="49" rx="3.6" ry={mood === "worried" ? 4.6 : 4.2} />
        <circle cx="42.3" cy="47.5" r="1.3" fill="#fff" />
        <circle cx="60.3" cy="47.5" r="1.3" fill="#fff" />
      </g>
    );
  const mouth =
    mood === "worried" ? (
      <path d="M44 64q6-5 12 0" stroke="#0b3d2c" strokeWidth="3" strokeLinecap="round" fill="none" />
    ) : mood === "sleepy" ? (
      <ellipse cx="50" cy="63" rx="3" ry="2.4" fill="#0b3d2c" />
    ) : (
      <path d="M42 59q8 9 16 0Z" fill="#0b3d2c" stroke="#0b3d2c" strokeWidth="2" strokeLinejoin="round" />
    );
  const up = mood === "cheer" || mood === "proud";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`mascot mood-${mood}`} aria-hidden>
      <defs>
        <linearGradient id="fitu-body" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#7ef0b4" />
          <stop offset="1" stopColor="#0f9d6b" />
        </linearGradient>
        <radialGradient id="fitu-shine" cx="0.35" cy="0.2" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="94" rx="24" ry="4" fill="#000" opacity="0.12" />
      {/* arms */}
      <g stroke="#0f9d6b" strokeWidth="7" strokeLinecap="round" fill="none" className="mascot-arms">
        {up ? (
          <>
            <path d="M24 56 12 36" />
            <path d="M76 56 88 36" />
          </>
        ) : mood === "wave" ? (
          <>
            <path d="M24 60 14 70" />
            <path className="mascot-wave" d="M76 56 90 40" />
          </>
        ) : (
          <>
            <path d="M24 60 15 72" />
            <path d="M76 60 85 72" />
          </>
        )}
      </g>
      {/* leaf */}
      <path d="M50 22c-2-9 4-16 14-17 0 10-6 16-14 17Z" fill="#3cbf63" />
      <path d="M50 22c0-5 3-9 8-12" stroke="#1d7a3e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {/* body */}
      <path d="M50 20c19 0 30 15 30 36 0 20-13 33-30 33S20 76 20 56c0-21 11-36 30-36Z" fill="url(#fitu-body)" />
      <path d="M50 20c19 0 30 15 30 36 0 20-13 33-30 33S20 76 20 56c0-21 11-36 30-36Z" fill="url(#fitu-shine)" />
      <ellipse cx="34" cy="58" rx="5" ry="3" fill="#ff8fa3" opacity="0.55" />
      <ellipse cx="66" cy="58" rx="5" ry="3" fill="#ff8fa3" opacity="0.55" />
      {eyes}
      {mouth}
      {mood === "sleepy" && (
        <text x="76" y="26" fontSize="12" fontWeight="800" fill="#7c3aed" fontFamily="system-ui, sans-serif">
          z
        </text>
      )}
    </svg>
  );
}

export function CoachBubble({ mood, text }: { mood: Mood; text: string }) {
  useLang();
  return (
    <div className="coach">
      <Mascot mood={mood} size={64} />
      <p className="coach-bubble" aria-live="polite">
        {tr(text)}
      </p>
    </div>
  );
}
