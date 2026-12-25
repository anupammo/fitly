import type { Metadata } from "next";
import { shareMeta } from "@/lib/og";
import { ogPath } from "@/lib/ogCards";
import Link from "next/link";
import { TOOLS, TOOL_CATEGORIES } from "@/lib/tools";
import Icon3D from "@/components/Icon3D";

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
      <h1>Free health &amp; fitness tools</h1>
      <p className="lead">{TOOLS.length} calculators built on medical formulas, with Indian guidelines where they differ.</p>
      <div className="quick-grid">
        <Link href="/dashboard" className="quick">
          <Icon3D name="gauge" size={36} />
          <span>
            <b>Insights dashboard</b>
            <small>Your trends over 7, 30 and 90 days</small>
          </span>
        </Link>
        <Link href="/health" className="quick">
          <Icon3D name="heart" size={36} />
          <span>
            <b>Health file and emergency card</b>
            <small>Blood group, allergies, check-ups, history</small>
          </span>
        </Link>
        <Link href="/donate" className="quick">
          <Icon3D name="drop" size={36} />
          <span>
            <b>Blood and organ donation</b>
            <small>Find donors in your city, be a donor</small>
          </span>
        </Link>
        <Link href="/calories" className="quick">
          <Icon3D name="bowl" size={36} />
          <span>
            <b>Indian food calories</b>
            <small>Roti, dal, idli, biryani and more</small>
          </span>
        </Link>
        <Link href="/tracker" className="quick">
          <Icon3D name="apple" size={36} />
          <span>
            <b>Food and water tracker</b>
            <small>Log meals, calories and protein</small>
          </span>
        </Link>
        <Link href="/reminders" className="quick">
          <Icon3D name="bell" size={36} />
          <span>
            <b>Reminders</b>
            <small>Water, walks and medicines</small>
          </span>
        </Link>
      </div>
      {TOOL_CATEGORIES.map((cat) => (
        <section key={cat} className="section">
          <h2>{cat}</h2>
          <div className="grid">
            {TOOLS.filter((t) => t.category === cat).map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}`} className="card">
                <h3>{t.name}</h3>
                <p>{t.short}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
