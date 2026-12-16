"use client";
// The owner's announcement and maintenance notice (set in /admin), above every page.
import Link from "next/link";
import { useEffect, useState } from "react";
import { liveAnnouncement } from "@/lib/appConfig";
import { startConfig, useAppConfig } from "@/lib/appConfigClient";
import { localIso } from "@/lib/family";

const HIDE = "fitly:notice-hidden";

export default function AppNotice() {
  const c = useAppConfig();
  const [hidden, setHidden] = useState<string | null>(null);
  useEffect(() => {
    void startConfig();
    try {
      setHidden(sessionStorage.getItem(HIDE));
    } catch {}
  }, []);
  const a = liveAnnouncement({ ...c, minGroup: 10 }, localIso());
  return (
    <>
      {c.maintenance && (
        <p className="app-notice is-warn" role="status">
          <span aria-hidden>🛠️</span> {c.maintenance}
        </p>
      )}
      {a && hidden !== a.text && (
        <p className={`app-notice ${a.tone === "warn" ? "is-warn" : ""}`} role="status">
          <span aria-hidden>{a.tone === "warn" ? "⚠️" : "📣"}</span>
          <span className="app-notice-text">
            {a.text}
            {a.link && (
              <>
                {" "}
                <Link href={a.link}>Open</Link>
              </>
            )}
          </span>
          <button
            type="button"
            className="app-notice-x"
            aria-label="Hide this message"
            onClick={() => {
              setHidden(a.text);
              try {
                sessionStorage.setItem(HIDE, a.text);
              } catch {}
            }}
          >
            ×
          </button>
        </p>
      )}
    </>
  );
}

/** Wraps a feature's page: when the owner switches it off, a short note shows instead. */
export function FeatureGate({ feature, children }: { feature: import("@/lib/appConfig").Feature; children: React.ReactNode }) {
  const c = useAppConfig();
  useEffect(() => {
    void startConfig();
  }, []);
  if (c.off.includes(feature))
    return (
      <div className="notice feature-off">
        <p>
          <b>This feature is turned off for now.</b> Anything you saved is kept and comes back when it returns.
        </p>
        <Link href="/today" className="btn">
          Back to Today
        </Link>
      </div>
    );
  return <>{children}</>;
}
