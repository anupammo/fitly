// Settings the owner changes from /admin: an announcement banner, a maintenance notice, features
// switched off, the reminder level new families start with, and the smallest group the admin
// dashboard shows. Pure and shared by server and browser; stored as one row in app_config.
import type { NudgeLevel } from "./family";

export const FEATURES = {
  dashboard: { label: "Insights dashboard", path: "/dashboard" },
  challenges: { label: "Family challenges", path: "/challenges" },
  kitchen: { label: "Family kitchen", path: "/kitchen" },
  shopping: { label: "Shopping list", path: "/shopping" },
  growth: { label: "Kids growth", path: "/growth" },
} as const;
export type Feature = keyof typeof FEATURES;

export type Announcement = { text: string; tone: "info" | "warn"; until?: string; link?: string };
export type AppConfig = {
  announcement: Announcement | null;
  maintenance: string | null;
  off: Feature[];
  defaultNudge: NudgeLevel;
  /** Breakdown groups smaller than this show as "<n" on the admin dashboard. */
  minGroup: number;
};

export const DEFAULT_CONFIG: AppConfig = { announcement: null, maintenance: null, off: [], defaultNudge: "balanced", minGroup: 10 };
export const MIN_GROUP_FLOOR = 3;

const text = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max) : "");
const isDate = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);

/** Cleans settings from the database or an admin's form; anything unknown falls back to the default. */
export function cleanConfig(x: unknown): AppConfig {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const a = (o.announcement && typeof o.announcement === "object" ? o.announcement : null) as Record<string, unknown> | null;
  const aText = a ? text(a.text, 200) : "";
  const link = a && typeof a.link === "string" && /^\/[a-z0-9\-/]*$/i.test(a.link) ? a.link.slice(0, 60) : undefined;
  const announcement: Announcement | null = aText
    ? { text: aText, tone: a?.tone === "warn" ? "warn" : "info", ...(isDate(a?.until) ? { until: a!.until as string } : {}), ...(link ? { link } : {}) }
    : null;
  const maintenance = text(o.maintenance, 200) || null;
  const off = Array.isArray(o.off) ? [...new Set(o.off.filter((f): f is Feature => typeof f === "string" && f in FEATURES))] : [];
  const defaultNudge: NudgeLevel = o.defaultNudge === "light" || o.defaultNudge === "coach" ? o.defaultNudge : "balanced";
  const n = Math.round(Number(o.minGroup));
  const minGroup = Number.isFinite(n) ? Math.max(MIN_GROUP_FLOOR, Math.min(50, n)) : DEFAULT_CONFIG.minGroup;
  return { announcement, maintenance, off, defaultNudge, minGroup };
}

/** The announcement to show today, if any (it stops after its "until" date). */
export const liveAnnouncement = (c: AppConfig, todayIso: string) => (c.announcement && (!c.announcement.until || c.announcement.until >= todayIso) ? c.announcement : null);

/** What the public /api/config sends to every phone: no admin-only fields. */
export const publicConfig = (c: AppConfig) => ({ announcement: c.announcement, maintenance: c.maintenance, off: c.off, defaultNudge: c.defaultNudge });
export type PublicConfig = ReturnType<typeof publicConfig>;
