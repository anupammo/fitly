"use client";
// Family list, profile wizard and each member's health report (scope, targets, plan, milestones, weight).
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  analyze, blankMember, encodeMembers, parseFamily, currentWeight, levelFor, localIso, MAX_MEMBERS, memberStats, memberXp, milestones, RELATIONS, scoreLabel,
  type Member, type Relation,
} from "@/lib/family";
import { fx, getFamily, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";
import { useSync } from "@/lib/sync";
import { GoogleButton } from "./AccountApp";
import Avatar from "./Avatar";
import { ProgressRing } from "./Rings";
import MemberForm from "./MemberForm";

const QUICK: Relation[] = ["self", "spouse", "mother", "father", "son", "daughter", "grandmother", "grandfather"];

export default function FamilyApp() {
  const hydrated = useHydrated();
  const s = useFamily();
  const params = useSearchParams();
  const router = useRouter();
  const today = useMemo(() => (hydrated ? localIso() : "2000-01-01"), [hydrated]);
  const year = Number(today.slice(0, 4));

  if (!hydrated) return <div className="skeleton" aria-busy="true" />;

  const go = (q: string) => router.push(q ? `/family?${q}` : "/family", { scroll: true });
  const editId = params.get("edit");
  const viewId = params.get("m");
  const isNew = params.get("new") === "1";

  if (isNew || editId) {
    const existing = editId ? s.members.find((m) => m.id === editId) : undefined;
    if (editId && !existing) return <Missing />;
    const rel = (params.get("rel") as Relation) || (s.members.some((m) => m.relation === "self") ? "spouse" : "self");
    const initial = existing ?? blankMember(rel in RELATIONS ? rel : "other", today, s.members.length % 8);
    if (!existing && s.members.length >= MAX_MEMBERS) return <p className="notice">A family can have up to {MAX_MEMBERS} profiles.</p>;
    return (
      <MemberForm
        key={initial.id}
        initial={initial}
        year={year}
        isNew={!existing}
        onCancel={() => router.back()}
        onSave={(m) => {
          updateFamily((st) => ({
            ...st,
            members: existing ? st.members.map((x) => (x.id === m.id ? m : x)) : [...st.members, m],
            activeId: existing ? st.activeId : st.activeId ?? m.id,
          }));
          if (!existing) {
            fx({ kind: "confetti" });
            fx({ kind: "toast", text: `${m.name} joined the family. Their plan is ready.` });
          }
          go(`m=${m.id}`);
        }}
      />
    );
  }

  if (viewId) {
    const m = s.members.find((x) => x.id === viewId);
    return m ? <Report m={m} today={today} year={year} onEdit={() => go(`edit=${m.id}`)} onDeleted={() => go("")} /> : <Missing />;
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="eyebrow">Family health</p>
          <h1>Your family</h1>
          <p className="lead">Every member gets a health scope, a daily plan and their own milestones.</p>
        </div>
        <Icon3D name="family" size={72} />
      </header>

      {s.members.length > 0 && (
        <div className="member-grid">
          {s.members.map((m) => {
            const a = analyze(s, m, today);
            const tone = scoreLabel(a.score).tone;
            const st = memberStats(s, m, today);
            const lvl = levelFor(memberXp(s, m, today));
            return (
              <Link key={m.id} href={`/family?m=${m.id}`} className="member-card">
                <Avatar member={m} year={year} size={56} />
                <div className="member-card-text">
                  <b>{m.name}</b>
                  <span>
                    {RELATIONS[m.relation]} · {year - m.birthYear} yrs
                  </span>
                  <span className="mini-stats">
                    <span>
                      <Icon3D name="star" size={16} /> Lv {lvl.level}
                    </span>
                    <span>
                      <Icon3D name="flame" size={16} /> {st.streak}
                    </span>
                  </span>
                </div>
                <ProgressRing value={a.score / 100} size={58} stroke={6} color={`var(--${tone})`}>
                  <b>{a.score}</b>
                </ProgressRing>
              </Link>
            );
          })}
        </div>
      )}

      {s.members.length < MAX_MEMBERS && (
        <section className="add-panel">
          <h2>{s.members.length ? "Add a family member" : "Start with yourself"}</h2>
          <div className="chips">
            {QUICK.filter((r) => r !== "self" || !s.members.some((m) => m.relation === "self")).map((r) => (
              <Link key={r} href={`/family?new=1&rel=${r}`} className="chip-link">
                + {RELATIONS[r]}
              </Link>
            ))}
            <Link href="/family?new=1&rel=other" className="chip-link">
              + Someone else
            </Link>
          </div>
        </section>
      )}
      <CloudCard count={s.members.length} />
      {s.members.length > 0 && <MovePanel />}
    </div>
  );
}

function Missing() {
  return (
    <div className="notice">
      This profile is not on this phone. <Link href="/family">Back to your family</Link>
    </div>
  );
}

function Report({ m, today, year, onEdit, onDeleted }: { m: Member; today: string; year: number; onEdit: () => void; onDeleted: () => void }) {
  const s = useFamily();
  const a = analyze(s, m, today);
  const label = scoreLabel(a.score);
  const ms = milestones(s, m, today);
  const st = memberStats(s, m, today);
  const xp = memberXp(s, m, today);
  const lvl = levelFor(xp);
  const weights = s.weights[m.id] ?? [];
  const [kg, setKg] = useState("");
  const t = a.targets;

  const logWeight = () => {
    const n = Number(kg);
    if (!Number.isFinite(n) || n < 3 || n > 300) return;
    updateFamily((st2) => {
      const list = (st2.weights[m.id] ?? []).filter((w) => w.date !== today);
      return { ...st2, weights: { ...st2.weights, [m.id]: [...list, { date: today, kg: Math.round(n * 10) / 10 }].sort((x, y) => x.date.localeCompare(y.date)) } };
    });
    setKg("");
    fx({ kind: "toast", text: "Weight saved. See how your milestones moved." });
  };

  return (
    <div className="report">
      <Link href="/family" className="back-link">
        ‹ Family
      </Link>
      <header className="report-head">
        <Avatar member={m} year={year} size={84} />
        <div>
          <h1>{m.name}</h1>
          <p className="muted">
            {RELATIONS[m.relation]} · {t.age} yrs · {m.heightCm} cm · {currentWeight(s, m)} kg
          </p>
          <p className="mini-stats">
            <span>
              <Icon3D name="star" size={18} /> Level {lvl.level} {lvl.title}
            </span>
            <span>
              <Icon3D name="flame" size={18} /> {st.streak}-day streak
            </span>
          </p>
        </div>
        <button className="btn ghost small-btn" onClick={onEdit}>
          Edit
        </button>
      </header>

      <section className={`scope-card tone-${label.tone}`}>
        <ProgressRing value={a.score / 100} size={120} stroke={11} color={`var(--${label.tone})`}>
          <b className="scope-num">{a.score}</b>
          <small>of 100</small>
        </ProgressRing>
        <div className="scope-text">
          <p className="eyebrow">Health scope</p>
          <h2>{label.label}</h2>
          <ul className="parts">
            {a.parts.map((p) => (
              <li key={p.key}>
                <span>{p.label}</span>
                <div className="bar">
                  <div style={{ width: `${(p.score / p.max) * 100}%` }} className={p.score / p.max < 0.5 ? "low" : p.score / p.max < 0.75 ? "mid" : undefined} />
                </div>
                <small>{p.note}</small>
              </li>
            ))}
          </ul>
          <p className="muted small">The score updates as {m.name} ticks off daily tasks.</p>
        </div>
      </section>
      {a.notes.map((n) => (
        <p key={n} className="notice">
          {n}
        </p>
      ))}

      <section className="section-tight">
        <h2>Daily targets</h2>
        <div className="target-grid">
          {t.calories && <Target icon="flame" value={`${t.calories.toLocaleString("en-IN")}`} unit="kcal" label="Calories" />}
          {t.proteinG && <Target icon="bowl" value={`${t.proteinG}`} unit="g" label="Protein" />}
          <Target icon="water" value={`${t.water}`} unit="glasses" label="Water" />
          {t.steps ? <Target icon="steps" value={t.steps.toLocaleString("en-IN")} unit="steps" label="Walking" /> : <Target icon="play" value="60" unit="min" label="Active play" />}
          <Target icon="moon" value={`${t.sleep[0]}–${t.sleep[1]}`} unit="hours" label="Sleep" />
          {t.healthyRange && (
            <Target icon="scale" value={`${Math.round(t.healthyRange[0])}–${Math.round(t.healthyRange[1])}`} unit="kg" label="Healthy weight" />
          )}
        </div>
      </section>

      {a.focus.length > 0 && (
        <section className="section-tight">
          <h2>Improvement plan</h2>
          {a.focus.map((f) => (
            <PlanCard key={f.key} f={f} />
          ))}
        </section>
      )}
      {a.care.length > 0 && (
        <section className="section-tight">
          <h2>Care plan</h2>
          {a.care.map((f) => (
            <PlanCard key={f.key} f={f} />
          ))}
          <p className="muted small">General guidance only. Follow your doctor&apos;s advice for medicines and tests.</p>
        </section>
      )}

      <section className="section-tight">
        <h2>Milestones</h2>
        <ol className="ladder">
          {ms.map((x) => (
            <li key={x.id} className={x.done ? "is-done" : undefined}>
              <Icon3D name={x.icon} size={40} muted={!x.done} />
              <div>
                <b>{x.title}</b>
                <span>{x.detail}</span>
                {!x.done && (
                  <div className="bar">
                    <div style={{ width: `${x.progress * 100}%` }} />
                  </div>
                )}
              </div>
              <span className={`reward${x.done ? " got" : ""}`}>{x.done ? "✓" : `+${x.xp}`}</span>
            </li>
          ))}
        </ol>
      </section>

      {t.healthyRange && (
        <section className="section-tight">
          <h2>Weight log</h2>
          <WeightChart start={{ date: m.createdAt, kg: m.weightKg }} entries={weights} range={t.healthyRange} />
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              logWeight();
            }}
          >
            <input inputMode="decimal" placeholder="Today's weight (kg)" value={kg} onChange={(e) => setKg(e.target.value)} aria-label="Today's weight in kg" />
            <button className="btn" type="submit">
              Save
            </button>
          </form>
          <p className="muted small">Weigh once a week, same day and time, before breakfast.</p>
        </section>
      )}

      <section className="section-tight danger-zone">
        <button
          className="link-button danger"
          onClick={() => {
            if (!window.confirm(`Delete ${m.name}'s profile and all their check-ins from this phone?`)) return;
            updateFamily((st2) => {
              const logs = Object.fromEntries(
                Object.entries(st2.logs).map(([d, log]) => {
                  const rest = { ...log };
                  delete rest[m.id];
                  return [d, rest];
                }),
              );
              const weights2 = { ...st2.weights };
              delete weights2[m.id];
              const members = st2.members.filter((x) => x.id !== m.id);
              return { ...st2, members, logs, weights: weights2, removed: [...(st2.removed ?? []), m.id], activeId: st2.activeId === m.id ? members[0]?.id ?? null : st2.activeId, reminders: st2.reminders.map((r) => (r.memberId === m.id ? { ...r, memberId: null } : r)) };
            });
            onDeleted();
          }}
        >
          Delete this profile
        </button>
      </section>
    </div>
  );
}

function Target({ icon, value, unit, label }: { icon: Parameters<typeof Icon3D>[0]["name"]; value: string; unit: string; label: string }) {
  return (
    <div className="target">
      <Icon3D name={icon} size={36} />
      <b>{value}</b>
      <small>
        {unit} · {label}
      </small>
    </div>
  );
}

function PlanCard({ f }: { f: { title: string; why: string; steps: string[]; icon: Parameters<typeof Icon3D>[0]["name"] } }) {
  return (
    <details className="plan-card" open>
      <summary>
        <Icon3D name={f.icon} size={40} />
        <span>
          <b>{f.title}</b>
          <small>{f.why}</small>
        </span>
      </summary>
      <ol className="plan-steps">
        {f.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </details>
  );
}

function WeightChart({ start, entries, range }: { start: { date: string; kg: number }; entries: { date: string; kg: number }[]; range: [number, number] }) {
  const pts = [start, ...entries.filter((e) => e.date > start.date)];
  if (pts.length < 2)
    return <p className="muted small">Log your weight to see your progress line. Start: {start.kg} kg. Healthy range: {range[0]} to {range[1]} kg.</p>;
  const W = 320;
  const H = 120;
  const kgs = pts.map((p) => p.kg).concat(range);
  const lo = Math.min(...kgs) - 1;
  const hi = Math.max(...kgs) + 1;
  const t0 = Date.parse(pts[0].date);
  const t1 = Date.parse(pts[pts.length - 1].date);
  const x = (d: string) => 12 + ((Date.parse(d) - t0) / Math.max(1, t1 - t0)) * (W - 24);
  const y = (k: number) => 8 + ((hi - k) / (hi - lo)) * (H - 24);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)} ${y(p.kg).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="weight-chart" role="img" aria-label={`Weight from ${start.kg} kg to ${last.kg} kg`}>
      <rect x="0" y={y(range[1])} width={W} height={Math.max(0, y(range[0]) - y(range[1]))} fill="var(--good)" opacity="0.12" />
      <text x={W - 6} y={y(range[1]) + 12} textAnchor="end" fontSize="10" fill="var(--muted)">
        healthy range
      </text>
      <path d={path} fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p) => (
        <circle key={p.date} cx={x(p.date)} cy={y(p.kg)} r="3.5" fill="var(--surface)" stroke="var(--brand)" strokeWidth="2" />
      ))}
      <text x={x(last.date)} y={y(last.kg) - 8} textAnchor="end" fontSize="11" fontWeight="700" fill="var(--text)">
        {last.kg} kg
      </text>
      <text x="12" y={H - 2} fontSize="10" fill="var(--muted)">
        {pts[0].date}
      </text>
      <text x={W - 12} y={H - 2} textAnchor="end" fontSize="10" fill="var(--muted)">
        {last.date}
      </text>
    </svg>
  );
}

function MovePanel() {
  const [msg, setMsg] = useState<string | null>(null);
  const sendLink = async () => {
    const url = `${window.location.origin}/join#f=${encodeMembers(getFamily().members)}`;
    const text = `Join our family on Fitly. Open this link on your phone to add our profiles:\n${url}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Join our family on Fitly", text });
        return;
      }
    } catch {
      return;
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };
  const download = () => {
    const blob = new Blob([JSON.stringify(getFamily(), null, 1)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fitly-family-backup-${localIso()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setMsg("Backup saved to your downloads.");
  };
  const restore = async (file: File) => {
    const next = parseFamily(await file.text());
    if (!next.members.length) {
      setMsg("That file is not a Fitly backup.");
      return;
    }
    if (!window.confirm(`Replace everything on this phone with the backup (${next.members.length} profiles)?`)) return;
    updateFamily(() => next);
    setMsg(`Restored ${next.members.length} profiles with all check-ins and rewards.`);
  };
  return (
    <section className="move-panel">
      <h2>Share and back up</h2>
      <div className="quick-grid">
        <button className="quick" onClick={sendLink}>
          <Icon3D name="family" size={36} />
          <span>
            <b>Send to another phone</b>
            <small>Spouse or parents get the same profiles</small>
          </span>
        </button>
        <button className="quick" onClick={download}>
          <Icon3D name="shield" size={36} />
          <span>
            <b>Download backup</b>
            <small>Everything, including rewards</small>
          </span>
        </button>
        <label className="quick">
          <Icon3D name="calendar" size={36} />
          <span>
            <b>Restore a backup</b>
            <small>When you change phones</small>
          </span>
          <input type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
        </label>
      </div>
      {msg && <p className="notice">{msg}</p>}
      <p className="muted small">The family link carries profiles only (names, ages, height, weight, goals, conditions), not check-ins. Send it only to family.</p>
    </section>
  );
}

function CloudCard({ count }: { count: number }) {
  const sync = useSync();
  if (sync.phase === "loading") return null;
  if (sync.phase === "unavailable")
    return (
      <p className="muted small privacy-note">
        <Icon3D name="shield" size={18} /> Profiles are stored only on this phone. Clearing browser data or uninstalling deletes them.
      </p>
    );
  if (sync.user)
    return (
      <Link href="/account" className="card cloud-card on">
        <Icon3D name="shield" size={34} />
        <span>
          <b>{sync.phase === "error" ? "Not synced yet" : "Backed up to your Google account"}</b>
          <span className="muted small">{sync.user.email}. Sign in on any phone to see the same family.</span>
        </span>
      </Link>
    );
  return (
    <div className="card cloud-card">
      <Icon3D name="shield" size={34} />
      <span>
        <b>{count ? "Back up your family" : "Already use Fitly on another phone?"}</b>
        <span className="muted small">
          {count ? "Right now profiles live only on this phone. Sign in to keep them safe and use them on every phone." : "Sign in with the same Google account to bring your family here."}
        </span>
        <GoogleButton next="/account?signedin=1" label="Sign in with Google" />
      </span>
    </div>
  );
}
