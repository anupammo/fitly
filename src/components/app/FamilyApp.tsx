"use client";
// Family list, profile wizard and each member's health report (scope, targets, plan, milestones, weight).
import { useMemo, useState } from "react";
import { waterVolume } from "@/lib/water";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  analyze, blankMember, encodeMembers, mainMember, retimeReminders, parseFamily, currentWeight, levelFor, localIso, MAX_MEMBERS, memberStats, memberXp, milestones, RELATIONS, scoreLabel,
  type Member, type Relation,
} from "@/lib/family";
import { fx, getFamily, updateFamily, useFamily, useHydrated } from "@/lib/useFamily";
import Icon3D from "@/components/Icon3D";
import { useSync } from "@/lib/sync";
import { locale, t as tr, useLang } from "@/lib/i18n";
import { formatHeight, useLengthUnit } from "@/lib/units";
import { GoogleButton } from "./AccountApp";
import AccountsCard from "./AccountsCard";
import Avatar from "./Avatar";
import { DayCard } from "./DayProfileSheet";
import AccountLink from "./AccountLink";
import { BmiShareButton } from "./LinkShare";
import { ProgressRing } from "./Rings";
import MemberForm from "./MemberForm";
import RegionCard from "./RegionCard";
import { emergencyGaps } from "@/lib/medical";

const QUICK: Relation[] = ["self", "spouse", "mother", "father", "son", "daughter", "grandmother", "grandfather"];

export default function FamilyApp() {
  useLang();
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
    if (!existing && s.members.length >= MAX_MEMBERS) return <p className="notice">{tr("A family can have up to {n} profiles.", { n: MAX_MEMBERS })}</p>;
    return (
      <MemberForm
        key={initial.id}
        initial={initial}
        year={year}
        isNew={!existing}
        onCancel={() => router.back()}
        onSave={(m) => {
          updateFamily((st) => {
            const members = existing ? st.members.map((x) => (x.id === m.id ? m : x)) : [...st.members, m];
            // The main user's routine sets the times of the check-in questions.
            const reminders = mainMember({ members })?.id === m.id ? retimeReminders(st.reminders, m) : st.reminders;
            return { ...st, members, reminders, activeId: existing ? st.activeId : st.activeId ?? m.id };
          });
          if (!existing) {
            fx({ kind: "confetti" });
            fx({ kind: "toast", text: tr("{name} joined the family. Their plan is ready.", { name: m.name }) });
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
          <p className="eyebrow">{tr("Family health")}</p>
          <h1>{tr("Your family")}</h1>
          <p className="lead">{tr("Every member gets a health scope, a daily plan and their own milestones.")}</p>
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
                    {tr(RELATIONS[m.relation])} · {tr("{n} yrs", { n: year - m.birthYear })}
                  </span>
                  <span className="mini-stats">
                    <span>
                      <Icon3D name="star" size={16} /> {tr("Lv {n}", { n: lvl.level })}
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
          <h2>{s.members.length ? tr("Add a family member") : tr("Start with yourself")}</h2>
          <div className="chips">
            {QUICK.filter((r) => r !== "self" || !s.members.some((m) => m.relation === "self")).map((r) => (
              <Link key={r} href={`/family?new=1&rel=${r}`} className="chip-link">
                + {tr(RELATIONS[r])}
              </Link>
            ))}
            <Link href="/family?new=1&rel=other" className="chip-link">
              + {tr("Someone else")}
            </Link>
          </div>
        </section>
      )}
      {s.members.length > 0 && (
        <section className="section-tight">
          <h2>{tr("Where you live")}</h2>
          <RegionCard />
        </section>
      )}
      <CloudCard count={s.members.length} />
      <AccountsCard />
      {s.members.length > 0 && <MovePanel />}
    </div>
  );
}

function Missing() {
  useLang();
  return (
    <div className="notice">
      {tr("This profile is not on this phone.")} <Link href="/family">{tr("Back to your family")}</Link>
    </div>
  );
}

function Report({ m, today, year, onEdit, onDeleted }: { m: Member; today: string; year: number; onEdit: () => void; onDeleted: () => void }) {
  useLang();
  const unit = useLengthUnit();
  const sync = useSync();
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
    fx({ kind: "toast", text: tr("Weight saved. See how your milestones moved.") });
  };

  return (
    <div className="report">
      <Link href="/family" className="back-link">
        ‹ {tr("Family")}
      </Link>
      <header className="report-head">
        <Avatar member={m} year={year} size={84} />
        <div>
          <h1>{m.name}</h1>
          <p className="muted">
            {tr(RELATIONS[m.relation])} · {tr("{n} yrs", { n: t.age })} · {formatHeight(m.heightCm, unit)} · {currentWeight(s, m)} kg
          </p>
          <p className="mini-stats">
            <span>
              <Icon3D name="star" size={18} /> {tr("Level {n}", { n: lvl.level })} {tr(lvl.title)}
            </span>
            <span>
              <Icon3D name="flame" size={18} /> {tr("{n}-day streak", { n: st.streak })}
            </span>
          </p>
          {t.age < 19 && (
            <Link href="/growth" className="btn btn-ghost btn-sm">
              <Icon3D name="ruler" size={18} /> {tr("Growth chart")}
            </Link>
          )}
        </div>
        <button className="btn ghost small-btn" onClick={onEdit}>
          {tr("Edit")}
        </button>
      </header>

      <AccountLink m={m} />
      <HealthLink m={m} />
      <DayCard m={m} />

      <section className={`scope-card tone-${label.tone}`}>
        <ProgressRing value={a.score / 100} size={120} stroke={11} color={`var(--${label.tone})`}>
          <b className="scope-num">{a.score}</b>
          <small>{tr("of 100")}</small>
        </ProgressRing>
        <div className="scope-text">
          <p className="eyebrow">{tr("Health scope")}</p>
          <h2>{tr(label.label)}</h2>
          <ul className="parts">
            {a.parts.map((p) => (
              <li key={p.key}>
                <span>{tr(p.label)}</span>
                <div className="bar">
                  <div style={{ width: `${(p.score / p.max) * 100}%` }} className={p.score / p.max < 0.5 ? "low" : p.score / p.max < 0.75 ? "mid" : undefined} />
                </div>
                <small>{tr(p.note)}</small>
              </li>
            ))}
          </ul>
          <p className="muted small">{tr("The score updates as {name} ticks off daily tasks.", { name: m.name })}</p>
        </div>
      </section>
      {a.notes.map((n) => (
        <p key={n} className="notice">
          {tr(n)}
        </p>
      ))}

      <section className="section-tight">
        <h2>{tr("Daily targets")}</h2>
        <div className="target-grid">
          {t.calories && <Target icon="flame" value={`${t.calories.toLocaleString(locale())}`} unit="kcal" label="Calories" />}
          {t.proteinG && <Target icon="bowl" value={`${t.proteinG}`} unit="g" label="Protein" />}
          <Target icon="water" value={`${t.water}`} unit="glasses" extra={waterVolume(t.water)} label="Water" />
          {t.steps ? <Target icon="steps" value={t.steps.toLocaleString(locale())} unit="steps" label="Walking" /> : <Target icon="play" value="60" unit="min" label="Active play" />}
          <Target icon="moon" value={`${t.sleep[0]}–${t.sleep[1]}`} unit="hours" label="Sleep" />
          {t.healthyRange && (
            <Target icon="scale" value={`${Math.round(t.healthyRange[0])}–${Math.round(t.healthyRange[1])}`} unit="kg" label="Healthy weight" />
          )}
        </div>
      </section>

      {a.focus.length > 0 && (
        <section className="section-tight">
          <h2>{tr("Improvement plan")}</h2>
          {a.focus.map((f) => (
            <PlanCard key={f.key} f={f} />
          ))}
        </section>
      )}
      {a.care.length > 0 && (
        <section className="section-tight">
          <h2>{tr("Care plan")}</h2>
          {a.care.map((f) => (
            <PlanCard key={f.key} f={f} />
          ))}
          <p className="muted small">{tr("General guidance only. Follow your doctor's advice for medicines and tests.")}</p>
        </section>
      )}

      <section className="section-tight">
        <h2>{tr("Milestones")}</h2>
        <ol className="ladder">
          {ms.map((x) => (
            <li key={x.id} className={x.done ? "is-done" : undefined}>
              <Icon3D name={x.icon} size={40} muted={!x.done} />
              <div>
                <b>{tr(x.title)}</b>
                <span>{tr(x.detail)}</span>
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
          <h2>{tr("Weight log")}</h2>
          <WeightChart start={{ date: m.createdAt, kg: m.weightKg }} entries={weights} range={t.healthyRange} />
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              logWeight();
            }}
          >
            <input inputMode="decimal" placeholder={tr("Today's weight (kg)")} value={kg} onChange={(e) => setKg(e.target.value)} aria-label={tr("Today's weight in kg")} />
            <button className="btn" type="submit">
              {tr("Save")}
            </button>
          </form>
          <p className="muted small">{tr("Weigh once a week, same day and time, before breakfast.")}</p>
          {a.bmi !== null && (
            <div className="bmi-share-row">
              <span>
                <b>BMI {a.bmi.toFixed(1)}</b> · <span className="muted">{tr(a.bmiLabel ?? "")}</span>
              </span>
              <BmiShareButton bmi={a.bmi} name={m.name} className="btn btn-ghost small-btn" />
            </div>
          )}
        </section>
      )}

      <section className="section-tight danger-zone">
        {sync.user && sync.owner === false ? (
          <p className="muted small">{tr("Only the person who started this family can delete profiles.")}</p>
        ) : (
        <button
          className="link-button danger"
          onClick={() => {
            if (!window.confirm(tr("Delete {name}'s profile and all their check-ins from this phone?", { name: m.name }))) return;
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
          {tr("Delete this profile")}
        </button>
        )}
      </section>
    </div>
  );
}

function Target({ icon, value, unit, label, extra }: { icon: Parameters<typeof Icon3D>[0]["name"]; value: string; unit: string; label: string; extra?: string }) {
  return (
    <div className="target">
      <Icon3D name={icon} size={36} />
      <b>{value}</b>
      <small>
        {tr(unit)}
        {extra ? ` (${extra})` : ""} · {tr(label)}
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
          <b>{tr(f.title)}</b>
          <small>{tr(f.why)}</small>
        </span>
      </summary>
      <ol className="plan-steps">
        {f.steps.map((step) => (
          <li key={step}>{tr(step)}</li>
        ))}
      </ol>
    </details>
  );
}

function WeightChart({ start, entries, range }: { start: { date: string; kg: number }; entries: { date: string; kg: number }[]; range: [number, number] }) {
  const pts = [start, ...entries.filter((e) => e.date > start.date)];
  if (pts.length < 2)
    return <p className="muted small">{tr("Log your weight to see your progress line. Start: {kg} kg. Healthy range: {lo} to {hi} kg.", { kg: start.kg, lo: range[0], hi: range[1] })}</p>;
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
    <svg viewBox={`0 0 ${W} ${H}`} className="weight-chart" role="img" aria-label={tr("Weight from {a} kg to {b} kg", { a: start.kg, b: last.kg })}>
      <rect x="0" y={y(range[1])} width={W} height={Math.max(0, y(range[0]) - y(range[1]))} fill="var(--good)" opacity="0.12" />
      <text x={W - 6} y={y(range[1]) + 12} textAnchor="end" fontSize="10" fill="var(--muted)">
        {tr("healthy range")}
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
  useLang();
  const [msg, setMsg] = useState<string | null>(null);
  const sendLink = async () => {
    const url = `${window.location.origin}/join#f=${encodeMembers(getFamily().members)}`;
    const text = `${tr("Join our family on Fitly. Open this link on your phone to add our profiles:")}\n${url}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: tr("Join our family on Fitly"), text });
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
    setMsg(tr("Backup saved to your downloads."));
  };
  const restore = async (file: File) => {
    const next = parseFamily(await file.text());
    if (!next.members.length) {
      setMsg(tr("That file is not a Fitly backup."));
      return;
    }
    if (!window.confirm(tr("Replace everything on this phone with the backup ({n} profiles)?", { n: next.members.length }))) return;
    updateFamily(() => next);
    setMsg(tr("Restored {n} profiles with all check-ins and rewards.", { n: next.members.length }));
  };
  return (
    <section className="move-panel">
      <h2>{tr("Share and back up")}</h2>
      <div className="quick-grid">
        <button className="quick" onClick={sendLink}>
          <Icon3D name="family" size={36} />
          <span>
            <b>{tr("Send to another phone")}</b>
            <small>{tr("Spouse or parents get the same profiles")}</small>
          </span>
        </button>
        <button className="quick" onClick={download}>
          <Icon3D name="shield" size={36} />
          <span>
            <b>{tr("Download backup")}</b>
            <small>{tr("Everything, including rewards")}</small>
          </span>
        </button>
        <label className="quick">
          <Icon3D name="calendar" size={36} />
          <span>
            <b>{tr("Restore a backup")}</b>
            <small>{tr("When you change phones")}</small>
          </span>
          <input type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
        </label>
      </div>
      {msg && <p className="notice">{msg}</p>}
      <p className="muted small">{tr("The family link carries profiles only (names, ages, height, weight, goals, conditions), not check-ins. Send it only to family.")}</p>
    </section>
  );
}

function CloudCard({ count }: { count: number }) {
  useLang();
  const sync = useSync();
  if (sync.phase === "loading") return null;
  if (sync.phase === "unavailable")
    return (
      <p className="muted small privacy-note">
        <Icon3D name="shield" size={18} /> {tr("Profiles are stored only on this phone. Clearing browser data or uninstalling deletes them.")}
      </p>
    );
  if (sync.user)
    return (
      <Link href="/account" className="card cloud-card on">
        <Icon3D name="shield" size={34} />
        <span>
          <b>{sync.phase === "error" ? tr("Not synced yet") : tr("Backed up to your Google account")}</b>
          <span className="muted small">
            {sync.user.email}. {tr("Invite your wife, husband or parents from Account to sync on their phones.")}
          </span>
        </span>
      </Link>
    );
  return (
    <div className="card cloud-card">
      <Icon3D name="shield" size={34} />
      <span>
        <b>{count ? tr("Back up your family") : tr("Already use Fitly on another phone?")}</b>
        <span className="muted small">
          {count
            ? tr("Right now profiles live only on this phone. Sign in to keep them safe, then invite your wife, husband or parents to sync the same family on their phones.")
            : tr("Sign in with the same Google account to bring your family here.")}
        </span>
        <GoogleButton next="/account?signedin=1" label={tr("Sign in with Google")} />
      </span>
    </div>
  );
}

/** The profile's emergency details at a glance, linking to the health file. */
function HealthLink({ m }: { m: Member }) {
  const md = m.medical ?? {};
  const gaps = emergencyGaps(m);
  const calls = md.contacts?.length ?? 0;
  return (
    <Link href={`/health?m=${m.id}${gaps.length === 3 ? "&edit=1" : ""}`} className="card profile-ice">
      {md.blood ? (
        <span className="ice-blood" aria-hidden>
          {md.blood}
        </span>
      ) : (
        <span aria-hidden style={{ fontSize: "1.8rem" }}>
          🆘
        </span>
      )}
      <span>
        <b>{tr("Emergency card and health file")}</b>
        <small className="muted">
          {gaps.length
            ? tr("Add: {list}", { list: gaps.map((g) => tr(g)).join(", ") })
            : [md.blood && tr("Blood group {g}", { g: md.blood }), md.allergies && tr("Allergies: {a}", { a: md.allergies }), tr("{n} emergency contacts", { n: calls })].filter(Boolean).join(" · ")}
        </small>
      </span>
      <span aria-hidden style={{ marginLeft: "auto" }}>
        ›
      </span>
    </Link>
  );
}
