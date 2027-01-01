// Today's checklist for one person, and the toolbar badge.
import { dayProgress, localIso, mainMember, type FamilyState, type Member } from "@/lib/family";
import { ext } from "./ext";

export const today = () => localIso();

/** Your own profile: the one linked to your account, else the family's "Me". */
export const meOf = (s: FamilyState, userId?: string): Member | undefined =>
  s.members.find((m) => userId && m.account === userId) ?? mainMember(s);

export function progress(s: FamilyState, m: Member) {
  const d = today();
  return dayProgress(m, s.logs[d], d);
}

/** Badge: tasks left today for you, or a tick when all are done. Empty when signed out. */
export async function setBadge(s: FamilyState | null, userId?: string) {
  const me = s ? meOf(s, userId) : undefined;
  if (!s || !me) {
    await ext.action.setBadgeText({ text: "" });
    await ext.action.setTitle({ title: "Fitly" });
    return;
  }
  const p = progress(s, me);
  const left = p.total - p.done;
  await ext.action.setBadgeBackgroundColor({ color: left ? "#f0642a" : "#0f9d6b" });
  if (ext.action.setBadgeTextColor) await ext.action.setBadgeTextColor({ color: "#ffffff" });
  await ext.action.setBadgeText({ text: left ? String(left) : "✓" });
  await ext.action.setTitle({ title: left ? `Fitly: ${left} of ${p.total} tasks left today` : "Fitly: all done today" });
}
