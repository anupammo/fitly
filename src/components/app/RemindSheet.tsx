"use client";
// Send a family member a reminder about what they still have left today: water, meals,
// medicines, sleep or the rest of their list. Goes to their phone as a notification when
// their profile is linked to their Google account; WhatsApp works for everyone else.
import { useEffect, useMemo, useState } from "react";
import type { FamilyState, Member } from "@/lib/family";
import { remindOptions, MAX_REMIND, type RemindOption } from "@/lib/remind";
import { useSync } from "@/lib/sync";
import { haptic } from "@/lib/useFamily";
import { t as tr } from "@/lib/i18n";
import Avatar from "./Avatar";

type Status = { tone: "ok" | "warn"; text: string } | null;

const message = (o: RemindOption) =>
  tr(o.text, o.kind === "tasks" && o.titles ? { ...o.vars, list: o.titles.map((x) => tr(x)).join(", ") + (Number(o.vars.n) > o.titles.length ? "…" : "") } : o.vars);

export default function RemindSheet({ s, member, me, today, year, onClose }: { s: FamilyState; member: Member; me?: Member; today: string; year: number; onClose: () => void }) {
  const sync = useSync();
  const options = useMemo(() => remindOptions(s, member, today, new Date().getHours()), [s, member, today]);
  const [pick, setPick] = useState<RemindOption | null>(options[0] ?? null);
  const [text, setText] = useState(options[0] ? message(options[0]) : "");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const first = member.name.split(" ")[0];
  const canPush = Boolean(sync.user && member.account && member.account !== sync.user.id);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);

  const choose = (o: RemindOption) => {
    haptic(6);
    setPick(o);
    setText(message(o));
    setStatus(null);
  };

  const send = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/push/nudge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: member.id, text, kind: pick?.kind ?? "", url: pick?.url ?? "/today", from: me?.name }),
      });
      const data = (await res.json().catch(() => ({}))) as { sent?: number; reason?: string };
      if (res.status === 429) setStatus({ tone: "warn", text: tr("That's a lot of reminders. Try again in a little while.") });
      else if (data.sent) {
        haptic([10, 40, 10]);
        setStatus({ tone: "ok", text: tr("Sent to {name}'s phone 🔔", { name: first }) });
      } else
        setStatus({
          tone: "warn",
          text:
            data.reason === "no-phone"
              ? tr("{name} hasn't turned on Fitly reminders on their phone yet. Send it on WhatsApp instead.", { name: first })
              : data.reason === "push-off"
                ? tr("Phone reminders aren't available right now. Send it on WhatsApp instead.")
                : tr("Couldn't reach {name}'s phone. Send it on WhatsApp instead.", { name: first }),
        });
    } catch {
      setStatus({ tone: "warn", text: tr("You're offline. Send it on WhatsApp instead.") });
    }
    setBusy(false);
  };

  const whatsapp = () => {
    haptic(6);
    const link = `${location.origin}${pick?.url ?? "/today"}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n\n${link}`)}`, "_blank", "noopener");
  };

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="sheet remind-sheet" role="dialog" aria-modal="true" aria-labelledby="remind-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" aria-hidden />
        <div className="remind-head">
          <Avatar member={member} year={year} size={44} />
          <div>
            <h2 id="remind-title">{tr("Remind {name}", { name: first })}</h2>
            <p className="muted small">{options.length ? tr("Pick what to remind them about, or write your own.") : tr("{name} has finished everything today 🎉 Send a kind word?", { name: first })}</p>
          </div>
        </div>

        {options.length > 0 && (
          <div className="remind-options" role="radiogroup" aria-label={tr("Reminder")}>
            {options.map((o) => (
              <button key={o.kind} type="button" role="radio" aria-checked={pick?.kind === o.kind} className="remind-opt" onClick={() => choose(o)}>
                <span className="remind-emoji" aria-hidden>
                  {o.emoji}
                </span>
                <span>{tr(o.label)}</span>
                {o.kind === "water" && <small className="muted">{tr("{n} left", { n: o.vars.n })}</small>}
                {o.kind === "tasks" && <small className="muted">{tr("{n} left", { n: o.vars.n })}</small>}
              </button>
            ))}
          </div>
        )}

        <label className="remind-text">
          <span className="small muted">{tr("Message")}</span>
          <textarea
            rows={3}
            maxLength={MAX_REMIND}
            value={text}
            placeholder={tr("Write a short reminder…")}
            onChange={(e) => {
              setText(e.target.value);
              setStatus(null);
            }}
          />
          <small className="muted remind-count">{text.length}/{MAX_REMIND}</small>
        </label>

        {status && (
          <p className={`remind-status ${status.tone}`} role="status">
            {status.text}
          </p>
        )}

        <div className="remind-actions">
          {canPush && (
            <button type="button" className="btn" disabled={busy || !text.trim()} onClick={send}>
              {busy ? tr("Sending…") : `🔔 ${tr("Send to {name}'s phone", { name: first })}`}
            </button>
          )}
          <button type="button" className={canPush ? "btn btn-ghost" : "btn"} disabled={!text.trim()} onClick={whatsapp}>
            💬 {tr("Send on WhatsApp")}
          </button>
        </div>
        {!canPush && (
          <p className="muted small">
            {sync.user
              ? tr("To send straight to {name}'s phone, link their profile to their Google account in Family.", { name: first })
              : tr("Sign in, and link {name}'s profile to their Google account, to send reminders straight to their phone.", { name: first })}
          </p>
        )}
      </div>
    </div>
  );
}
