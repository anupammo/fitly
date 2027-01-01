"use client";

import { searchFoods } from "@/lib/foodSearch";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FOODS, FOOD_CATEGORIES } from "@/data/foods";
import { foodEmoji } from "@/data/emoji";
import { useT } from "@/lib/i18n";

export default function FoodSearch() {
  const tr = useT();
  const [q, setQ] = useState("");
  const [diet, setDiet] = useState<"all" | "veg">("all");
  const matches = useMemo(() => {
    const pool = FOODS.filter((f) => diet === "all" || f.diet === "veg");
    return q.trim() ? searchFoods(q, pool, pool.length) : pool;
  }, [q, diet]);

  return (
    <>
      <div className="search">
        <label htmlFor="food-q" className="small muted">
          {tr("Search in English or Hindi")}
        </label>
        <input id="food-q" type="search" placeholder={tr("e.g. roti, दाल, biryani")} value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="check small" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={diet === "veg"} onChange={(e) => setDiet(e.target.checked ? "veg" : "all")} />
          {tr("Vegetarian only")}
        </label>
      </div>
      {matches.length === 0 && <p className="muted">{tr("No foods match “{q}”. We add new foods every week.", { q })}</p>}
      {FOOD_CATEGORIES.map((cat) => {
        const list = matches.filter((f) => f.category === cat);
        if (!list.length) return null;
        return (
          <section key={cat} className="section">
            <h2>{tr(cat)}</h2>
            <ul className="food-list">
              {list.map((f) => (
                <li key={f.slug}>
                  <Link href={`/calories/${f.slug}`}>
                    <span>
                      <i className={`diet ${f.diet}`} aria-label={tr(f.diet === "veg" ? "Vegetarian" : f.diet === "egg" ? "Contains egg" : "Non-vegetarian")} />
                      <span className="food-emoji" aria-hidden>{foodEmoji(f)}</span>
                      {tr(f.name)} <span className="muted small">({tr(f.serving)})</span>
                    </span>
                    <span className="muted">{tr(`${f.kcal} kcal`)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
