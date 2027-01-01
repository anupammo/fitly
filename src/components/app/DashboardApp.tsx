"use client";
// Insights dashboard for signed-in users: trends over 7, 30 or 90 days for one person, and the
// family side by side. Everything is computed on this phone from the synced family copy.
// Design: docs/handoff/15-dashboard-design.md
import PendingLogs from "./PendingLogs";
import RiskInsights from "./RiskInsights";
import { DASH_DAYS } from "@/lib/pending";
import { useMemo, useState } from "react";
import Link from "next/link";
import { localIso, mainMember, targets, type Member } from "@/lib/family";
import {
  activityMix, daySeries, delta, DIARY_DAYS, familyTable, findInsights, nutrientAverages, RANGES, streakNow, summarize, weightSeries, type Range, type Summary,
} from "@/lib/analytics";
import { addDays } from "@/lib/calculators";
import { useSync } from "@/lib/sync";
import { useFamily, useHydrated } from "@/lib/useFamily";
import { locale, t as tr, useLang } from "@/lib/i18n";
import { GoogleButton } from "./AccountApp";
import { BarChart, LineChart } from "./Charts";
import { Row } from "./NutritionCard";
import Avatar from "./Avatar";
import Mascot from "./Mascot";
import Icon3D from "@/components/Icon3D";
import type { IconName } from "@/lib/family";

const num = (n: number, digits = 0) => n.toLocaleString(locale(), { maximumFractionDigits: digits });
const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`);
const hm = (min: number) => (min >= 60 ? tr("{h} h {m} min", { h: Math.floor(min / 60), m: min % 60 }) : tr("{n} min", { n: min }));

type Trend = { d: number | null; better: "up" | "down"; text: (d: number) => string };

function Tile({ icon, label, value, sub, trend }: { icon: IconName; label: string; value: string; sub?: string; trend?: Trend }) {
  let t: React.ReactNode = null;
  if (trend && trend.d !== null) {
    const flat = Math.abs(trend.d) < 1e-9;
    const up = trend.d > 0;
    const good = flat ? null : up === (trend.better === "up");
    t = (
      <span className={`tile-trend ${good === null ? "" : good ? "is-good" : "is-bad"}`}>
        <span aria-hidden>{flat ? "＝" : up ? "▲" : "▼"}</span> {flat ? tr("Same as before") : trend.text(Math.abs(trend.d))}
        <span className="sr-only"> {good === null ? "" : good ? tr("(better)") : tr("(worse)")}</span>
      </span>
    );
  }
  return (
    <li className="dash-tile">
      <span className="tile-label">
        <Icon3D name={icon} size={22} /> {label}
      </span>
      <b className="tile-value">{value}</b>
      {sub && <span className="tile-sub small muted">{sub}</span>}
      {t}
    </li>
  );
}

function tiles(m: Member, now: Summary, prev: Summary, streak: number, weight: ReturnType<typeof weightSeries>, today: string) {
  const t = targets(m, today);
  const vsPrev = tr("vs the {n} days before", { n: now.days });
  return [
    <Tile key="tasks" icon="target" label={tr("Tasks done")} value={pct(now.tasksPct)} sub={tr("{a} of {b} days logged", { a: now.logged, b: now.days })}
      trend={{ d: now.tasksPct !== null && prev.tasksPct !== null ? Math.round((now.tasksPct - prev.tasksPct) * 100) : null, better: "up", text: (d) => `${tr("{n} points", { n: d })} ${vsPrev}` }} />,
    <Tile key="active" icon="flame" label={tr("Active days")} value={`${now.activeDays}/${now.days}`} sub={tr("Streak now: {n} days", { n: streak })}
      trend={{ d: now.activeDays - prev.activeDays, better: "up", text: (d) => `${tr("{n} days", { n: d })} ${vsPrev}` }} />,
    <Tile key="steps" icon="steps" label={tr("Steps a day")} value={now.steps === null ? "—" : num(now.steps)}
      sub={now.steps === null ? tr("No steps logged") : tr("{km} km · goal met on {a} of {b} days", { km: num(now.km ?? 0, 1), a: now.stepGoalDays, b: now.stepDays })}
      trend={{ d: delta(now.steps, prev.steps), better: "up", text: (d) => `${num(d)} ${vsPrev}` }} />,
    <Tile key="sleep" icon="moon" label={tr("Sleep a night")} value={now.sleep === null ? "—" : tr("{h} h", { h: num(now.sleep, 1) })}
      sub={tr("Target {lo}–{hi} h · {n} nights logged", { lo: t.sleep[0], hi: t.sleep[1], n: now.sleepDays })}
      trend={{ d: delta(now.sleep, prev.sleep), better: "up", text: (d) => `${hm(Math.round(d * 60))} ${vsPrev}` }} />,
    <Tile key="water" icon="water" label={tr("Water goal days")} value={`${now.waterDays}/${now.logged || now.days}`}
      sub={now.waterAvg === null ? tr("No water logged") : tr("{n} glasses a day on average", { n: num(now.waterAvg, 1) })}
      trend={{ d: now.waterDays - prev.waterDays, better: "up", text: (d) => `${tr("{n} days", { n: d })} ${vsPrev}` }} />,
    <Tile key="kcal" icon="apple" label={tr("Calories eaten")} value={now.kcal === null ? "—" : num(now.kcal)}
      sub={now.kcal === null ? tr("No meals logged") : tr("Need about {n} kcal · {d} days logged", { n: num(now.kcalGoal ?? 0), d: now.kcalDays })} />,
    <Tile key="weight" icon="scale" label={tr("Weight")} value={weight.latest === null ? "—" : tr("{n} kg", { n: num(weight.latest, 1) })}
      sub={weight.change === null ? tr("Weigh in on Today to track this") : tr("{sign}{n} kg in this period", { sign: weight.change > 0 ? "+" : weight.change < 0 ? "−" : "", n: num(Math.abs(weight.change), 1) })} />,
    <Tile key="move" icon="dumbbell" label={tr("Activity")} value={hm(now.moveMin)} sub={now.restMin ? tr("Naps and rest: {t}", { t: hm(now.restMin) }) : undefined}
      trend={{ d: now.moveMin - prev.moveMin, better: "up", text: (d) => `${hm(d)} ${vsPrev}` }} />,
    ...(now.adherence !== null
      ? [<Tile key="meds" icon="pill" label={tr("Medicines taken")} value={pct(now.adherence)} sub={tr("{a} of {b} doses", { a: now.dosesTaken, b: now.dosesDue })} />]
      : []),
  ];
}

export default function DashboardApp() {
  useLang();
  const hydrated = useHydrated();
  const sync = useSync();
  const s = useFamily();
  const [pick, setPick] = useState<string | null>(null);
  const [range, setRange] = useState<Range>(7);
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const m = s.members.find((x) => x.id === pick) ?? s.members.find((x) => x.id === s.activeId) ?? mainMember(s);

  const data = useMemo(() => {
    if (!m) return null;
    const pts = daySeries(s, m, today, range);
    const now = summarize(pts);
    const prev = summarize(daySeries(s, m, addDays(today, -range), range));
    const nutrients = nutrientAverages(s, m, today, range);
    const weight = weightSeries(s, m, today, range);
    const insights = findInsights(m, now, prev, nutrients.rows, targets(m, today).sleep);
    return { pts, now, prev, nutrients, weight, insights, streak: streakNow(s, m, today), mix: activityMix(s, m, today, range), family: s.members.length > 1 ? familyTable(s, today, range) : [] };
  }, [s, m, today, range]);

  if (!hydrated || sync.phase === "loading") return <div className="skeleton" aria-busy="true" />;

  if (!sync.user)
    return (
      <div className="account dash-gate">
        <div className="account-hero">
          <Mascot mood="wave" size={110} />
          <h1>{tr("Your health dashboard")}</h1>
          <p className="muted">
            {sync.phase === "unavailable"
              ? tr("Sign-in is being set up. Your family is safe on this phone in the meantime.")
              : tr("Sign in to see your trends over 7, 30 and 90 days: tasks, steps, sleep, water, food, weight and the whole family side by side.")}
          </p>
        </div>
        {sync.phase !== "unavailable" && <GoogleButton next="/dashboard" />}
      </div>
    );

  if (!m || !data)
    return (
      <p className="notice">
        {tr("Create a profile on the Today screen first.")} <Link href="/today">{tr("Open Today")}</Link>
      </p>
    );

  const { pts, now, prev, nutrients, weight, insights, streak, mix, family } = data;
  const year = Number(today.slice(0, 4));
  const t = targets(m, today);
  const diaryNote = range > DIARY_DAYS ? tr("Food, steps, activity and medicines are kept for the last {n} days.", { n: DIARY_DAYS }) : undefined;
  const series = (k: "pct" | "steps" | "sleep" | "kcal" | "water") =>
    pts.map((p) => ({ date: p.date, value: k === "pct" ? (p.done ? Math.round((p.pct ?? 0) * 100) : null) : k === "water" ? (p.done ? p.water : null) : p[k] }));
  const maxMove = mix[0]?.minutes ?? 0;

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <p className="eyebrow">{tr("Insights")}</p>
          <h1>{tr("{name}'s dashboard", { name: m.name })}</h1>
        </div>
        <div className="segmented dash-range" role="group" aria-label={tr("Period")}>
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
              {tr("{n} days", { n: r })}
            </button>
          ))}
        </div>
      </header>

      {s.members.length > 1 && (
        <div className="chips dash-who" role="group" aria-label={tr("Family member")}>
          {s.members.map((x) => (
            <button key={x.id} type="button" aria-pressed={x.id === m.id} onClick={() => setPick(x.id)}>
              <Avatar member={x} size={24} year={year} /> {x.name}
            </button>
          ))}
        </div>
      )}

      <PendingLogs key={`log-${m.id}`} member={m} days={DASH_DAYS} todaySleep id="dash-to-log" />
      <RiskInsights s={s} member={m} compact />

      {insights.length > 0 && (
        <section className="card dash-insights" aria-labelledby="dash-ins">
          <h2 id="dash-ins" className="card-title">
            {tr("What stands out")}
          </h2>
          <ul>
            {insights.map((x) => (
              <li key={x.key} className={`ins-${x.tone}`}>
                <span aria-hidden>{x.tone === "good" ? "✅" : x.tone === "warn" ? "⚠️" : "💡"}</span>
                <span>{tr(x.text, x.vars && "label" in x.vars ? { ...x.vars, label: tr(String(x.vars.label)) } : x.vars)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="dash-sum">
        <h2 id="dash-sum" className="sr-only">
          {tr("Summary")}
        </h2>
        <ul className="dash-tiles">{tiles(m, now, prev, streak, weight, today)}</ul>
      </section>

      <section className="card dash-charts" aria-labelledby="dash-days">
        <h2 id="dash-days" className="card-title">
          {tr("Day by day")}
        </h2>
        <div className="chart-grid-wrap">
          <BarChart title={tr("Tasks done (%)")} data={series("pct")} unit="%" goal={100} goalLabel={tr("All done")} format={(v) => `${v}%`} />
          <BarChart title={tr("Steps")} data={series("steps")} unit={tr("steps")} goal={pts[pts.length - 1].stepGoal} note={diaryNote} />
          <BarChart title={tr("Sleep (hours)")} data={series("sleep")} unit="h" digits={1} goal={t.sleep} />
          <BarChart title={tr("Water (glasses)")} data={series("water")} unit={tr("glasses")} goal={t.water} />
          <BarChart title={tr("Calories eaten")} data={series("kcal")} unit="kcal" goal={pts[pts.length - 1].kcalGoal} goalLabel={tr("Need")} note={diaryNote} />
          <LineChart title={tr("Weight (kg)")} data={pts.map((p) => ({ date: p.date, value: weight.points.find((w) => w.date === p.date)?.kg ?? null }))} unit="kg" />
        </div>
      </section>

      <section className="card" aria-labelledby="dash-nut">
        <h2 id="dash-nut" className="card-title">
          {tr("Average nutrition a day")}
        </h2>
        {nutrients.days ? (
          <>
            <p className="small muted">{tr("Over {n} days with meals logged, against {name}'s daily needs.", { n: nutrients.days, name: m.name })}</p>
            <ul className="nutri-list">
              {nutrients.rows.map((r) => (
                <Row key={r.key} r={r} />
              ))}
            </ul>
          </>
        ) : (
          <p className="small muted">
            {tr("No meals logged in this period.")} <Link href="/today#meals">{tr("Log a meal")}</Link>
          </p>
        )}
        {diaryNote && <p className="small muted">{diaryNote}</p>}
      </section>

      <section className="card" aria-labelledby="dash-move">
        <h2 id="dash-move" className="card-title">
          {tr("Activity by kind")}
        </h2>
        {mix.length ? (
          <ul className="nutri-list">
            {mix.map((x) => (
              <li key={x.sport} className="nutri-row">
                <span className="nutri-name">{tr(x.label)}</span>
                <span className="nutri-val">{hm(x.minutes)}</span>
                <div className="bar" aria-hidden>
                  <div style={{ width: `${(x.minutes / maxMove) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="small muted">{tr("No activities logged in this period.")}</p>
        )}
      </section>

      {family.length > 0 && (
        <section className="card" aria-labelledby="dash-fam">
          <h2 id="dash-fam" className="card-title">
            {tr("Family side by side")}
          </h2>
          <div className="table-scroll" tabIndex={0} role="region" aria-label={tr("Family table")}>
            <table className="dash-table">
              <thead>
                <tr>
                  <th scope="col">{tr("Name")}</th>
                  <th scope="col">{tr("Tasks")}</th>
                  <th scope="col">{tr("Active")}</th>
                  <th scope="col">{tr("Streak")}</th>
                  <th scope="col">{tr("Steps")}</th>
                  <th scope="col">{tr("Sleep")}</th>
                  <th scope="col">{tr("Water")}</th>
                </tr>
              </thead>
              <tbody>
                {family.map((f) => (
                  <tr key={f.m.id} aria-current={f.m.id === m.id ? "true" : undefined}>
                    <th scope="row">
                      <button type="button" className="link-button" onClick={() => setPick(f.m.id)}>
                        {f.m.name}
                      </button>
                    </th>
                    <td>{pct(f.sum.tasksPct)}</td>
                    <td>
                      {f.sum.activeDays}/{f.sum.days}
                    </td>
                    <td>{f.streak}</td>
                    <td>{f.sum.steps === null ? "—" : num(f.sum.steps)}</td>
                    <td>{f.sum.sleep === null ? "—" : `${num(f.sum.sleep, 1)} h`}</td>
                    <td>
                      {f.sum.waterDays}/{f.sum.logged || f.sum.days}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="small muted dash-private">🔒 {tr("Worked out on this phone from your synced data. Nothing extra is sent anywhere.")}</p>
    </div>
  );
}
