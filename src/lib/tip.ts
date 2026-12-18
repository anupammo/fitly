"use client";
// The daily tip sent as a notification, in the app's language. Most days it is the top insight from
// the main user's habits; every other day, a local food or weather tip when we know the region.
import { localIso, mainMember, type FamilyState } from "./family";
import { insights } from "./habits";
import { t } from "./i18n";
import { regionTipToday } from "./nudges";

export function dailyTip(s: FamilyState, now = new Date()): string | null {
  const m = mainMember(s);
  if (!m) return null;
  const day = Math.floor(now.getTime() / 86400000);
  const top = insights(s, m, localIso(now))[0];
  const urgent = top && top.key !== "great" && top.key !== "start";
  if (!s.region && day % 3 === 0) return t("Add your state on the Family page to get local food and weather tips 📍");
  const local = regionTipToday(s, now);
  if (local && (!urgent || day % 2 === 0)) return `📍 ${t(local)}`.slice(0, 160);
  if (!top) return null;
  return `${t(top.title, top.vars)}. ${t(top.text, top.vars)}`.slice(0, 160);
}
