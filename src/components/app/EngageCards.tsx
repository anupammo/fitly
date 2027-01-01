"use client";
// Prompts on Today that make the daily loop work: turn on reminders, tell us where you live.
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon3D from "@/components/Icon3D";
import { t as tr, useLang } from "@/lib/i18n";
import { enablePush, pushSupported, pushWanted } from "@/lib/pushClient";
import { getFamily, useFamily, fx } from "@/lib/useFamily";
import { notify } from "./ReminderAgent";
import RegionCard from "./RegionCard";

export default function EngageCards() {
  useLang();
  const s = useFamily();
  const [pushOff, setPushOff] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // Keep the location card up for a moment after saving, so its "switch language" offer can be seen.
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    const blocked = typeof Notification !== "undefined" && Notification.permission === "denied";
    setPushOff(pushSupported() && !blocked && !(pushWanted() && Notification.permission === "granted"));
  }, []);

  const turnOn = async () => {
    setBusy(true);
    const r = await enablePush(getFamily());
    setBusy(false);
    if (r === "on") {
      setPushOff(false);
      fx({ kind: "xp", amount: 10, label: tr("Reminders on") });
      notify(tr("Fitly reminders are on"), tr("We'll nudge you for water, meals, workouts and your streak."), "/today", "fitly-welcome");
    } else setFailed(true);
  };

  return (
    <>
      {pushOff && (
        <section className="engage-card">
          <Icon3D name="bell" size={40} />
          <div>
            <h3>{tr("Let Fitly remind you through the day")}</h3>
            <p>{failed ? tr("Notifications were not allowed. You can allow them in your browser's site settings.") : tr("Water, meals, workouts and a streak guard at night. About 8 short nudges a day; change it any time.")}</p>
            <div className="row">
              <button type="button" className="btn btn-sm" disabled={busy} onClick={turnOn}>
                {busy ? "…" : tr("Turn on reminders")}
              </button>
              <Link href="/reminders" className="btn btn-ghost btn-sm">
                {tr("Choose how often")}
              </Link>
            </div>
          </div>
        </section>
      )}
      {(!s.region || placed) && <RegionCard compact onDone={() => setPlaced(true)} />}
    </>
  );
}
