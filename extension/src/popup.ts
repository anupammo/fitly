// The toolbar popup: today's checklist for anyone in the family, ticked here and synced to Fitly.
import { isDone, type FamilyState, type Member, type Task } from "@/lib/family";
import { getLang, loadLang, setLang, t, type Lang } from "@/lib/i18n";
import { ORIGINS, SITES, change, readCache, refresh, type Cache, type Status } from "./api";
import { ext } from "./ext";
import { meOf, progress, setBadge, today } from "./today";
import { REMIND_KEY, remindersOn } from "./remind";

const ICON: Record<string, string> = {
  water: "💧", steps: "👟", play: "🤸", apple: "🍎", bowl: "🍲", moon: "🌙", yoga: "🧘", eye: "👀",
  dumbbell: "🏋️", nosugar: "🚫", pill: "💊", drop: "🩸", salt: "🧂", scale: "⚖️", heart: "❤️", baby: "🍼",
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

let cache: Cache | null = null;
let person: string | null = null;
let busy = false;

function ago(ms: number): string {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return t("Synced just now");
  if (min < 60) return t("Synced {n} min ago", { n: min });
  return t("Synced {n} h ago", { n: Math.round(min / 60) });
}

function open(path: string) {
  void ext.tabs.create({ url: `${cache?.site ?? SITES[0]}${path}` });
  window.close();
}

function message(title: string, text: string, button: string, onClick: () => void) {
  const box = $("main");
  box.replaceChildren();
  const card = el("div", "msg");
  card.append(el("h2", "", title), el("p", "", text));
  const b = el("button", "primary", button);
  b.onclick = onClick;
  card.append(b);
  box.append(card);
}

function setStatus(text: string, tone: "ok" | "warn" | "off") {
  const s = $("status");
  s.textContent = text;
  s.dataset.tone = tone;
}

function show(r: Status) {
  if (r.kind === "no-access") {
    setStatus(t("Not connected"), "off");
    return message(t("Connect to Fitly"), t("Allow this extension to reach the Fitly website, so it can sync your family."), t("Allow"), async () => {
      if (await ext.permissions.request({ origins: ORIGINS })) void load(true);
    });
  }
  if (r.kind === "signed-out") {
    setStatus(t("Signed out"), "off");
    void setBadge(null);
    return message(t("Sign in to Fitly"), t("Sign in to Fitly in this browser with Google. Then open this again: your family's checklist will be here."), t("Sign in"), () => {
      void ext.tabs.create({ url: `${r.site}/account` });
      window.close();
    });
  }
  cache = r.cache;
  if (!cache) {
    setStatus(t("Offline"), "warn");
    return message(t("Can't reach Fitly"), t("Check your internet and try again."), t("Try again"), () => void load(true));
  }
  if (r.kind === "offline") setStatus(cache.pending ? t("Offline: changes will sync") : t("Offline"), "warn");
  else setStatus(ago(cache.syncedAt), "ok");
  render();
}

function render() {
  const s = cache?.data;
  const main = $("main");
  main.replaceChildren();
  if (!s || !s.members.length) {
    return message(t("Set up your family"), t("Add your family in the Fitly app first. It syncs here once you are signed in."), t("Open Fitly"), () => open("/today"));
  }
  const me = meOf(s, cache?.user.id);
  const who: Member = s.members.find((m) => m.id === person) ?? me ?? s.members[0];

  const chips = el("div", "chips");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", t("Family"));
  for (const m of s.members) {
    const c = el("button", "chip", m.id === me?.id ? t("{name} (you)", { name: m.name }) : m.name);
    c.setAttribute("aria-pressed", String(m.id === who.id));
    c.onclick = () => {
      person = m.id;
      void ext.storage.local.set({ person: m.id });
      render();
    };
    chips.append(c);
  }
  main.append(chips);

  const p = progress(s, who);
  const head = el("div", "progress");
  const bar = el("div", "bar");
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", String(p.total));
  bar.setAttribute("aria-valuenow", String(p.done));
  bar.setAttribute("aria-label", t("Tasks"));
  const fill = el("i");
  fill.style.width = `${Math.round(p.pct * 100)}%`;
  bar.append(fill);
  head.append(el("b", "", t("{a} of {b} done today", { a: p.done, b: p.total })), bar);
  main.append(head);

  const list = el("ul", "tasks");
  for (const task of p.tasks) list.append(row(s, who, task, p.values[task.id] ?? 0));
  main.append(list);
}

function row(s: FamilyState, m: Member, task: Task, v: number): HTMLLIElement {
  const done = isDone(task, v);
  const li = el("li", done ? "done" : "");
  li.append(el("span", "ico", ICON[task.icon] ?? "✅"));
  const txt = el("div", "txt");
  txt.append(el("b", "", t(task.title)), el("small", "", t(task.detail)));
  li.append(txt);
  if (task.target > 1) {
    const ctl = el("div", "count");
    const minus = el("button", "", "−");
    minus.setAttribute("aria-label", `${t("Less")}: ${t(task.title)}`);
    minus.disabled = v <= 0 || busy;
    minus.onclick = () => set(m, task, v - 1);
    const plus = el("button", "", "+");
    plus.setAttribute("aria-label", `${t("More")}: ${t(task.title)}`);
    plus.disabled = busy;
    plus.onclick = () => set(m, task, v + 1);
    ctl.append(minus, el("span", "", `${v}/${task.target}`), plus);
    li.append(ctl);
  } else {
    const b = el("button", "tick", done ? "✓" : "");
    b.setAttribute("aria-pressed", String(done));
    b.setAttribute("aria-label", t(task.title));
    b.disabled = busy;
    b.onclick = () => set(m, task, done ? 0 : 1);
    li.append(b);
  }
  return li;
}

async function set(m: Member, task: Task, value: number) {
  if (busy) return;
  busy = true;
  const d = today();
  // Show the tick at once; the sync follows.
  if (cache?.data) {
    const s = cache.data;
    cache = { ...cache, data: { ...s, logs: { ...s.logs, [d]: { ...s.logs[d], [m.id]: { ...s.logs[d]?.[m.id], [task.id]: Math.max(0, value) } } } } };
    render();
  }
  setStatus(t("Syncing…"), "ok");
  const r = await change((st) => ({
    ...st,
    logs: { ...st.logs, [d]: { ...st.logs[d], [m.id]: { ...st.logs[d]?.[m.id], [task.id]: Math.max(0, value) } } },
  }));
  busy = false;
  show(r);
  if (r.kind === "ok" || r.kind === "offline") void setBadge(r.cache?.data ?? null, r.cache?.user.id);
}

async function load(fresh: boolean) {
  const old = await readCache();
  if (old && !fresh) show({ kind: "ok", cache: old });
  setStatus(t("Syncing…"), "ok");
  const r = await refresh();
  show(r);
  if (r.kind === "ok" || r.kind === "offline") void setBadge(r.cache?.data ?? null, r.cache?.user.id);
}

/** Switches language and waits until it applies (setLang switches on the next tick). */
async function useLanguage(l: Lang) {
  await loadLang(l);
  setLang(l, false);
  await new Promise((r) => setTimeout(r, 0));
  document.documentElement.lang = l;
}

async function start() {
  const saved = (await ext.storage.local.get(["lang", "person"])) as { lang?: Lang; person?: string };
  const nav = navigator.language.toLowerCase();
  const lang: Lang = saved.lang ?? (nav.startsWith("hi") ? "hi" : nav.startsWith("bn") ? "bn" : "en");
  await useLanguage(lang);
  person = saved.person ?? null;

  const pick = $<HTMLSelectElement>("lang");
  pick.value = getLang();
  pick.onchange = async () => {
    const l = pick.value as Lang;
    await ext.storage.local.set({ lang: l });
    await useLanguage(l);
    labels();
    if (cache) show({ kind: "ok", cache });
  };
  const remind = $<HTMLInputElement>("remind");
  remind.checked = await remindersOn();
  remind.onchange = () => void ext.storage.local.set({ [REMIND_KEY]: remind.checked });
  $("refresh").onclick = () => void load(true);
  $("open").onclick = () => open("/today");
  labels();
  await load(false);
}

function labels() {
  $("open").textContent = t("Open Fitly");
  $("remind-label").textContent = t("Reminders on this computer");
  $("remind").title = t("Shows your family's Fitly reminders here. Turn off reminders on the Fitly website in this browser to avoid getting them twice.");
  $("refresh").setAttribute("aria-label", t("Sync now"));
  $("refresh").title = t("Sync now");
}

void start();
