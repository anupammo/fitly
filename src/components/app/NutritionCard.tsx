"use client";
// The day's nutrition dashboard: calories in and out, macros, and vitamins and minerals against
// the person's own daily needs. Built from everything logged in meals, drinks and activity.
import { useEffect, useState } from "react";
import type { Member } from "@/lib/family";
import { dayNutrition, type NutriRow } from "@/lib/daylog";
import { useFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";

const fmt = (n: number) => n.toLocaleString("en-IN");

export function Row({ r }: { r: NutriRow }) {
  const pct = r.need ? r.have / r.need : 0;
  // For limits (fat, added sugar), going over is the warning; for the rest, falling short is.
  const cls = r.limit ? (pct > 1 ? "low" : pct > 0.85 ? "mid" : "") : pct < 0.35 ? "low" : pct < 0.75 ? "mid" : "";
  return (
    <li className="nutri-row">
      <span className="nutri-name">
        <span aria-hidden>{r.emoji}</span> {tr(r.label)}
      </span>
      <span className="nutri-val">
        {fmt(r.have)}
        <small>
          /{fmt(r.need)} {r.unit}
          {r.limit ? ` ${tr("max")}` : ""}
        </small>
      </span>
      <div className="bar" aria-hidden>
        <div style={{ width: `${Math.min(1, pct) * 100}%` }} className={cls} />
      </div>
    </li>
  );
}

export default function NutritionCard({ member, today }: { member: Member; today: string }) {
  const s = useFamily();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;
  const n = dayNutrition(s.diary, today, member);
  const pct = Math.min(1, n.eaten / n.kcalGoal);
  const short = n.micros.filter((r) => r.have < r.need * 0.5).map((r) => tr(r.label));

  return (
    <section className="card nutri-card" id="nutrition" aria-labelledby="nutri-title">
      <div className="meds-top">
        <h2 id="nutri-title">🥗 {tr("Today's nutrition")}</h2>
        <a href="#meals" className="meds-count">
          🍽️ {tr("Log food")}
        </a>
      </div>
      <ul className="kcal-strip">
        <li>
          <b>{fmt(n.eaten)}</b>
          <small>{tr("eaten")}</small>
        </li>
        <li>
          <b>{fmt(n.burned)}</b>
          <small>{tr("burned")}</small>
        </li>
        <li>
          <b>{fmt(n.kcalGoal)}</b>
          <small>{tr("daily need")}</small>
        </li>
        <li className={n.left < 0 ? "over" : ""}>
          <b>{fmt(Math.abs(n.left))}</b>
          <small>{n.left < 0 ? tr("over") : tr("left")}</small>
        </li>
      </ul>
      <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={n.kcalGoal} aria-valuenow={n.eaten} aria-label={tr("Calories eaten")}>
        <div style={{ width: `${pct * 100}%` }} />
      </div>
      {n.empty ? (
        <p className="small muted">{tr("Log meals, snacks and drinks to see your calories, protein, vitamins and minerals here.")}</p>
      ) : (
        <>
          <h3 className="ts-h">{tr("Macros")}</h3>
          <ul className="nutri-list">
            {n.macros.map((r) => (
              <Row key={r.key} r={r} />
            ))}
          </ul>
          <h3 className="ts-h">{tr("Vitamins and minerals")}</h3>
          <ul className="nutri-list">
            {n.micros.map((r) => (
              <Row key={r.key} r={r} />
            ))}
          </ul>
          {short.length > 0 && <p className="small muted">💡 {tr("Low so far: {list}. Your meal ideas below fill these gaps.", { list: short.join(", ") })}</p>}
        </>
      )}
    </section>
  );
}
