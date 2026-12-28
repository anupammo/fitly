import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import Link from "next/link";
import { TOOLS, TOOL_CATEGORIES } from "@/lib/tools";
import Icon3D from "@/components/Icon3D";
import { T } from "@/components/app/LangToggle";

const TITLE = "Free Health & Fitness Calculators";
const DESCRIPTION = "BMI, calorie, BMR, protein, macro, water, body fat, heart rate, period, due date and sleep calculators. Free, no sign-up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  ...shareMeta({ title: TITLE, description: DESCRIPTION, image: ogPath("page", "tools") }),
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  return (
    <>
      <h1><T>Free health & fitness tools</T></h1>
      <p className="lead"><T>{`${TOOLS.length} calculators built on medical formulas, with Indian guidelines where they differ.`}</T></p>
      <div className="quick-grid">
        <Link href="/dashboard" className="quick">
          <Icon3D name="gauge" size={36} />
          <span>
            <b><T>Insights dashboard</T></b>
            <small><T>Your trends over 7, 30 and 90 days</T></small>
          </span>
        </Link>
        <Link href="/health" className="quick">
          <Icon3D name="heart" size={36} />
          <span>
            <b><T>Health file and emergency card</T></b>
            <small><T>Blood group, allergies, check-ups, history</T></small>
          </span>
        </Link>
        <Link href="/donate" className="quick">
          <Icon3D name="drop" size={36} />
          <span>
            <b><T>Blood and organ donation</T></b>
            <small><T>Find donors in your city, be a donor</T></small>
          </span>
        </Link>
        <Link href="/calories" className="quick">
          <Icon3D name="bowl" size={36} />
          <span>
            <b><T>Indian food calories</T></b>
            <small><T>Roti, dal, idli, biryani and more</T></small>
          </span>
        </Link>
        <Link href="/tracker" className="quick">
          <Icon3D name="apple" size={36} />
          <span>
            <b><T>Food and water tracker</T></b>
            <small><T>Log meals, calories and protein</T></small>
          </span>
        </Link>
        <Link href="/reminders" className="quick">
          <Icon3D name="bell" size={36} />
          <span>
            <b><T>Reminders</T></b>
            <small><T>Water, walks and medicines</T></small>
          </span>
        </Link>
      </div>
      {TOOL_CATEGORIES.map((cat) => (
        <section key={cat} className="section">
          <h2><T>{cat}</T></h2>
          <div className="grid">
            {TOOLS.filter((t) => t.category === cat).map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="card">
                <h3><T>{t.name}</T></h3>
                <p><T>{t.short}</T></p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
