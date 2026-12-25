"use client";
// Small inline-SVG charts for the insights dashboard: one measure per chart, one hue, the goal as a
// dashed line, a tooltip on hover or tap, and a table view of the same numbers.
import { useId, useState, type PointerEvent } from "react";
import { locale, t as tr } from "@/lib/i18n";

export type Datum = { date: string; value: number | null };

const W = 320;
const H = 132;
const PAD = { top: 12, right: 8, bottom: 20, left: 34 };
const PW = W - PAD.left - PAD.right;
const PH = H - PAD.top - PAD.bottom;

export const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { day: "numeric", month: "short" });
const num = (n: number, digits = 0) => n.toLocaleString(locale(), { maximumFractionDigits: digits });

/** A round number at or above `n` for the top of the axis. */
function niceMax(n: number) {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  const f = n / p;
  return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => f <= x + 1e-9) ?? 10) * p;
}

type ChartProps = {
  title: string;
  data: Datum[];
  unit: string;
  digits?: number;
  /** A single goal, or a [low, high] target band. */
  goal?: number | [number, number];
  goalLabel?: string;
  /** Tooltip and table text for a value. */
  format?: (v: number) => string;
  note?: string;
};

function useHover(n: number) {
  const [i, setI] = useState<number | null>(null);
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W - PAD.left;
    setI(Math.max(0, Math.min(n - 1, Math.floor((x / PW) * n))));
  };
  return { i, onMove, onLeave: () => setI(null) };
}

function Frame({ title, data, unit, digits = 0, format, note, summary, children, hover, ticks }: ChartProps & { summary: string; children: React.ReactNode; hover: ReturnType<typeof useHover>; ticks: { v: number; y: number }[] }) {
  const id = useId();
  const fmt = format ?? ((v: number) => `${num(v, digits)} ${unit}`);
  const hi = hover.i !== null ? data[hover.i] : null;
  const x = hover.i !== null ? PAD.left + ((hover.i + 0.5) / data.length) * PW : 0;
  return (
    <figure className="chart" aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`} className="chart-title">
        {title}
      </figcaption>
      <div className="chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${summary}`} onPointerMove={hover.onMove} onPointerDown={hover.onMove} onPointerLeave={hover.onLeave}>
          {ticks.map((t) => (
            <g key={t.v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={t.y} y2={t.y} className="chart-grid" />
              <text x={PAD.left - 4} y={t.y + 3} textAnchor="end" className="chart-axis">
                {t.v >= 1000 ? `${num(t.v / 1000, 1)}k` : num(t.v, t.v < 10 && t.v % 1 ? 1 : 0)}
              </text>
            </g>
          ))}
          {children}
          {hi && <line x1={x} x2={x} y1={PAD.top} y2={PAD.top + PH} className="chart-cross" />}
          <text x={PAD.left} y={H - 4} className="chart-axis">
            {shortDate(data[0].date)}
          </text>
          <text x={W - PAD.right} y={H - 4} textAnchor="end" className="chart-axis">
            {shortDate(data[data.length - 1].date)}
          </text>
        </svg>
        {hi && (
          <div className="chart-tip" style={{ left: `${(x / W) * 100}%` }} aria-hidden>
            <b>{hi.value === null ? tr("Not logged") : fmt(hi.value)}</b>
            <span>{shortDate(hi.date)}</span>
          </div>
        )}
      </div>
      <p className="chart-summary small muted">{summary}</p>
      {note && <p className="chart-note small muted">{note}</p>}
      <details className="chart-table">
        <summary>{tr("Show table")}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{tr("Day")}</th>
              <th scope="col">{title}</th>
            </tr>
          </thead>
          <tbody>
            {[...data].reverse().map((d) => (
              <tr key={d.date}>
                <th scope="row">{shortDate(d.date)}</th>
                <td>{d.value === null ? "—" : fmt(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function goalSummary(goal: ChartProps["goal"], unit: string, digits: number) {
  if (goal === undefined) return "";
  return Array.isArray(goal) ? ` ${tr("Target {lo}–{hi} {unit}.", { lo: num(goal[0], digits), hi: num(goal[1], digits), unit })}` : ` ${tr("Goal {n} {unit}.", { n: num(goal, digits), unit })}`;
}

export function BarChart(p: ChartProps) {
  const { data, goal, unit, digits = 0 } = p;
  const hover = useHover(data.length);
  const vals = data.map((d) => d.value).filter((v): v is number => v !== null);
  const goalTop = goal === undefined ? 0 : Array.isArray(goal) ? goal[1] : goal;
  const top = niceMax(Math.max(goalTop, ...vals, 0));
  const y = (v: number) => PAD.top + PH * (1 - Math.min(v, top) / top);
  const slot = PW / data.length;
  const gap = data.length > 40 ? 1 : 2;
  const bw = Math.max(1, slot - gap);
  const r = Math.min(4, bw / 2);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const summary =
    (avg === null ? tr("Nothing logged in this period.") : tr("Average {n} {unit} on {d} of {t} days logged.", { n: num(avg, digits), unit, d: vals.length, t: data.length })) +
    goalSummary(goal, unit, digits);
  return (
    <Frame {...p} summary={unit === "%" ? summary.replace(/ %/g, "%") : summary} hover={hover} ticks={[0, top / 2, top].map((v) => ({ v, y: y(v) }))}>
      {Array.isArray(goal) && <rect x={PAD.left} width={PW} y={y(goal[1])} height={y(goal[0]) - y(goal[1])} className="chart-band" />}
      {data.map((d, i) => {
        if (d.value === null || d.value <= 0) return null;
        const x = PAD.left + i * slot + gap / 2;
        const top0 = y(d.value);
        const h = PAD.top + PH - top0;
        // Rounded at the data end, square on the baseline.
        const rr = Math.min(r, h);
        return (
          <path
            key={d.date}
            className={`chart-bar${hover.i === i ? " is-on" : ""}`}
            d={`M${x},${PAD.top + PH} V${top0 + rr} Q${x},${top0} ${x + rr},${top0} H${x + bw - rr} Q${x + bw},${top0} ${x + bw},${top0 + rr} V${PAD.top + PH} Z`}
          />
        );
      })}
      {typeof goal === "number" && (
        <>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} className="chart-goal" />
          <text x={W - PAD.right} y={y(goal) - 3} textAnchor="end" className="chart-axis chart-goal-label">
            {p.goalLabel ?? tr("Goal")}
          </text>
        </>
      )}
    </Frame>
  );
}

export function LineChart(p: ChartProps) {
  const { data, unit, digits = 1 } = p;
  const hover = useHover(data.length);
  const vals = data.map((d) => d.value).filter((v): v is number => v !== null);
  const lo = vals.length ? Math.floor(Math.min(...vals) - 1) : 0;
  const hiV = vals.length ? Math.ceil(Math.max(...vals) + 1) : 1;
  const y = (v: number) => PAD.top + PH * (1 - (v - lo) / (hiV - lo));
  const x = (i: number) => PAD.left + ((i + 0.5) / data.length) * PW;
  const pts = data.map((d, i) => (d.value === null ? null : ([x(i), y(d.value)] as const))).filter((q): q is readonly [number, number] => q !== null);
  const first = vals[0];
  const last = vals[vals.length - 1];
  const summary = vals.length
    ? tr("{a} {unit} to {b} {unit} over {n} weigh-ins.", { a: num(first, digits), b: num(last, digits), unit, n: vals.length })
    : tr("No weigh-ins in this period.");
  return (
    <Frame {...p} digits={digits} summary={summary} hover={hover} ticks={[lo, hiV].map((v) => ({ v, y: y(v) }))}>
      {pts.length > 1 && <polyline points={pts.map((q) => q.join(",")).join(" ")} className="chart-line" />}
      {pts.map(([cx, cy], k) => (
        <circle key={k} cx={cx} cy={cy} r={4} className="chart-dot" />
      ))}
    </Frame>
  );
}
