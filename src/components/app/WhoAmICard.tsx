"use client";
// Asks someone signed in to a shared family which profile is theirs, so their Google photo
// shows on it on every phone. Hidden once a profile is linked, or after "Not now".
import { usePeople } from "@/lib/people";
import { useState } from "react";
import { setMyProfile, useSync } from "@/lib/sync";
import { useFamily } from "@/lib/useFamily";
import { t as tr, useLang } from "@/lib/i18n";
import Avatar from "./Avatar";

const SKIP = "fitly:whoami-skip";

export default function WhoAmICard() {
  useLang();
  const s = useFamily();
  const sync = useSync();
  const people = usePeople();
  const [hidden, setHidden] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem(SKIP) === "1";
    } catch {
      return false;
    }
  });
  const u = sync.user;
  if (!u || hidden || s.members.length === 0 || !people) return null;
  if (s.members.some((m) => m.account === u.id)) return null;
  // The "Me" profile is the family owner's; someone who joined picks one of the others.
  const free = s.members.filter((m) => !m.account && (people?.owner || m.relation !== "self"));
  if (!free.length) return null;
  const year = new Date().getFullYear();
  return (
    <section className="whoami-card card">
      <h3>{tr("Which profile is you?")}</h3>
      <p className="muted small">{tr("Tap your profile so your Google photo shows on it for the whole family.")}</p>
      <div className="chips who">
        {free.map((m) => (
          <button key={m.id} type="button" onClick={() => setMyProfile(m.id)}>
            <Avatar member={m} size={22} year={year} /> {m.name}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="link-button small"
        onClick={() => {
          try {
            localStorage.setItem(SKIP, "1");
          } catch {}
          setHidden(true);
        }}
      >
        {tr("Not now")}
      </button>
    </section>
  );
}
