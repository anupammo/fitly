"use client";
// Opens a family link from another phone: previews the profiles in it and adds them here.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { decodeMembers, localIso, mergeMembers, RELATIONS, type Member } from "@/lib/family";
import { fx, getFamily, updateFamily, useHydrated } from "@/lib/useFamily";
import Avatar from "./Avatar";
import Mascot from "./Mascot";
import { t as tr, useLang } from "@/lib/i18n";

export default function JoinApp() {
  useLang();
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
        {tr("This family link is incomplete or damaged. Ask for a new one from Family › Send to another phone.")}{" "}
        <Link href="/family">{tr("Open your family")}</Link>
      </div>
    );

  const have = new Set(getFamily().members.map((m) => m.id));
  return (
    <div className="join">
      <Mascot mood="cheer" size={110} />
      <h1>{tr("Join your family on Fitly")}</h1>
      <p className="lead">{tr("These profiles will be added to this phone. Check-ins and rewards start fresh here.")}</p>
      <ul className="join-list">
        {members.map((m) => (
          <li key={m.id}>
            <Avatar member={m} year={year} size={44} />
            <span>
              <b>{m.name}</b>
              <small>
                {tr(RELATIONS[m.relation])} · {tr("{n} yrs", { n: year - m.birthYear })}
              </small>
            </span>
            {have.has(m.id) && <small className="muted">{tr("Already here")}</small>}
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
          {tr("Add to this phone")}
        </button>
      ) : (
        <>
          <p className="notice">{added ? tr(added === 1 ? "1 profile added." : "{n} profiles added.", { n: added }) : tr("Everyone is already on this phone.")}</p>
          <Link href="/today" className="btn btn-lg">
            {tr("Open today's checklist")}
          </Link>
        </>
      )}
    </div>
  );
}
