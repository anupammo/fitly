"use client";
// Shown when a screen crashes. Your data on this phone is safe; the error is reported (no health data).
import { useEffect } from "react";
import Link from "next/link";
import { t as tr, useLang } from "@/lib/i18n";
import { reportCrash } from "@/lib/feedback";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useLang();
  useEffect(() => reportCrash(error), [error]);
  return (
    <div className="prose error-page" role="alert">
      <p className="error-emoji" aria-hidden>
        🩹
      </p>
      <h1>{tr("Something went wrong on this screen")}</h1>
      <p>{tr("Your family's data on this phone is safe. Try again, or go back to Today.")}</p>
      <p className="error-actions">
        <button type="button" className="btn" onClick={() => retry()}>
          {tr("Try again")}
        </button>
        <Link href="/today" className="btn btn-ghost">
          {tr("Go to Today")}
        </Link>
      </p>
      <p className="muted small">
        {tr("Still stuck?")} <Link href="/help">{tr("Help and feedback")}</Link>
      </p>
    </div>
  );
}
