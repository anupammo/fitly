"use client";
// Opens a family link from another phone: previews the profiles in it and adds them here.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { decodeMembers, localIso, mergeMembers, RELATIONS, type Member } from "@/lib/family";
import { fx, getFamily, updateFamily, useHydrated } from "@/lib/useFamily";
import Avatar from "./Avatar";
import Mascot from "./Mascot";

export default function JoinApp() {
  const hydrated = useHydrated();
  const year = useMemo(() => Number((hydrated ? localIso() : "2000-01-01").slice(0, 4)), [hydrated]);
  const [members, setMembers] = useState<Member[] | null | undefined>(undefined);
  const [added, setAdded] = useState<number | null>(null);

  useEffect(() => {
    // The profiles travel in the URL fragment, which browsers never send to the server.
    const code = new URLSearchParams(window.location.hash.slice(1)).get("f") ?? "";
    setMembers(decodeMembers(code));
  }, []);

  if (!hydrated || members === undefined) return <div className="skeleton" aria-busy="true" />;
  if (!members || !members.length)
    return (
      <div className="notice">
        This family link is incomplete or damaged. Ask for a new one from <b>Family › Send to another phone</b>. <Link href="/family">Open your family</Link>
      </div>
    );

  const have = new Set(getFamily().members.map((m) => m.id));
  return (
    <div className="join">
      <Mascot mood="cheer" size={110} />
      <h1>Join your family on Fitly</h1>
      <p className="lead">These profiles will be added to this phone. Check-ins and rewards start fresh here.</p>
      <ul className="join-list">
        {members.map((m) => (
          <li key={m.id}>
            <Avatar member={m} year={year} size={44} />
            <span>
              <b>{m.name}</b>
              <small>
                {RELATIONS[m.relation]} · {year - m.birthYear} yrs
              </small>
            </span>
            {have.has(m.id) && <small className="muted">Already here</small>}
          </li>
        ))}
      </ul>
      {added === null ? (
        <button
          className="btn btn-lg"
          onClick={() => {
            const res = mergeMembers(getFamily(), members);
            updateFamily(() => res.state);
            setAdded(res.added);
            history.replaceState(null, "", "/join");
            if (res.added) fx({ kind: "confetti" });
          }}
        >
          Add to this phone
        </button>
      ) : (
        <>
          <p className="notice">{added ? `${added} profile${added === 1 ? "" : "s"} added.` : "Everyone is already on this phone."}</p>
          <Link href="/today" className="btn btn-lg">
            Open today&apos;s checklist
          </Link>
        </>
      )}
    </div>
  );
}
