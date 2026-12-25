"use client";
// Write to the Fitly team from inside the app. Stored with the page and language, never health data.
import { useState } from "react";
import { sendFeedback, type FeedbackKind } from "@/lib/feedback";
import { t as tr, useLang } from "@/lib/i18n";

const KINDS: [FeedbackKind, string, string][] = [
  ["problem", "Something is wrong", "🐞"],
  ["idea", "An idea", "💡"],
  ["praise", "Something I like", "💚"],
];

export default function FeedbackForm() {
  useLang();
  const [kind, setKind] = useState<FeedbackKind>("problem");
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "failed">("idle");
  if (state === "sent")
    return (
      <p className="backup-msg" role="status">
        {tr("Thank you! We read every message.")}
      </p>
    );
  return (
    <form
      className="feedback-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (text.trim().length < 3) return;
        setState("busy");
        setState((await sendFeedback(kind, text.trim())) ? "sent" : "failed");
      }}
    >
      <div className="chips" role="radiogroup" aria-label={tr("What is it about?")}>
        {KINDS.map(([k, label, emoji]) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>
            {emoji} {tr(label)}
          </button>
        ))}
      </div>
      <label className="field">
        <span className="label">{tr("Your message")}</span>
        <textarea rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder={tr("What happened, on which screen, and on which phone?")} />
        <small className="muted">{tr("Please don't include medical details. We reply in the app's language when you're signed in.")}</small>
      </label>
      <button type="submit" className="btn" disabled={state === "busy" || text.trim().length < 3}>
        {state === "busy" ? tr("Sending…") : tr("Send")}
      </button>
      {state === "failed" && (
        <p className="backup-msg is-bad" role="alert">
          {tr("Could not send. Check your internet and try again.")}
        </p>
      )}
    </form>
  );
}
