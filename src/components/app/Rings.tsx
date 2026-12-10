// Concentric progress rings with gradient strokes. Values are 0 to 1.
export type Ring = { value: number; from: string; to: string; label: string };

export default function Rings({ rings, size = 150, stroke = 14, children }: { rings: Ring[]; size?: number; stroke?: number; children?: React.ReactNode }) {
  const c = size / 2;
  return (
    <div className="rings" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={rings.map((r) => `${r.label} ${Math.round(r.value * 100)}%`).join(", ")}>
        <defs>
          {rings.map((r, i) => (
            <linearGradient key={i} id={`ring-g-${i}-${r.from.slice(1)}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={r.from} />
              <stop offset="1" stopColor={r.to} />
            </linearGradient>
          ))}
        </defs>
        {rings.map((r, i) => {
          const radius = c - stroke / 2 - i * (stroke + 4);
          const len = 2 * Math.PI * radius;
          const v = Math.max(0, Math.min(1, r.value));
          return (
            <g key={i} transform={`rotate(-90 ${c} ${c})`}>
              <circle cx={c} cy={c} r={radius} fill="none" stroke={r.to} strokeOpacity="0.16" strokeWidth={stroke} />
              <circle
                className="ring-fill"
                cx={c}
                cy={c}
                r={radius}
                fill="none"
                stroke={`url(#ring-g-${i}-${r.from.slice(1)})`}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - v) + (v === 0 ? 0 : 0.001)}
                opacity={v === 0 ? 0 : 1}
              />
            </g>
          );
        })}
      </svg>
      {children && <div className="rings-center">{children}</div>}
    </div>
  );
}

export function ProgressRing({ value, size = 56, stroke = 5, color = "var(--brand)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode }) {
  const r = size / 2 - stroke / 2;
  const len = 2 * Math.PI * r;
  return (
    <span className="pring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - Math.max(0, Math.min(1, value)))}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="pring-inner">{children}</span>
    </span>
  );
}
