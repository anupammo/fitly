"use client";
// Global layer for confetti, +XP chips, toasts and the level-up card. Triggered with fx() from anywhere.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { FxEvent } from "@/lib/useFamily";
import { haptic } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";
import { BRAND } from "@/lib/brand";
import { t as tr, useLang } from "@/lib/i18n";

type Chip = { id: number; amount: number; label: string };
type Piece = { id: number; x: number; dx: number; rot: number; delay: number; color: string; shape: number };

const COLORS = ["#0f9d6b", "#34c38f", "#ffb300", "#ff5a1f", "#2563eb", "#e11d5a", "#7c3aed", "#06b6d4"];

export default function Celebrations() {
  useLang();
  const [chips, setChips] = useState<Chip[]>([]);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [toast, setToast] = useState<{ text: string; href?: string } | null>(null);
  const [level, setLevel] = useState<{ level: number; title: string } | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const on = (ev: Event) => {
      const e = (ev as CustomEvent<FxEvent>).detail;
      if (e.kind === "xp") {
        const id = ++seq.current;
        setChips((c) => [...c.slice(-3), { id, amount: e.amount, label: e.label }]);
        later(() => setChips((c) => c.filter((x) => x.id !== id)), 1600);
      } else if (e.kind === "confetti") {
        haptic([20, 40, 20]);
        if (reduced) return;
        const batch = Array.from({ length: 70 }, () => ({
          id: ++seq.current,
          x: 50 + (Math.random() - 0.5) * 30,
          dx: (Math.random() - 0.5) * 120,
          rot: Math.random() * 720 - 360,
          delay: Math.random() * 0.25,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          shape: Math.floor(Math.random() * 3),
        }));
        setPieces(batch);
        later(() => setPieces([]), 2600);
      } else if (e.kind === "toast") {
        setToast({ text: e.text, href: e.href });
        later(() => setToast(null), 5000);
      } else if (e.kind === "levelup") {
        haptic([30, 60, 30, 60, 60]);
        setLevel({ level: e.level, title: e.title });
      }
    };
    window.addEventListener("fitly:fx", on);
    return () => {
      window.removeEventListener("fitly:fx", on);
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <>
      <div className="fx-chips" aria-live="polite">
        {chips.map((c) => (
          <div key={c.id} className="fx-chip">
            <Icon3D name="coin" size={22} /> +{c.amount} XP <span>{c.label}</span>
          </div>
        ))}
      </div>
      {pieces.length > 0 && (
        <div className="confetti" aria-hidden>
          {pieces.map((p) => (
            <i
              key={p.id}
              className={`shape-${p.shape}`}
              style={{ left: `${p.x}%`, background: p.color, animationDelay: `${p.delay}s`, ["--dx" as string]: `${p.dx}vw`, ["--rot" as string]: `${p.rot}deg` }}
            />
          ))}
        </div>
      )}
      {toast && (
        <div className="fx-toast" role="status">
          {/* In-app reminders and messages carry the logo, like a system notification. */}
          <img src="/icons/icon.svg" alt={BRAND.name} width={30} height={30} className="fx-toast-logo" />
          <span>{tr(toast.text)}</span>
          {toast.href && (
            <Link href={toast.href} onClick={() => setToast(null)}>
              Open
            </Link>
          )}
          <button className="pwa-close" aria-label={tr("Close")} onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}
      {level && (
        <div className="levelup-backdrop" role="dialog" aria-modal="true" aria-labelledby="levelup-title" onClick={() => setLevel(null)}>
          <div className="levelup-card" onClick={(e) => e.stopPropagation()}>
            <div className="levelup-medal">
              <Icon3D name="medalplain" size={96} />
              <b>{level.level}</b>
            </div>
            <h2 id="levelup-title">{tr("Level {n} unlocked!", { n: level.level })}</h2>
            <p>
              {tr("You are now a {title}. Keep the streak going tomorrow.", { title: level.title })}
            </p>
            <button className="btn" onClick={() => setLevel(null)} autoFocus>
              {tr("Awesome")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
