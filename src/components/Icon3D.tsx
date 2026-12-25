// Glossy "3D" vector icons: a gradient body, a soft drop shadow and a top highlight.
// Pure SVG (about 1 KB each), sharp at any size, no images to download.
import type { ReactNode } from "react";
import type { IconName } from "@/lib/family";

type Def = { c: [string, string]; body: (fill: string) => ReactNode; back?: ReactNode; detail?: ReactNode };

const W = "#ffffff";

const DEFS: Record<IconName, Def> = {
  water: {
    c: ["#7fdcff", "#1f6fe0"],
    body: (f) => <path fill={f} d="M32 5C32 5 13 28 13 40a19 19 0 0 0 38 0C51 28 32 5 32 5Z" />,
    detail: <path d="M22 40c0 5 3 9 7 10" stroke={W} strokeWidth="3" strokeLinecap="round" fill="none" opacity=".75" />,
  },
  drop: {
    c: ["#ff9a9a", "#d61f3c"],
    body: (f) => <path fill={f} d="M32 5C32 5 13 28 13 40a19 19 0 0 0 38 0C51 28 32 5 32 5Z" />,
    detail: <path d="M26 40h12M32 34v12" stroke={W} strokeWidth="4" strokeLinecap="round" />,
  },
  steps: {
    c: ["#ffbe7a", "#f0642a"],
    body: (f) => (
      <g fill={f}>
        <path d="M21 8c6 0 8 8 8 15s-3 11-8 11-7-4-7-11 1-15 7-15Z" />
        <ellipse cx="21" cy="42" rx="6" ry="7" />
        <path d="M43 18c6 0 7 8 7 15s-3 11-7 11-8-4-8-11 2-15 8-15Z" />
        <ellipse cx="43" cy="52" rx="6" ry="7" />
      </g>
    ),
  },
  flame: {
    c: ["#ffd45e", "#ff4d1a"],
    body: (f) => <path fill={f} d="M32 4c4 10 17 16 17 33a17 17 0 0 1-34 0c0-8 4-13 8-17 1 6 4 9 6 9-2-10 1-19 3-25Z" />,
    detail: <path fill="#fff6c2" opacity=".9" d="M32 32c3 5 9 8 9 14a9 9 0 0 1-18 0c0-6 5-9 9-14Z" />,
  },
  moon: {
    c: ["#c2b4ff", "#5b3fd6"],
    body: (f) => <path fill={f} d="M38 6a26 26 0 1 0 20 40A22 22 0 0 1 38 6Z" />,
    detail: (
      <g fill={W}>
        <circle cx="47" cy="16" r="2" />
        <circle cx="54" cy="26" r="1.4" />
      </g>
    ),
  },
  apple: {
    c: ["#ff8f8f", "#e0283c"],
    body: (f) => <path fill={f} d="M32 19c-6-4-19-3-21 10-2 13 6 29 14 29 3 0 4-2 7-2s4 2 7 2c8 0 16-16 14-29-2-13-15-14-21-10Z" />,
    back: <path fill="#3cbf63" d="M33 18c0-7 5-11 12-11 0 7-5 11-12 11Z" />,
    detail: <path d="M32 19c0-4-1-7-3-9" stroke="#7a4a2a" strokeWidth="2.5" strokeLinecap="round" fill="none" />,
  },
  dumbbell: {
    c: ["#a9b6c8", "#3c4a5e"],
    body: (f) => (
      <g fill={f}>
        <rect x="18" y="28" width="28" height="8" rx="3" />
        <rect x="8" y="16" width="10" height="32" rx="4" />
        <rect x="46" y="16" width="10" height="32" rx="4" />
        <rect x="3" y="22" width="6" height="20" rx="3" />
        <rect x="55" y="22" width="6" height="20" rx="3" />
      </g>
    ),
  },
  heart: {
    c: ["#ff86ab", "#e11d5a"],
    body: (f) => <path fill={f} d="M32 55S7 41 7 24a12.5 12.5 0 0 1 25-4 12.5 12.5 0 0 1 25 4c0 17-25 31-25 31Z" />,
  },
  leaf: {
    c: ["#86e695", "#16994a"],
    body: (f) => <path fill={f} d="M10 54C10 25 29 9 56 9c0 28-17 45-46 45Z" />,
    detail: <path d="M14 50C24 38 34 28 48 17" stroke={W} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".8" />,
  },
  pill: {
    c: ["#ffd76e", "#f08a24"],
    body: (f) => <rect fill={f} x="12" y="21" width="40" height="22" rx="11" transform="rotate(-40 32 32)" />,
    detail: <path d="M25 41l14-17" stroke={W} strokeWidth="2.5" strokeLinecap="round" opacity=".85" />,
  },
  sun: {
    c: ["#ffe36e", "#ff9a1c"],
    body: (f) => (
      <g fill={f}>
        <circle cx="32" cy="32" r="13" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <rect key={a} x="29.5" y="3" width="5" height="11" rx="2.5" transform={`rotate(${a} 32 32)`} />
        ))}
      </g>
    ),
  },
  eye: {
    c: ["#9adaff", "#2b7fd6"],
    body: (f) => <path fill={f} d="M3 32C11 18 21 12 32 12s21 6 29 20c-8 14-18 20-29 20S11 46 3 32Z" />,
    detail: (
      <g>
        <circle cx="32" cy="32" r="11" fill={W} />
        <circle cx="32" cy="32" r="6" fill="#123a66" />
        <circle cx="29" cy="29" r="2" fill={W} />
      </g>
    ),
  },
  trophy: {
    c: ["#ffe88a", "#d99a00"],
    body: (f) => (
      <g fill={f}>
        <path d="M18 8h28v12a14 14 0 0 1-28 0Z" />
        <path d="M18 12H9c0 9 5 14 11 15l1-4c-4-1-7-4-7-7h4Zm28 0h9c0 9-5 14-11 15l-1-4c4-1 7-4 7-7h-4Z" />
        <rect x="28" y="33" width="8" height="10" rx="2" />
        <rect x="19" y="43" width="26" height="8" rx="3" />
        <rect x="15" y="51" width="34" height="7" rx="3" />
      </g>
    ),
    detail: <path d="M32 13l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5Z" fill={W} opacity=".9" />,
  },
  medal: {
    c: ["#ffe88a", "#e0a100"],
    back: (
      <g>
        <path d="M18 4h11l7 20h-11Z" fill="#3b82f6" />
        <path d="M46 4H35l-7 20h11Z" fill="#ef4444" />
      </g>
    ),
    body: (f) => <circle fill={f} cx="32" cy="40" r="18" />,
    detail: (
      <g>
        <circle cx="32" cy="40" r="12" fill="none" stroke={W} strokeWidth="2" opacity=".7" />
        <path d="M32 33l2 4.4 4.8.6-3.5 3.3.9 4.7-4.2-2.3-4.2 2.3.9-4.7-3.5-3.3 4.8-.6Z" fill={W} />
      </g>
    ),
  },
  medalplain: {
    c: ["#ffe88a", "#e0a100"],
    back: (
      <g>
        <path d="M18 4h11l7 20h-11Z" fill="#3b82f6" />
        <path d="M46 4H35l-7 20h11Z" fill="#ef4444" />
      </g>
    ),
    body: (f) => <circle fill={f} cx="32" cy="40" r="18" />,
    detail: <circle cx="32" cy="40" r="13" fill="none" stroke={W} strokeWidth="2" opacity=".7" />,
  },
  star: {
    c: ["#ffe88a", "#ffa800"],
    body: (f) => <path fill={f} d="M32 5l8 17 18.5 2.3-13.6 12.8 3.5 18.4L32 46.6 15.6 55.5l3.5-18.4L5.5 24.3 24 22Z" />,
  },
  coin: {
    c: ["#ffe88a", "#d99a00"],
    body: (f) => <circle fill={f} cx="32" cy="32" r="24" />,
    detail: (
      <g>
        <circle cx="32" cy="32" r="18" fill="none" stroke={W} strokeWidth="2" opacity=".6" />
        <text x="32" y="41" textAnchor="middle" fontSize="24" fontWeight="800" fill={W} fontFamily="system-ui, sans-serif">
          ₹
        </text>
      </g>
    ),
  },
  shield: {
    c: ["#86caff", "#2563eb"],
    body: (f) => <path fill={f} d="M32 5l23 8v17c0 14-10 25-23 29C19 55 9 44 9 30V13Z" />,
    detail: <path d="M22 31l7 7 14-15" stroke={W} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />,
  },
  crown: {
    c: ["#ffe88a", "#e09a00"],
    body: (f) => (
      <g fill={f}>
        <path d="M7 46l4-29 12 12 9-19 9 19 12-12 4 29Z" />
        <rect x="7" y="48" width="50" height="8" rx="3" />
      </g>
    ),
    detail: (
      <g fill={W}>
        <circle cx="32" cy="34" r="3.5" />
        <circle cx="19" cy="38" r="2.5" opacity=".8" />
        <circle cx="45" cy="38" r="2.5" opacity=".8" />
      </g>
    ),
  },
  scale: {
    c: ["#cfd9e4", "#6b7c90"],
    body: (f) => <rect fill={f} x="9" y="9" width="46" height="46" rx="12" />,
    detail: (
      <g>
        <path d="M18 28a14 14 0 0 1 28 0Z" fill={W} />
        <path d="M32 28l5-9" stroke="#e0283c" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    ),
  },
  family: {
    c: ["#8fe6bb", "#0f9d6b"],
    body: (f) => (
      <g fill={f}>
        <circle cx="20" cy="18" r="8" />
        <circle cx="44" cy="18" r="8" />
        <circle cx="32" cy="34" r="6" />
        <path d="M6 50c0-11 6-18 14-18s14 7 14 18Z" />
        <path d="M30 50c0-11 6-18 14-18s14 7 14 18Z" />
        <path d="M22 58c0-8 4-13 10-13s10 5 10 13Z" />
      </g>
    ),
  },
  bell: {
    c: ["#ffd96e", "#f59e0b"],
    body: (f) => <path fill={f} d="M32 7a4 4 0 0 1 4 4v2c8 2 12 9 12 18v10l5 7H11l5-7V31c0-9 4-16 12-18v-2a4 4 0 0 1 4-4Z" />,
    back: <circle cx="32" cy="53" r="6" fill="#c2410c" />,
  },
  sparkle: {
    c: ["#ffeaa6", "#ffaa3b"],
    body: (f) => <path fill={f} d="M30 4c2 14 6 22 22 27-16 5-20 13-22 27-2-14-6-22-22-27 16-5 20-13 22-27Z" />,
    detail: <path fill={W} d="M51 6c.7 4 2 6 6 7-4 1-5.3 3-6 7-.7-4-2-6-6-7 4-1 5.3-3 6-7Z" />,
  },
  yoga: {
    c: ["#cbbcff", "#7c3aed"],
    body: (f) => (
      <g fill={f}>
        <circle cx="32" cy="12" r="7" />
        <path d="M32 21c5 0 8 3 9 8l2 9 10-6 3 4-13 10H21L8 36l3-4 10 6 2-9c1-5 4-8 9-8Z" />
        <path d="M8 52c8-6 16-8 24-8s16 2 24 8l-3 5c-7-4-14-6-21-6s-14 2-21 6Z" />
      </g>
    ),
  },
  salt: {
    c: ["#eef2f7", "#94a3b8"],
    body: (f) => (
      <g fill={f}>
        <path d="M21 25h22l4 31H17Z" />
        <path d="M21 25c0-9 5-15 11-15s11 6 11 15Z" />
      </g>
    ),
    detail: (
      <g fill="#475569">
        <circle cx="27" cy="17" r="1.6" />
        <circle cx="32" cy="14" r="1.6" />
        <circle cx="37" cy="17" r="1.6" />
      </g>
    ),
  },
  nosugar: {
    c: ["#8fdcff", "#0284c7"],
    body: (f) => <path fill={f} d="M16 9h32l-4 46a4 4 0 0 1-4 3H24a4 4 0 0 1-4-3Z" />,
    detail: (
      <g>
        <circle cx="32" cy="34" r="13" fill={W} />
        <circle cx="32" cy="34" r="10" fill="none" stroke="#e11d48" strokeWidth="3.5" />
        <path d="M25 41l14-14" stroke="#e11d48" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    ),
  },
  gauge: {
    c: ["#8ef0b0", "#16a34a"],
    body: (f) => <circle fill={f} cx="32" cy="32" r="25" />,
    detail: (
      <g>
        <path d="M15 38a17 17 0 0 1 34 0" stroke={W} strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M32 38l9-12" stroke={W} strokeWidth="4" strokeLinecap="round" />
        <circle cx="32" cy="38" r="3.5" fill={W} />
      </g>
    ),
  },
  play: {
    c: ["#ffbe7a", "#ea580c"],
    body: (f) => <circle fill={f} cx="32" cy="32" r="25" />,
    detail: (
      <g stroke={W} strokeWidth="2.5" fill="none" opacity=".85">
        <path d="M7 32h50M32 7c-9 8-9 42 0 50M32 7c9 8 9 42 0 50" />
      </g>
    ),
  },
  bowl: {
    c: ["#ffc38a", "#c2410c"],
    back: <path fill="#fde047" d="M14 28c2-9 9-14 18-14s16 5 18 14Z" />,
    body: (f) => <path fill={f} d="M6 27h52a26 26 0 0 1-52 0Z" />,
    detail: <path d="M14 33c3 8 9 13 18 14" stroke={W} strokeWidth="3" strokeLinecap="round" fill="none" opacity=".7" />,
  },
  baby: {
    c: ["#fdd3ea", "#db2777"],
    body: (f) => <circle fill={f} cx="32" cy="34" r="22" />,
    detail: (
      <g fill="#7a1747">
        <circle cx="24" cy="32" r="2.5" />
        <circle cx="40" cy="32" r="2.5" />
        <path d="M26 41c4 3 8 3 12 0" stroke="#7a1747" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <path d="M32 12c4 0 6 3 4 6" stroke="#7a1747" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  calendar: {
    c: ["#f8fafc", "#b8c4d4"],
    body: (f) => <rect fill={f} x="8" y="11" width="48" height="45" rx="10" />,
    detail: (
      <g>
        <path d="M8 21a10 10 0 0 1 10-10h28a10 10 0 0 1 10 10v5H8Z" fill="#ef4444" />
        <rect x="19" y="5" width="5" height="12" rx="2.5" fill="#475569" />
        <rect x="40" y="5" width="5" height="12" rx="2.5" fill="#475569" />
        <path d="M22 41l6 6 14-14" stroke="#16a34a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    ),
  },
  target: {
    c: ["#ffa5a5", "#e11d48"],
    body: (f) => <circle fill={f} cx="32" cy="32" r="25" />,
    detail: (
      <g fill="none" stroke={W} strokeWidth="4">
        <circle cx="32" cy="32" r="16" />
        <circle cx="32" cy="32" r="7" fill={W} />
      </g>
    ),
  },
  globe: {
    c: ["#8ee6ff", "#0e7fc4"],
    body: (f) => <circle fill={f} cx="32" cy="32" r="25" />,
    detail: (
      <g fill="none" stroke={W} strokeWidth="2.8" opacity=".9">
        <ellipse cx="32" cy="32" rx="10" ry="25" />
        <path d="M8 32h48M12 20h40M12 44h40" />
      </g>
    ),
  },
  phone: {
    c: ["#9aa8ff", "#3b4fd8"],
    body: (f) => <rect fill={f} x="16" y="4" width="32" height="56" rx="8" />,
    detail: (
      <g>
        <rect x="20" y="11" width="24" height="38" rx="3" fill="#e8ecff" opacity=".95" />
        <circle cx="32" cy="54" r="2.6" fill={W} />
        <path d="M25 30l5 5 9-10" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    ),
  },
  pin: {
    c: ["#ff9b8a", "#e1361f"],
    body: (f) => <path fill={f} d="M32 4a20 20 0 0 1 20 20c0 15-20 36-20 36S12 39 12 24A20 20 0 0 1 32 4Z" />,
    detail: <circle cx="32" cy="24" r="8" fill={W} />,
  },
  lock: {
    c: ["#ffd27a", "#e08a00"],
    back: <path d="M20 30V20a12 12 0 0 1 24 0v10" stroke="#64748b" strokeWidth="6" fill="none" />,
    body: (f) => <rect fill={f} x="10" y="28" width="44" height="30" rx="8" />,
    detail: (
      <g fill="#7c4a03">
        <circle cx="32" cy="40" r="4.5" />
        <rect x="30" y="41" width="4" height="9" rx="2" />
      </g>
    ),
  },
  share: {
    c: ["#7ee8b8", "#0f9d6b"],
    body: (f) => <circle fill={f} cx="32" cy="32" r="25" />,
    detail: (
      <g fill={W}>
        <path d="M24 32l16-9M24 32l16 9" stroke={W} strokeWidth="3.5" />
        <circle cx="22" cy="32" r="5" />
        <circle cx="42" cy="22" r="5" />
        <circle cx="42" cy="42" r="5" />
      </g>
    ),
  },
  mail: {
    c: ["#ffb4c8", "#e11d5a"],
    body: (f) => <rect fill={f} x="6" y="13" width="52" height="38" rx="8" />,
    detail: <path d="M10 18l22 17 22-17" stroke={W} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />,
  },
  user: {
    c: ["#a5f3c8", "#16a34a"],
    body: (f) => (
      <g fill={f}>
        <circle cx="32" cy="21" r="13" />
        <path d="M8 58c0-14 11-22 24-22s24 8 24 22Z" />
      </g>
    ),
  },
  chat: {
    c: ["#6ee7a0", "#128c4b"],
    body: (f) => <path fill={f} d="M32 6a26 26 0 0 0-22.5 39L6 58l13.4-3.5A26 26 0 1 0 32 6Z" />,
    detail: <path d="M24 22c-2 3 0 10 6 15s11 6 13 4l1-3-5-3-2 2c-3-1-7-5-8-8l2-2-3-5Z" fill={W} />,
  },
  gear: {
    c: ["#cbd5e1", "#475569"],
    body: (f) => (
      <path
        fill={f}
        d="M28 4h8l1.5 7 5 2 6-4 5.5 5.5-4 6 2 5 7 1.5v8l-7 1.5-2 5 4 6-5.5 5.5-6-4-5 2L36 60h-8l-1.5-7-5-2-6 4L10 49.5l4-6-2-5L5 37v-8l7-1.5 2-5-4-6L15.5 11l6 4 5-2Z"
      />
    ),
    detail: <circle cx="32" cy="32" r="9" fill={W} opacity=".95" />,
  },
  download: {
    c: ["#93c5fd", "#1d4ed8"],
    body: (f) => <rect fill={f} x="8" y="8" width="48" height="48" rx="14" />,
    detail: <path d="M32 18v22M22 31l10 10 10-10M20 46h24" stroke={W} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />,
  },
  cart: {
    c: ["#86efac", "#15803d"],
    body: (f) => <path fill={f} d="M6 12h8l6 30h32l6-22H18l-1.5-8Z" />,
    detail: (
      <g fill={W}>
        <circle cx="24" cy="52" r="5" />
        <circle cx="46" cy="52" r="5" />
        <path d="M23 27h28M25 34h22" stroke={W} strokeWidth="3.5" strokeLinecap="round" opacity=".9" />
      </g>
    ),
  },
  rocket: {
    c: ["#fda4af", "#e11d48"],
    body: (f) => <path fill={f} d="M32 4c10 7 15 18 13 32l7 9-3 9-9-5H24l-9 5-3-9 7-9C17 22 22 11 32 4Z" />,
    detail: (
      <g>
        <circle cx="32" cy="24" r="6" fill={W} opacity=".95" />
        <path d="M27 52l5 9 5-9Z" fill="#fbbf24" />
      </g>
    ),
  },
  ruler: {
    c: ["#fde68a", "#d97706"],
    body: (f) => <rect fill={f} x="22" y="4" width="20" height="56" rx="5" />,
    detail: <path d="M42 12h-8M42 20h-5M42 28h-8M42 36h-5M42 44h-8M42 52h-5" stroke={W} strokeWidth="3" strokeLinecap="round" />,
  },
};

/** Every icon name, for the static SVG files at /i3d/<name>. */
export const ICON_NAMES = Object.keys(DEFS) as IconName[];

export default function Icon3D({ name, size = 40, muted = false, className }: { name: IconName; size?: number; muted?: boolean; className?: string }) {
  const d = DEFS[name];
  // Ids repeat when the same icon is drawn twice, but the gradients they point at are identical, so that is harmless.
  const g = `i3d-${name}-g`;
  const h = `i3d-highlight`;
  const s = `i3d-${name}-s`;
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden
      focusable="false"
      className={`icon3d${muted ? " is-muted" : ""}${className ? ` ${className}` : ""}`}
    >
      <defs>
        <linearGradient id={g} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={d.c[0]} />
          <stop offset="1" stopColor={d.c[1]} />
        </linearGradient>
        <radialGradient id={h} cx="0.35" cy="0.18" r="0.62">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <filter id={s} x="-25%" y="-20%" width="150%" height="155%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor={d.c[1]} floodOpacity="0.4" />
        </filter>
      </defs>
      {d.back}
      <g filter={`url(#${s})`}>{d.body(`url(#${g})`)}</g>
      {d.body(`url(#${h})`)}
      {d.detail}
    </svg>
  );
}
