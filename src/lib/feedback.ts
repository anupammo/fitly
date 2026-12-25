"use client";
// Help and feedback from the app, and crash reports from error screens (message only, no health data).
export type FeedbackKind = "idea" | "problem" | "praise" | "crash";

export async function sendFeedback(kind: FeedbackKind, message: string): Promise<boolean> {
  try {
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, message: message.slice(0, 2000), page: location.pathname, lang: document.documentElement.lang }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const sent = new Set<string>();
export function reportCrash(error: unknown) {
  const e = error as { message?: string; digest?: string; stack?: string } | null;
  const text = [e?.message ?? String(error), e?.digest && `digest ${e.digest}`, e?.stack?.split("\n").slice(0, 4).join(" | ")].filter(Boolean).join(" · ");
  if (sent.has(text)) return;
  sent.add(text);
  void sendFeedback("crash", text);
}
