"use client";
// The daily tip sent as a notification: the top insight for the main user, in the app's language.
import { localIso, mainMember, type FamilyState } from "./family";
import { insights } from "./habits";
import { t } from "./i18n";

export function dailyTip(s: FamilyState): string | null {
  const m = mainMember(s);
  if (!m) return null;
  const top = insights(s, m, localIso())[0];
  return `${t(top.title, top.vars)}. ${t(top.text, top.vars)}`.slice(0, 160);
}
