import Link from "next/link";
import { TOOLS } from "@/lib/tools";
import { FOODS } from "@/data/foods";
import { getAllPosts } from "@/lib/blog";
import Icon3D from "@/components/Icon3D";
import type { IconName } from "@/lib/family";
import { HomeShare, InviteButton } from "@/components/app/LinkShare";
import { T } from "@/components/app/LangToggle";
import { FamilyFlag, FamilyToday, HomeGreeting, HomeHeroCta } from "@/components/app/HomeHello";
import { foodEmoji } from "@/data/emoji";

const FEATURED = ["bmi-calculator", "calorie-calculator", "protein-calculator", "water-intake-calculator", "period-calculator", "sleep-calculator"];
const POPULAR_FOODS = ["roti", "white-rice", "idli", "poha", "dal-tadka", "paneer", "samosa", "banana"];
const TOOL_ICONS: Record<string, IconName> = {
  "bmi-calculator": "scale",
  "calorie-calculator": "flame",
  "protein-calculator": "bowl",
  "water-intake-calculator": "water",
  "period-calculator": "calendar",
  "sleep-calculator": "moon",
};

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: "family", title: "Profiles for the whole family", text: "Parents, kids and grandparents, each with a plan made for their age, goal, diet and health conditions." },
  { icon: "heart", title: "Health scope and tips", text: "A 0 to 100 score for every member, the top areas to improve, and step-by-step tips that fit an Indian home." },
  { icon: "calendar", title: "A daily checklist", text: "Water, steps, fruit and veg, protein, sleep and medicines, ticked off in one tap." },
  { icon: "medal", title: "XP, levels and badges", text: "Earn XP for every habit, keep streaks alive, unlock badges and climb the family leaderboard." },
  { icon: "trophy", title: "Milestones that add up", text: "First 7-day streak, first kilogram, healthy BMI. Long goals become weekly wins." },
  { icon: "bell", title: "Reminders that help", text: "Water breaks, walks, medicines and an evening check-in, at the times you choose." },
];

export default function Home() {
  const tools = FEATURED.map((s) => TOOLS.find((t) => t.slug === s)!);
  const foods = POPULAR_FOODS.map((s) => FOODS.find((f) => f.slug === s)!);
  const posts = getAllPosts().slice(0, 3);

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-text">
          <FamilyFlag />
          <span className="pill for-new"><T>Free · No sign-up · Made for India</T></span>
          <HomeGreeting />
          <h1>
            <T>Your family's</T> <span className="grad"><T>daily health game</T></span>
          </h1>
          <p className="lead for-new">
            <T>{`Health profiles for everyone at home, a daily checklist that rewards every habit, and reminders that keep the streak alive. Plus ${TOOLS.length} free calculators and calories in ${FOODS.length}+ Indian foods.`}</T>
          </p>
          <div className="btn-row for-new">
            <Link href="/today" className="btn btn-lg">
              <T>Start your family plan</T>
            </Link>
            <Link href="/tools" className="btn secondary btn-lg">
              <T>Free health tools</T>
            </Link>
          </div>
          <HomeHeroCta />
          <InviteButton className="link-button hero-share" />
        </div>
        <div className="phone-art for-new" aria-hidden>
          <div className="phone">
            <div className="phone-notch" />
            <div className="phone-screen">
              <p className="ps-hello">Good morning, Asha</p>
              <div className="ps-avatars">
                <i style={{ background: "linear-gradient(135deg,#7ee8b8,#0f9d6b)" }} />
                <i style={{ background: "linear-gradient(135deg,#8ec5ff,#2563eb)" }} />
                <i style={{ background: "linear-gradient(135deg,#ffb4c8,#e11d5a)" }} />
                <i style={{ background: "linear-gradient(135deg,#ffd38a,#ea8a00)" }} />
              </div>
              <svg viewBox="0 0 120 120" className="ps-rings">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#0f9d6b" strokeOpacity=".15" strokeWidth="11" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="#0f9d6b" strokeWidth="11" strokeLinecap="round" strokeDasharray="327" strokeDashoffset="90" transform="rotate(-90 60 60)" />
                <circle cx="60" cy="60" r="37" fill="none" stroke="#2563eb" strokeOpacity=".15" strokeWidth="11" />
                <circle cx="60" cy="60" r="37" fill="none" stroke="#2563eb" strokeWidth="11" strokeLinecap="round" strokeDasharray="232" strokeDashoffset="80" transform="rotate(-90 60 60)" />
                <circle cx="60" cy="60" r="22" fill="none" stroke="#f0642a" strokeOpacity=".15" strokeWidth="11" />
                <circle cx="60" cy="60" r="22" fill="none" stroke="#f0642a" strokeWidth="11" strokeLinecap="round" strokeDasharray="138" strokeDashoffset="0" transform="rotate(-90 60 60)" />
              </svg>
              {(
                [
                  ["water", "6 of 10 glasses · 1.5 L", false],
                  ["steps", "Walk 7,000 steps", true],
                  ["apple", "5 fruit and veg", false],
                  ["moon", "In bed by 23:00", true],
                ] as [IconName, string, boolean][]
              ).map(([icon, text, done]) => (
                <div key={text} className={`ps-task${done ? " done" : ""}`}>
                  <Icon3D name={icon} size={22} />
                  <span>{text}</span>
                  <i />
                </div>
              ))}
            </div>
          </div>
          <Icon3D name="flame" size={64} className="float-a fl-1" />
          <Icon3D name="trophy" size={70} className="float-b fl-2" />
          <Icon3D name="water" size={54} className="float-c fl-3" />
          <Icon3D name="medal" size={60} className="float-d fl-4" />
          <div className="xp-bubble fl-5">+15 XP</div>
        </div>
      </section>

      <FamilyToday />

      <section className="section for-new">
        <h2><T>Everything your family needs, every day</T></h2>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature">
              <Icon3D name={f.icon} size={52} />
              <h3><T>{f.title}</T></h3>
              <p><T>{f.text}</T></p>
            </div>
          ))}
        </div>
        <div className="btn-row for-new">
          <Link href="/today" className="btn">
            <T>Create your first profile</T>
          </Link>
        </div>
      </section>

      <HomeShare />

      <section className="section">
        <h2><T>Popular tools</T></h2>
        <div className="grid">
          {tools.map((t) => (
            <Link key={t.slug} href={`/tools/${t.slug}`} className="card card-icon">
              <Icon3D name={TOOL_ICONS[t.slug] ?? "gauge"} size={44} />
              <span>
                <span className="pill">{t.category}</span>
                <h3>{t.name}</h3>
                <p>{t.short}</p>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <h2><T>Calories in Indian food</T></h2>
        <ul className="food-list">
          {foods.map((f) => (
            <li key={f.slug}>
              <Link href={`/calories/${f.slug}`}>
                <span>
                  <i className={`diet ${f.diet}`} aria-hidden />
                  <span className="food-emoji" aria-hidden>{foodEmoji(f)}</span>
                  {f.name}
                </span>
                <span className="muted">{f.kcal} kcal</span>
              </Link>
            </li>
          ))}
        </ul>
        <p>
          <Link href="/calories"><T>{`See all ${FOODS.length} foods`}</T> →</Link>
        </p>
      </section>

      {posts.length > 0 && (
        <section className="section">
          <h2><T>From the blog</T></h2>
          <div className="grid">
            {posts.map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="card">
                <span className="pill">{p.tags[0] ?? "Health"}</span>
                <h3>{p.title}</h3>
                <p>{p.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
