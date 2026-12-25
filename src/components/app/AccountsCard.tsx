"use client";
// "Sync on every device": each adult signs in with their own Google account, so their profile,
// logs and reminders follow them to any phone or computer. Children stay on a parent's account.
import { useEffect, useState } from "react";
import Link from "next/link";
import { ageOf, type Member } from "@/lib/family";
import { personFor, usePeople } from "@/lib/people";
import { setMyProfile, useSync } from "@/lib/sync";
import { fx, useFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import Avatar from "./Avatar";
import { ProfileInvite } from "./AccountLink";
import { GoogleButton } from "./AccountApp";

const localIso = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const isAdult = (m: Member, today: string) => ageOf(m, today) >= 18;

export default function AccountsCard() {
  useLang();
  const s = useFamily();
  const sync = useSync();
  const info = usePeople();
  const [today, setToday] = useState("");
  useEffect(() => setToday(localIso()), []);
  if (!today || sync.phase === "loading" || sync.phase === "unavailable" || !s.members.length) return null;
  const adults = s.members.filter((m) => isAdult(m, today));
  const kids = s.members.filter((m) => !isAdult(m, today));
  const me = sync.user;
  const linked = adults.filter((m) => m.account).length;
  const owner = Boolean(info?.owner);
  const iAmLinked = me && s.members.some((m) => m.account === me.id);

  return (
    <section className="card accounts-card" id="accounts" aria-labelledby="accounts-title">
      <div className="meds-top">
        <h2 id="accounts-title">🔄 {tr("Sync on every device")}</h2>
        {adults.length > 0 && <span className="meds-count">{tr("{a} of {b} adults linked", { a: linked, b: adults.length })}</span>}
      </div>
      <p className="small muted">{tr("Each adult signs in with their own Google account. Their profile, logs and reminders then follow them to any phone or computer.")}</p>
      {!me && <GoogleButton next="/family?signedin=1#accounts" label={tr("Sign in with Google")} />}
      <ul className="acct-list">
        {adults.map((m) => {
          const p = personFor(info, m.account);
          const mine = me && m.account === me.id;
          return (
            <li key={m.id}>
              <Avatar member={m} size={40} year={Number(today.slice(0, 4))} />
              <span className="dose-name">
                <b>{m.name}</b>
                <small className={m.account ? "ok" : "muted"}>
                  {m.account ? `✅ ${mine ? tr("Your Google account") : p?.email ?? p?.name ?? tr("Linked to Google")}` : `⚪ ${tr("Not linked yet")}`}
                </small>
              </span>
              {me && !m.account && !iAmLinked && (
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => {
                    setMyProfile(m.id);
                    fx({ kind: "toast", text: tr("Linked. The photo shows on every phone after the next sync.") });
                  }}
                >
                  {tr("This is me")}
                </button>
              )}
              {me && owner && !m.account && m.relation !== "self" && <ProfileInvite m={m} />}
            </li>
          );
        })}
        {kids.map((m) => (
          <li key={m.id} className="acct-kid">
            <Avatar member={m} size={40} year={Number(today.slice(0, 4))} />
            <span className="dose-name">
              <b>{m.name}</b>
              <small className="muted">👨‍👩‍👧 {tr("Under 18: managed on a parent's account")}</small>
            </span>
          </li>
        ))}
      </ul>
      {me && !owner && <p className="small muted">{tr("Only the person who started the family can send invite links.")}</p>}
      {me && (
        <Link href="/account" className="link-button small">
          {tr("Account and devices")} →
        </Link>
      )}
    </section>
  );
}
