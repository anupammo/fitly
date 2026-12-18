// Profile completeness: the few steps that make Fitly personal. Each step pays XP once, and
// finishing them all earns the "All set" badge. Steps already done are remembered in
// FamilyState.setup (merged as a union across phones), so undoing one never takes XP back.
import { SETUP_STEP_XP, type FamilyState, type IconName } from "./family";

export type SetupCtx = { signedIn: boolean; langChosen: boolean; pushOn: boolean };
export type SetupItem = { id: SetupId; title: string; text: string; icon: IconName; href: string; done: boolean };

export const SETUP_IDS = ["family", "routine", "place", "backup", "photo", "language", "reminders"] as const;
export type SetupId = (typeof SETUP_IDS)[number];
export const SETUP_XP = SETUP_STEP_XP;

export function setupItems(s: FamilyState, ctx: SetupCtx): SetupItem[] {
  const ever = new Set(s.setup ?? []);
  const now: Record<SetupId, boolean> = {
    family: s.members.length >= 2,
    routine: s.members.length > 0 && s.members.every((m) => Boolean(m.routine)),
    place: Boolean(s.region?.state || s.region?.city),
    backup: ctx.signedIn,
    photo: s.members.some((m) => Boolean(m.account)),
    language: ctx.langChosen,
    reminders: ctx.pushOn,
  };
  const meta: Record<SetupId, [string, string, IconName, string]> = {
    family: ["Add a family member", "Each person gets their own plan.", "family", "/family?new=1"],
    routine: ["Add everyone's routine", "Work, sport and sleep times make reminders fit the day.", "calendar", "/family"],
    place: ["Set your town", "For local food, weather and festival tips.", "pin", "/settings#location"],
    backup: ["Back up with Google", "Keep your data safe on every phone.", "shield", "/account"],
    photo: ["Pick your profile", "Your Google photo shows on it.", "user", "/settings#profile"],
    language: ["Choose your language", "English, Hindi or Bengali.", "globe", "/settings#language"],
    reminders: ["Turn on reminders", "Gentle nudges at the right time.", "bell", "/reminders"],
  };
  return SETUP_IDS.map((id) => {
    const [title, text, icon, href] = meta[id];
    return { id, title, text, icon, href, done: now[id] || ever.has(id) };
  });
}

/** Steps done now that are not yet remembered (to store, and to pay XP for). */
export const newlyDone = (s: FamilyState, items: SetupItem[]): SetupId[] => {
  const ever = new Set(s.setup ?? []);
  return items.filter((i) => i.done && !ever.has(i.id)).map((i) => i.id);
};

