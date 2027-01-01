"use client";
// Owner dashboard: growth, engagement, retention, feature use, audience, combined health outcomes,
// feedback, app settings and who can open this page. Combined numbers only; small groups hidden.
// Design: docs/handoff/16-admin-dashboard-design.md. English only (owner-facing).
import { useEffect, useState } from "react";
import type { OpsHealth } from "@/lib/ops";
import { pgIso, type Bucket, type Stats } from "@/lib/adminStats";
import { FEATURES, type AppConfig, type Feature } from "@/lib/appConfig";
import type { AdminRow, AuditRow } from "@/lib/adminData";
import { NUDGE_LEVELS, type NudgeLevel } from "@/lib/family";
import { BarChart } from "./Charts";

type Initial = { stats: Stats; config: AppConfig; admins: AdminRow[]; log: AuditRow[] };
type Tab = "overview" | "health" | "people" | "feedback" | "settings" | "admins";
const TABS: [Tab, string][] = [
  ["overview", "Overview"],
  ["health", "System health"],
  ["people", "Audience"],
  ["feedback", "Feedback"],
  ["settings", "App settings"],
  ["admins", "Admins"],
];

const num = (n: number) => n.toLocaleString("en-IN");
const pc = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`);
const when = (t: string) => {
  const iso = pgIso(t);
  return iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";
};

async function call<T>(url: string, method: string, body?: unknown): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, data: data as T } : { ok: false, error: (data as { error?: string }).error ?? `Failed (${res.status})` };
  } catch {
    return { ok: false, error: "Could not reach Fitly. Check your internet." };
  }
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <li className="dash-tile">
      <span className="tile-label">{label}</span>
      <b className="tile-value">{value}</b>
      {sub && <span className="tile-sub small muted">{sub}</span>}
    </li>
  );
}

/** Horizontal meters; hidden groups show as "<n" with no bar. */
function Meters({ rows, total, min, fmt }: { rows: { label: string; n: number | null }[]; total: number; min: number; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.n ?? 0));
  if (!rows.length) return <p className="small muted">No data yet.</p>;
  return (
    <ul className="nutri-list">
      {rows.map((r) => (
        <li key={r.label} className="nutri-row">
          <span className="nutri-name">{r.label}</span>
          <span className="nutri-val">
            {r.n === null ? `<${min}` : fmt ? fmt(r.n) : num(r.n)}
            {r.n !== null && total > 0 && <small> · {Math.round((r.n / total) * 100)}%</small>}
          </span>
          <div className="bar" aria-hidden>
            <div style={{ width: `${r.n === null ? 0 : (r.n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="card" aria-labelledby={id}>
      <h2 id={id} className="card-title">
        {title}
      </h2>
      {note && <p className="small muted">{note}</p>}
      {children}
    </section>
  );
}

const ago = (iso: string | null) => {
  if (!iso) return "never";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  return m < 1 ? "just now" : m < 120 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};

function HealthTab() {
  const [h, setH] = useState<OpsHealth | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    void call<OpsHealth>("/api/admin/health", "GET").then((r) => (r.ok ? setH(r.data) : setErr(r.error)));
  }, []);
  if (err) return <p className="form-error">{err}</p>;
  if (!h) return <p className="muted">Loading…</p>;
  const tickAge = h.lastTick ? (Date.now() - Date.parse(h.lastTick)) / 60000 : Infinity;
  const tickOk = tickAge < 35;
  const problems = h.day.reduce((a, d) => a + (d.kind === "sync-busy" ? 0 : d.n), 0);
  return (
    <div id="health">
      <ul className="dash-tiles">
        <Kpi label="Reminder clock" value={tickOk ? "Running" : "Stopped"} sub={`last tick ${ago(h.lastTick)} (every 15 min)`} />
        <Kpi label="Database" value={`${h.dbMs} ms`} sub="one round trip from the server" />
        <Kpi label="Problems, 24 h" value={num(problems)} sub="sync errors, failed pushes, crashes" />
        <Kpi label="Last alert" value={ago(h.lastAlert)} sub="sent to admin phones, max 1 an hour" />
      </ul>
      <Section id="ad-ops" title="Problems in the last 24 hours" note="Admins get a phone notification when sync fails, 5 pushes fail or 3 screens crash within 15 minutes. Turn on reminders on your phone to receive it.">
        {h.day.length ? (
          <ul className="small">
            {h.day.map((d) => (
              <li key={d.kind}>
                <b>{d.kind}</b>: {d.n}
              </li>
            ))}
          </ul>
        ) : (
          <p className="small muted">Nothing went wrong. 🎉</p>
        )}
      </Section>
      <Section id="ad-ops-log" title="Latest events">
        {h.recent.length ? (
          <ul className="small ops-log">
            {h.recent.map((e, i) => (
              <li key={i}>
                <time>{pgIso(e.at)?.slice(0, 16).replace("T", " ")} UTC</time> · <b>{e.kind}</b> {e.detail}
              </li>
            ))}
          </ul>
        ) : (
          <p className="small muted">No events logged yet.</p>
        )}
      </Section>
      <Section id="ad-uptime" title="Outside uptime check (optional)" note="The reminder clock above stops if the whole site is down. For an email when that happens, add a free monitor (for example UptimeRobot) for /api/health, which answers 200 when the site and database are up.">
        <p className="small">
          <a href="/api/health">Open /api/health</a>
        </p>
      </Section>
    </div>
  );
}

function Weekly({ w }: { w: Stats["weekly"] }) {
  const change = (now: number, before: number) => (now === before ? "same" : now > before ? `▲ ${now - before}` : `▼ ${before - now}`);
  return (
    <Section id="ad-week" title="This week" note={`${w.from} to today, against the 7 days before. Review it every Monday.`}>
      <table className="data-table week-table">
        <thead>
          <tr>
            <th>Measure</th>
            <th className="num">This week</th>
            <th className="num">Last week</th>
            <th className="num">Change</th>
          </tr>
        </thead>
        <tbody>
          {w.rows.map((r) => (
            <tr key={r.key}>
              <td>{r.label}</td>
              <td className="num">{num(r.now)}</td>
              <td className="num">{num(r.before)}</td>
              <td className="num">{change(r.now, r.before)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">
        First-week activation {pc(w.activationRate)} · back after 7 days {pc(w.d7)} · families with reminders on {pc(w.pushRate)}. Page visits
        and shares are in Vercel → fitly → Analytics.
      </p>
      <ul className="week-tips">
        {w.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </Section>
  );
}

function Warnings({ w }: { w: Stats["warnings"] }) {
  const rows: [string, { now: number | null; before: number | null }, boolean][] = [
    ["Warnings shown", w.shown, false],
    ["Snoozed", w.snoozed, false],
    ["“Do it now” tapped", w.acted, false],
    ["Snooze rate", w.snoozeRate, true],
    ["Acted on", w.actRate, true],
    ["Switched to Gentle", w.levels.gentle, false],
    ["Switched to Firm", w.levels.firm, false],
    ["Switched to Strict", w.levels.strict, false],
    ["Phones that turned reminders off", w.pushOff, false],
  ];
  const show = (v: number | null, rate: boolean) => (rate ? pc(v) : v === null ? "—" : num(v));
  return (
    <Section id="ad-warn" title="Warnings, last 30 days" note={`${w.from} to today, against the 30 days before. Anonymous totals only. Review once a month; if snoozes or switch-offs climb, soften the default level.`}>
      <table className="data-table week-table">
        <thead>
          <tr>
            <th>Measure</th>
            <th className="num">Last 30 days</th>
            <th className="num">30 days before</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, v, rate]) => (
            <tr key={label}>
              <td>{label}</td>
              <td className="num">{show(v.now, rate)}</td>
              <td className="num">{show(v.before, rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="week-tips">
        {w.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </Section>
  );
}

function Overview({ s }: { s: Stats }) {
  const t = s.totals;
  return (
    <>
      <Weekly w={s.weekly} />
      <ul className="dash-tiles">
        <Kpi label="Signed-in users" value={num(t.users)} sub={`${s.signups.reduce((a, p) => a + p.value, 0)} new in 30 days`} />
        <Kpi label="Families synced" value={num(t.families)} sub={`${t.members} members · ${t.avgMembers} per family`} />
        <Kpi label="Active today" value={num(s.active.today)} sub="families that ticked a task" />
        <Kpi label="Active this week" value={num(s.active.week)} sub={`${num(s.active.month)} in 30 days`} />
        <Kpi label="Stickiness" value={pc(s.stickiness)} sub="weekly ÷ monthly active" />
        <Kpi label="Shared accounts" value={num(t.sharedAccounts)} sub={`${t.invites} invites open`} />
        <Kpi label="Push sign-ups" value={num(t.pushSubs)} sub="phones with reminders on" />
        <Kpi label="Crash reports" value={num(s.feedback.crashes7)} sub="last 7 days" />
      </ul>

      <Section id="ad-growth" title="Growth and activity, last 30 days">
        <div className="chart-grid-wrap">
          <BarChart title="New sign-ups a day" data={s.signups} unit="sign-ups" />
          <BarChart title="Active families a day" data={s.activeSeries} unit="families" />
        </div>
      </Section>

      <Section id="ad-ret" title="Do families come back?" note="Of families that joined at least N days ago, the share that ticked something on day N or later.">
        <Meters
          rows={s.retention.map((r) => ({ label: `Day ${r.day} · ${r.kept} of ${r.eligible} families`, n: Math.round((r.rate ?? 0) * 100) }))}
          total={0}
          min={0}
          fmt={(n) => `${n}%`}
        />
      </Section>

      <Warnings w={s.warnings} />

      <Section id="ad-feat" title="Feature use" note="Share of synced families using each feature in the last 30 days (or set up, for settings).">
        <Meters rows={s.features.map((f) => ({ label: f.label, n: f.n }))} total={t.families} min={0} />
      </Section>
    </>
  );
}

function People({ s }: { s: Stats }) {
  const a = s.audience;
  const groups: [string, string, Bucket[]][] = [
    ["ad-age", "Age", a.age],
    ["ad-sex", "Sex", a.sex],
    ["ad-goal", "Goal", a.goal],
    ["ad-diet", "Diet", a.diet],
    ["ad-cond", "Health conditions", a.conditions],
    ["ad-region", "Region", a.region],
    ["ad-lang", "App language (signed-in users)", a.lang],
    ["ad-size", "Family size", a.familySize],
    ["ad-streak", "Family streak (days)", a.streaks],
  ];
  const o = s.outcomes;
  const member = (b: Bucket[]) => b.reduce((x, y) => x + (y.n ?? 0), 0);
  return (
    <>
      <Section id="ad-out" title="Health outcomes, last 7 days" note={`All members combined. Shown once at least ${s.minGroup} members log; ${o.members} logged this week.`}>
        {o.shown ? (
          <ul className="dash-tiles">
            <Kpi label="Tasks done" value={pc(o.tasksPct)} />
            <Kpi label="Water goal days" value={pc(o.waterRate)} />
            <Kpi label="Sleep a night" value={o.sleep === null ? "—" : `${o.sleep} h`} />
            <Kpi label="Steps a day" value={o.steps === null ? "—" : num(o.steps)} />
            <Kpi label="Active days" value={o.activeDays === null ? "—" : `${o.activeDays} of 7`} />
          </ul>
        ) : (
          <p className="small muted">Not enough members yet to show combined numbers without singling anyone out.</p>
        )}
      </Section>
      <div className="admin-grid">
        {groups.map(([id, title, rows]) => (
          <Section key={id} id={id} title={title}>
            <Meters rows={rows} total={member(rows)} min={s.minGroup} />
          </Section>
        ))}
      </div>
    </>
  );
}

function FeedbackTab({ s }: { s: Stats }) {
  const f = s.feedback;
  return (
    <Section id="ad-fb" title="Help and feedback messages" note="From the Help page and error screens. Newest first; who sent them is not shown.">
      <p className="small">
        Last 30 days:{" "}
        {Object.keys(f.last30).length
          ? Object.entries(f.last30)
              .map(([k, v]) => `${v} ${k}`)
              .join(" · ")
          : "none"}
      </p>
      {f.latest.length ? (
        <ul className="admin-feed">
          {f.latest.map((m, i) => (
            <li key={i}>
              <span className={`fb-kind fb-${m.kind}`}>{m.kind}</span>
              <p>{m.message}</p>
              <small className="muted">
                {when(m.createdAt)}
                {m.page ? ` · ${m.page}` : ""}
                {m.lang ? ` · ${m.lang}` : ""}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted">No messages yet.</p>
      )}
    </Section>
  );
}

function SettingsTab({ initial, onSaved }: { initial: AppConfig; onSaved: (c: AppConfig) => void }) {
  const [c, setC] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const a = c.announcement ?? { text: "", tone: "info" as const };
  const setA = (patch: Partial<typeof a>) => setC({ ...c, announcement: { ...a, ...patch } });
  const save = async () => {
    setBusy(true);
    const r = await call<AppConfig>("/api/admin/config", "PUT", c);
    setBusy(false);
    if (r.ok) {
      setC(r.data);
      onSaved(r.data);
      setMsg("Saved. Phones pick this up the next time Fitly opens.");
    } else setMsg(r.error);
  };
  const toggle = (f: Feature) => setC({ ...c, off: c.off.includes(f) ? c.off.filter((x) => x !== f) : [...c.off, f] });

  return (
    <form
      className="admin-settings"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Section id="ad-ann" title="Announcement banner" note="Shown at the top of every page. Leave empty for none.">
        <label className="field">
          <span>Message</span>
          <input value={a.text} maxLength={200} onChange={(e) => setA({ text: e.target.value })} placeholder="New: Bengali recipes in the meal log" />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Style</span>
            <select value={a.tone} onChange={(e) => setA({ tone: e.target.value === "warn" ? "warn" : "info" })}>
              <option value="info">Information</option>
              <option value="warn">Important</option>
            </select>
          </label>
          <label className="field">
            <span>Show until (optional)</span>
            <input type="date" value={a.until ?? ""} onChange={(e) => setA({ until: e.target.value || undefined })} />
          </label>
          <label className="field">
            <span>Opens page (optional)</span>
            <input value={a.link ?? ""} onChange={(e) => setA({ link: e.target.value || undefined })} placeholder="/kitchen" />
          </label>
        </div>
      </Section>

      <Section id="ad-maint" title="Maintenance notice" note="A notice on every page, for planned downtime or a known problem. Leave empty for none.">
        <label className="field">
          <span>Notice</span>
          <input value={c.maintenance ?? ""} maxLength={200} onChange={(e) => setC({ ...c, maintenance: e.target.value || null })} placeholder="Sync is slow today. Your data is safe on your phone." />
        </label>
      </Section>

      <Section id="ad-feat-set" title="Features" note="Switch a feature off to hide its links and show a 'turned off for now' note on its page. Data people saved is kept.">
        <ul className="admin-toggles">
          {(Object.keys(FEATURES) as Feature[]).map((f) => (
            <li key={f}>
              <label>
                <input type="checkbox" role="switch" checked={!c.off.includes(f)} onChange={() => toggle(f)} />
                <span>
                  <b>{FEATURES[f].label}</b> <small className="muted">{FEATURES[f].path}</small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="ad-def" title="Defaults and privacy">
        <div className="field-row">
          <label className="field">
            <span>Reminder level for new families</span>
            <select value={c.defaultNudge} onChange={(e) => setC({ ...c, defaultNudge: e.target.value as NudgeLevel })}>
              {(Object.keys(NUDGE_LEVELS) as NudgeLevel[]).map((l) => (
                <option key={l} value={l}>
                  {NUDGE_LEVELS[l].label}: {NUDGE_LEVELS[l].detail}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Smallest group shown on this dashboard</span>
            <input type="number" min={3} max={50} value={c.minGroup} onChange={(e) => setC({ ...c, minGroup: Number(e.target.value) })} />
          </label>
        </div>
      </Section>

      <div className="admin-save">
        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : "Save settings"}
        </button>
        {msg && (
          <p className="small" role="status">
            {msg}
          </p>
        )}
      </div>
    </form>
  );
}

function AdminsTab({ me, admins, log, setPeople }: { me: string; admins: AdminRow[]; log: AuditRow[]; setPeople: (p: { admins: AdminRow[]; log: AuditRow[] }) => void }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (method: "POST" | "DELETE", e: string) => {
    const r = await call<{ admins: AdminRow[]; log: AuditRow[] }>("/api/admin/admins", method, { email: e });
    if (r.ok) {
      setPeople(r.data);
      setMsg(method === "POST" ? `${e} can now open this page after signing in with Google.` : `${e} removed.`);
      setEmail("");
    } else setMsg(r.error);
  };
  return (
    <>
      <Section id="ad-who" title="Who can open this page" note="Admins sign in with Google. Add someone by the Google email they sign in with.">
        <ul className="admin-people">
          {admins.map((a) => (
            <li key={a.email}>
              <span>
                <b>{a.email}</b>
                <small className="muted">
                  {a.email === me ? "You · " : ""}added {when(a.added_at)}
                  {a.added_by && a.added_by !== "setup" ? ` by ${a.added_by}` : ""}
                </small>
              </span>
              {a.email !== me && admins.length > 1 && (
                <button
                  type="button"
                  className="btn ghost small-btn"
                  onClick={() => {
                    if (confirm(`Remove ${a.email} as an admin?`)) void run("DELETE", a.email);
                  }}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        <form
          className="admin-add"
          onSubmit={(e) => {
            e.preventDefault();
            if (email.trim()) void run("POST", email.trim());
          }}
        >
          <label className="field">
            <span>Add an admin</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" autoComplete="off" />
          </label>
          <button className="btn">Add</button>
        </form>
        {msg && (
          <p className="small" role="status">
            {msg}
          </p>
        )}
      </Section>
      <Section id="ad-log" title="Activity log" note="Every visit and change in the owner area, newest first.">
        <ul className="admin-log">
          {log.map((l, i) => (
            <li key={i}>
              <small className="muted">{when(l.at)}</small> <b>{l.email}</b> {l.action.replace(/-/g, " ")}
              {l.detail && Object.keys(l.detail).length ? <small className="muted"> {JSON.stringify(l.detail)}</small> : null}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

export default function AdminApp({ me, initial }: { me: string; initial: Initial }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState(initial.stats);
  const [config, setConfig] = useState(initial.config);
  const [people, setPeople] = useState({ admins: initial.admins, log: initial.log });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const refresh = async () => {
    setBusy(true);
    const [s, p] = await Promise.all([call<Stats>("/api/admin/stats", "GET"), call<typeof people>("/api/admin/admins", "GET")]);
    setBusy(false);
    if (s.ok) setStats(s.data);
    if (p.ok) setPeople(p.data);
    setErr(s.ok ? null : s.error);
  };

  return (
    <div className="dash admin">
      <header className="dash-head">
        <div>
          <p className="eyebrow">Owner · {me}</p>
          <h1>Fitly owner dashboard</h1>
          <p className="small muted">Combined numbers from every synced family, as of {stats.today}. Groups under {stats.minGroup} are hidden.</p>
        </div>
        <div className="admin-actions">
          <button type="button" className="btn ghost small-btn" onClick={() => void refresh()} disabled={busy}>
            {busy ? "Refreshing…" : "Refresh"}
          </button>
          <a className="btn ghost small-btn" href="/api/admin/stats?format=csv" download>
            Export CSV
          </a>
        </div>
      </header>
      {err && <p className="form-error">{err}</p>}

      <div className="segmented admin-tabs" role="group" aria-label="Owner dashboard sections">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && <Overview s={stats} />}
      {tab === "health" && <HealthTab />}
      {tab === "people" && <People s={stats} />}
      {tab === "feedback" && <FeedbackTab s={stats} />}
      {tab === "settings" && <SettingsTab initial={config} onSaved={setConfig} />}
      {tab === "admins" && <AdminsTab me={me} admins={people.admins} log={people.log} setPeople={setPeople} />}

      <p className="small muted dash-private">🔒 Only admins can open this page. No names, foods or medicines are shown here, and every visit is logged.</p>
    </div>
  );
}
