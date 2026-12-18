"use client";
// Last-resort screen when even the main layout fails. Plain HTML, no app styles.
import { useEffect } from "react";
import { reportCrash } from "@/lib/feedback";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => reportCrash(error), [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24, maxWidth: 520, margin: "0 auto", color: "#102a20", background: "#f6faf8" }}>
        <h1 style={{ fontSize: 22 }}>Something went wrong</h1>
        <p>Your family&apos;s data on this phone is safe. Please try again.</p>
        <button type="button" onClick={() => retry()} style={{ padding: "10px 18px", borderRadius: 999, border: 0, background: "#0f9d6b", color: "#fff", fontWeight: 700 }}>
          Try again
        </button>{" "}
        <a href="/today">Go to Today</a>
      </body>
    </html>
  );
}
