import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FOODS, getFood, per100g } from "@/data/foods";
import { caloriesBurned } from "@/lib/calculators";
import { foodEmoji } from "@/data/emoji";
import { T } from "@/components/app/LangToggle";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return FOODS.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = getFood((await params).slug);
  if (!f) return {};
  return {
    title: `Calories in ${f.name} (${f.serving}) — ${f.kcal} kcal`,
    description: `${f.serving} of ${f.name} (${f.hindi}) has about ${f.kcal} calories, ${f.protein} g protein, ${f.carbs} g carbs and ${f.fat} g fat.`,
    alternates: { canonical: `/calories/${f.slug}` },
    ...shareMeta({ title: `Calories in ${f.name}: ${f.kcal} kcal per ${f.serving}`, description: `${f.protein} g protein, ${f.carbs} g carbs, ${f.fat} g fat. Free Indian food calorie chart on Fitly.`, image: ogPath("food", f.slug), alt: `Calories in ${f.name}` }),
  };
}

const minutesToBurn = (kcal: number, activity: "walkingBrisk" | "running" | "yoga") =>
  Math.round((kcal / caloriesBurned(activity, 60, 60)) * 60);

export default async function FoodPage({ params }: Props) {
  const f = getFood((await params).slug);
  if (!f) notFound();
  const p = per100g(f);
  const similar = FOODS.filter((x) => x.category === f.category && x.slug !== f.slug).slice(0, 6);
  const dietLabel = { veg: "Vegetarian", egg: "Contains egg", nonveg: "Non-vegetarian" }[f.diet];

  return (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/"><T>Home</T></Link> / <Link href="/calories"><T>Food calories</T></Link> / <T>{f.name}</T>
      </nav>
      <div className="food-hero" aria-hidden>
        {foodEmoji(f)}
      </div>
      <h1>
        <T>{`Calories in ${f.name}`}</T> <span className="muted">({f.hindi})</span>
      </h1>
      <p className="lead">
        <T>{`${f.serving} (${f.grams} g) of ${f.name} has about ${f.kcal} calories.`}</T>
      </p>

      <div className="stat-row">
        <div className="stat"><b>{f.kcal}</b><span><T>kcal</T></span></div>
        <div className="stat"><b>{f.protein} g</b><span><T>protein</T></span></div>
        <div className="stat"><b>{f.carbs} g</b><span><T>carbs</T></span></div>
        <div className="stat"><b>{f.fat} g</b><span><T>fat</T></span></div>
        <div className="stat"><b>{f.fiber} g</b><span><T>fibre</T></span></div>
      </div>

      <div className="prose">
        <h2><T>Nutrition facts</T></h2>
        <table className="data-table">
          <thead>
            <tr><th><T>Nutrient</T></th><th className="num"><T>{`Per ${f.serving}`}</T></th><th className="num"><T>Per 100 g</T></th></tr>
          </thead>
          <tbody>
            <tr><td><T>Calories</T></td><td className="num">{f.kcal} kcal</td><td className="num">{p.kcal} kcal</td></tr>
            <tr><td><T>Protein</T></td><td className="num">{f.protein} g</td><td className="num">{p.protein} g</td></tr>
            <tr><td><T>Carbohydrates</T></td><td className="num">{f.carbs} g</td><td className="num">{p.carbs} g</td></tr>
            <tr><td><T>Fat</T></td><td className="num">{f.fat} g</td><td className="num">{p.fat} g</td></tr>
            <tr><td><T>Fibre</T></td><td className="num">{f.fiber} g</td><td className="num">{p.fiber} g</td></tr>
          </tbody>
        </table>
        <p className="small muted">
          <i className={`diet ${f.diet}`} aria-hidden /> <T>{dietLabel}</T> · <T>{`Category: ${f.category}`}</T>
        </p>

        <h2><T>{`How long to burn ${f.kcal} calories?`}</T></h2>
        <p><T>For a 60 kg adult, roughly:</T></p>
        <ul>
          <li><T>{`${minutesToBurn(f.kcal, "walkingBrisk")} minutes of brisk walking`}</T></li>
          <li><T>{`${minutesToBurn(f.kcal, "running")} minutes of running`}</T></li>
          <li><T>{`${minutesToBurn(f.kcal, "yoga")} minutes of yoga`}</T></li>
        </ul>
        <p>
          <T>Find your own numbers:</T> <Link href="/tools/calories-burned-calculator"><T>Calories Burned Calculator</T></Link> ·{" "}
          <Link href="/tracker"><T>Log it in the daily tracker</T></Link>
        </p>

        {!f.verified && (
          <p className="notice">
            <T>Values are approximate and depend on recipe, oil and portion size. This entry is awaiting verification by our dietitian panel.</T>
          </p>
        )}
      </div>

      {similar.length > 0 && (
        <section className="section">
          <h2><T>{`More in ${f.category}`}</T></h2>
          <ul className="food-list">
            {similar.map((s) => (
              <li key={s.slug}>
                <Link href={`/calories/${s.slug}`}>
                  <span>
                    <span className="food-emoji" aria-hidden>{foodEmoji(s)}</span>
                    <T>{s.name}</T>
                  </span>
                  <span className="muted"><T>{`${s.kcal} kcal`}</T></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
