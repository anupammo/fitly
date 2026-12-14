"use client";
// Today shows one person: you. A "Family" button opens the others, so you can check or
// update someone's day and come back to yours in one tap.
import { useEffect, useState } from "react";
import Link from "next/link";
import { dayProgress, mainMember, type FamilyState, type Member } from "@/lib/family";
import { useSync } from "@/lib/sync";
import { haptic, updateFamily } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";
import { ProgressRing } from "./Rings";
import Avatar from "./Avatar";
import RemindSheet from "./RemindSheet";

const VIEWING = "fitly:viewing";

/** This phone's own person: the profile linked to the signed-in account, else "Me". */
export const pickMe = (s: Pick<FamilyState, "members">, userId?: string | null): Member | undefined =>
  s.members.find((m) => userId && m.account === userId) ?? mainMember(s);
export function useMe(s: FamilyState): Member | undefined {
  return pickMe(s, useSync().user?.id);
}

export default function ProfileBar({ s, active, today, year }: { s: FamilyState; active: Member; today: string; year: number }) {
  const me = useMe(s);
  const [open, setOpen] = useState(false);
  const [remind, setRemind] = useState<Member | null>(null);
  const others = s.members.filter((m) => m.id !== me?.id);
  const mine = me?.id === active.id;
  const pct = dayProgress(active, s.logs[today], today).pct;

  // Opening the app shows your own day; looking at someone else lasts until you switch back.
  useEffect(() => {
    if (!me || s.activeId === me.id) return;
    let viewing = false;
    try {
      viewing = sessionStorage.getItem(VIEWING) === "1";
    } catch {}
    if (!viewing) updateFamily((st) => ({ ...st, activeId: me.id }));
    // Only on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  const show = (m: Member) => {
    haptic(6);
    try {
      sessionStorage.setItem(VIEWING, m.id === me?.id ? "0" : "1");
    } catch {}
    updateFamily((st) => ({ ...st, activeId: m.id }));
    setOpen(false);
  };

  return (
    <>
      <div className={`profile-bar${mine ? "" : " is-other"}`}>
        <Link href="/family" className="pb-me" aria-label={tr("Open {name}'s profile", { name: active.name })}>
          <ProgressRing value={pct} size={58} stroke={4}>
            <Avatar member={active} year={year} size={46} />
          </ProgressRing>
          <span>
            <b>{mine ? tr("Your day") : tr("{name}'s day", { name: active.name })}</b>
            <small className="muted">{tr("{n}% done today", { n: Math.round(pct * 100) })}</small>
          </span>
        </Link>
        {others.length > 0 ? (
          <button type="button" className="pb-family" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <span className="pb-faces" aria-hidden>
              {others.slice(0, 3).map((m) => (
                <Avatar key={m.id} member={m} year={year} size={26} />
              ))}
            </span>
            <span>{tr("Family")}</span>
            <span aria-hidden>›</span>
          </button>
        ) : (
          <Link href="/family?new=1" className="pb-family">
            <span aria-hidden>👨‍👩‍👧</span>
            <span>{tr("Add family")}</span>
          </Link>
        )}
      </div>
      {!mine && me && (
        <p className="pb-viewing" role="status">
          {tr("You're updating {name}'s day.", { name: active.name })}{" "}
          <button type="button" className="link-button" onClick={() => setRemind(active)}>
            🔔 {tr("Remind {name}", { name: active.name.split(" ")[0] })}
          </button>{" "}
          ·{" "}
          <button type="button" className="link-button" onClick={() => show(me)}>
            {tr("Back to my day")}
          </button>
        </p>
      )}

      {open && (
        <div className="sheet-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <div className="sheet pb-sheet" role="dialog" aria-modal="true" aria-label={tr("Family")} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-grip" aria-hidden />
            <h2>{tr("Your family today")}</h2>
            <p className="muted small">{tr("Tap someone to see or update their day. Tap 🔔 to remind them about what's left.")}</p>
            <ul className="pb-list">
              {[...(me ? [me] : []), ...others].map((m) => {
                const p = dayProgress(m, s.logs[today], today);
                return (
                  <li key={m.id}>
                    <button type="button" aria-current={m.id === active.id} onClick={() => show(m)}>
                      <ProgressRing value={p.pct} size={48} stroke={4}>
                        <Avatar member={m} year={year} size={38} />
                      </ProgressRing>
                      <span>
                        <b>
                          {m.name}
                          {m.id === me?.id ? ` · ${tr("You")}` : ""}
                        </b>
                        <small className="muted">{tr("{a} of {b} tasks done", { a: p.done, b: p.total })}</small>
                      </span>
                      <span className="pb-pct">{Math.round(p.pct * 100)}%</span>
                    </button>
                    {m.id !== me?.id && (
                      <button
                        type="button"
                        className="pb-bell"
                        aria-label={tr("Remind {name}", { name: m.name })}
                        title={tr("Remind {name}", { name: m.name })}
                        onClick={() => {
                          haptic(6);
                          setOpen(false);
                          setRemind(m);
                        }}
                      >
                        <span aria-hidden>🔔</span>
                        {p.done < p.total && <small>{p.total - p.done}</small>}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="btn-row">
              {s.members.length < 8 && (
                <Link href="/family?new=1" className="btn btn-ghost">
                  + {tr("Add a family member")}
                </Link>
              )}
              <Link href="/family" className="btn">
                {tr("Manage family")}
              </Link>
            </div>
          </div>
        </div>
      )}
      {remind && <RemindSheet s={s} member={remind} me={me} today={today} year={year} onClose={() => setRemind(null)} />}
    </>
  );
}
