"use client";
// Receives step totals from the Fitly Android app (Health Connect) and writes them into the
// diary for this phone's own person. Renders nothing. See lib/phoneSteps.ts for the format.
import { useEffect, useRef, useState } from "react";
import { setPhoneSteps } from "@/lib/daylog";
import { parseHealthHash, savePhoneSteps, stripHealthHash, type PhoneSteps } from "@/lib/phoneSteps";
import { fx, updateFamily, useFamily } from "@/lib/useFamily";
import { localIso } from "@/lib/family";
import { t as tr } from "@/lib/i18n";
import { useMe } from "./ProfileBar";
import { tickSteps } from "./StepsCard";

export default function HealthBridge() {
  const s = useFamily();
  const me = useMe(s);
  const [got, setGot] = useState<PhoneSteps | null>(null);

  useEffect(() => {
    const read = () => {
      const p = parseHealthHash(location.hash, localIso());
      if (!p) return;
      savePhoneSteps(p);
      history.replaceState(history.state, "", location.pathname + location.search + stripHealthHash(location.hash));
      setGot(p);
      window.dispatchEvent(new Event("fitly:phone-steps"));
      if (p.status === "ok" && Object.keys(p.days).length) fx({ kind: "toast", text: tr("Steps updated from Health Connect") });
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  // Write a fresh hand-off once, when this phone's person is known. A stored older reading is never
  // written again: with change stamps it would count as the newest and replace a newer one synced
  // from another phone.
  const applied = useRef<PhoneSteps | null>(null);
  useEffect(() => {
    if (!got || got.status !== "ok" || !me || applied.current === got) return;
    applied.current = got;
    const id = me.id;
    updateFamily((st) => {
      let diary = st.diary;
      for (const [date, n] of Object.entries(got.days)) diary = setPhoneSteps(diary, date, id, n);
      return diary === st.diary ? st : { ...st, diary };
    });
    tickSteps(me, localIso());
    // Only when the hand-off or the person changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [got, me?.id]);

  return null;
}
