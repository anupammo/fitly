// What each page's link preview says. Used by /og/[kind]/[slug] and by each page's metadata.
import { TOOLS, getTool, type ToolCategory } from "./tools";
import { FOODS, getFood } from "@/data/foods";
import { getAllPosts, getPost } from "./blog";
import type { IconName } from "./family";
import type { OgCard } from "./og";

const TOOL_ICON: Record<string, IconName> = {
  "bmi-calculator": "scale", "calorie-calculator": "flame", "bmr-calculator": "gauge", "ideal-weight-calculator": "target",
  "body-fat-calculator": "scale", "waist-to-hip-ratio-calculator": "target", "water-intake-calculator": "water", "protein-calculator": "bowl",
  "macro-calculator": "bowl", "calories-burned-calculator": "flame", "steps-to-km-calculator": "steps", "heart-rate-zone-calculator": "heart",
  "period-calculator": "calendar", "pregnancy-due-date-calculator": "baby", "pregnancy-weight-gain-calculator": "baby", "sleep-calculator": "moon",
};
const CATEGORY_ICON: Record<ToolCategory, IconName> = { Body: "scale", Nutrition: "bowl", Fitness: "dumbbell", "Women's health": "calendar", Wellness: "leaf" };
export const toolIcon = (slug: string, cat?: ToolCategory): IconName => TOOL_ICON[slug] ?? (cat ? CATEGORY_ICON[cat] : "gauge");

const FOOD_ICON: Record<string, IconName> = { Breads: "bowl", Breakfast: "sun", "Dal & Curry": "bowl", Rice: "bowl", Dairy: "drop", Drinks: "water", Fruits: "apple", Sweets: "star", Snacks: "flame", Protein: "dumbbell" };

const PAGES: Record<string, OgCard> = {
  home: { chip: "Free health app", title: "Your family's daily health game", sub: "Health profiles for everyone at home, a daily checklist with XP and badges, and reminders that keep the streak alive.", icon: "family", accent: "green", facts: ["Daily checklist", "Streaks & badges", "Reminders"] },
  tools: { chip: "Free calculators", title: `${TOOLS.length} free health calculators`, sub: "BMI, calories, protein, water, body fat, heart rate, period, due date and sleep. No sign-up.", icon: "gauge", accent: "blue", facts: ["BMI", "Calories", "Protein", "Water"] },
  calories: { chip: "Indian food calories", title: `Calories in ${FOODS.length}+ Indian foods`, sub: "Per katori, roti and plate: roti, rice, dal, idli, dosa, paneer, biryani, sweets and more.", icon: "bowl", accent: "orange", facts: ["Calories", "Protein", "Carbs", "Fat"] },
  blog: { chip: "Health guides", title: "Practical health guides for Indian families", sub: "Weight loss, Indian diet, protein, diabetes prevention and fitness, in plain words.", icon: "leaf", accent: "purple" },
  today: { chip: "Daily checklist", title: "Tick off today's healthy habits", sub: "Water, steps, fruit and veg, protein, sleep and medicines in one tap, for every family member.", icon: "calendar", accent: "green", stat: { value: "+15 XP", label: "for every habit" } },
  family: { chip: "Family health", title: "Health profiles for the whole family", sub: "A plan for each person's age, goal, diet and health conditions, with a 0 to 100 health score.", icon: "family", accent: "green" },
  rewards: { chip: "Rewards", title: "XP, levels and badges for healthy habits", sub: "Keep the streak alive, unlock badges and climb the family leaderboard.", icon: "trophy", accent: "gold" },
  tracker: { chip: "Food & water", title: "Track food and water in seconds", sub: "Log meals from Indian foods and count every glass of water (250 ml).", icon: "water", accent: "blue" },
  install: { chip: "Install the app", title: "Fitly on your home screen", sub: "Works offline, sends reminders and opens in one tap. Free, no app store needed.", icon: "phone", accent: "green" },
  about: { chip: "About Fitly", title: "Free health app made for India", sub: "General health information for families, not medical advice.", icon: "heart", accent: "rose" },
  challenges: { chip: "Family challenge", title: "7-day health challenges for the whole family", sub: "Water, walking, fruit and veg, no sugar or sleep: win together.", icon: "rocket", accent: "rose" },
  growth: { chip: "Child growth", title: "Your child's growth on the WHO charts", sub: "Height, weight and BMI percentiles in plain words.", icon: "ruler", accent: "blue" },
  shopping: { chip: "Family shopping", title: "One shopping list for the whole family", sub: "Weekly suggestions that fit everyone's diet and health.", icon: "cart", accent: "green" },
  checkin: { chip: "Daily check-in", title: "Sleep, water, work and sport in one minute", sub: "Answer a few questions and get tips that fit your day.", icon: "moon", accent: "purple" },
};

export function ogParams(): { kind: string; slug: string }[] {
  return [
    ...Object.keys(PAGES).map((slug) => ({ kind: "page", slug })),
    ...TOOLS.map((t) => ({ kind: "tool", slug: t.slug })),
    ...FOODS.map((f) => ({ kind: "food", slug: f.slug })),
    ...getAllPosts().map((p) => ({ kind: "blog", slug: p.slug })),
  ];
}

const trimNum = (n: number) => String(Number(n.toFixed(1)));

export function ogCard(kind: string, slug: string): OgCard | null {
  if (kind === "page") return PAGES[slug] ?? null;
  if (kind === "tool") {
    const t = getTool(slug);
    return t ? { chip: `Free ${t.category} calculator`, title: t.name, sub: t.short, icon: toolIcon(t.slug, t.category), accent: "blue", stat: { value: "Free", label: "No sign-up, instant result" } } : null;
  }
  if (kind === "food") {
    const f = getFood(slug);
    return f
      ? {
          chip: `${f.category} · ${f.diet === "veg" ? "Veg" : f.diet === "egg" ? "Egg" : "Non-veg"}`,
          title: `Calories in ${f.name}`,
          sub: `${f.serving} (${f.grams} g)`,
          icon: FOOD_ICON[f.category] ?? "bowl",
          accent: "orange",
          stat: { value: String(f.kcal), label: `kcal per ${f.serving.replace(/^1 /, "")}` },
          facts: [`${trimNum(f.protein)} g protein`, `${trimNum(f.carbs)} g carbs`, `${trimNum(f.fat)} g fat`],
        }
      : null;
  }
  if (kind === "blog") {
    const p = getPost(slug);
    return p ? { chip: p.tags[0] ?? "Health guide", title: p.title, sub: p.description, icon: "leaf", accent: "purple", stat: { value: `${p.readingMinutes} min`, label: "read" } } : null;
  }
  return null;
}

export const ogPath = (kind: "page" | "tool" | "food" | "blog", slug: string) => `/og/${kind}/${slug}`;
