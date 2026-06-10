import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Check, ChevronLeft, ChevronRight, Settings, DollarSign, AlertTriangle, X, LogOut, Lock, Delete, Pencil, Plus, Trash2 } from "lucide-react";
import { subscribe, save } from "./store";


/* ---------- date helpers ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmt = (d) => d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
const short = (s) => parse(s).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const mostRecentSat = (d) => addDays(d, -((d.getDay() + 1) % 7));
const otherKid = (p) => (p === "Lexi" ? "Blake" : "Lexi");

/* ---------- people / colors ---------- */
const PEOPLE = { Lexi: { age: 16, color: "purple", role: "Feeder" }, Blake: { age: 12, color: "blue", role: "Waterer" } };
const KIDS = Object.keys(PEOPLE);
const C = {
  purple: { bar: "bg-purple-600", text: "text-purple-700", soft: "bg-purple-50" },
  blue:   { bar: "bg-blue-600",   text: "text-blue-700",   soft: "bg-blue-50" },
};

/* ---------- default chores (seed — fully editable in-app afterward) ---------- */
const DEFAULT_CHORES = {
  animals: {
    Lexi:  ["Feed chickens", "Feed ducks", "Feed dogs", "Collect eggs", "Own personal pet — feed, water, clean"],
    Blake: ["Water chickens", "Water ducks", "Water dogs", "Duck pond — dump, rinse, refill (up to 2x if dirty)", "Snake — fresh water", "Own personal pet — feed, water, spray"],
  },
  dishes: {
    Lexi:  { even: "Dishes — load dishwasher / wash dishes", odd: "Dishes — unload, put away food, wipe counters & stove" },
    Blake: { even: "Dishes — unload, put away food, wipe counters & stove", odd: "Dishes — load dishwasher / wash dishes" },
  },
  tidy: {
    Lexi:  { bedroom: "Tidy + make bed — own bedroom", even: "Tidy LIVING ROOM", odd: "Tidy DINING + LAUNDRY ROOM" },
    Blake: { bedroom: "Tidy + make bed — own bedroom", even: "Tidy DINING + LAUNDRY ROOM", odd: "Tidy LIVING ROOM" },
  },
  weekly: {
    Lexi: [
      { id: "laundry", label: "Personal laundry — wash, dry, fold, put away", day: 2 },
      { id: "towels", label: "Towels & rags — wash & put away (with sibling)", day: 3 },
      { id: "coop", label: "Clean chicken coop — bedding out, fresh in", day: 6 },
      { id: "trash", label: "Trash + recycling — bins to curb & back", day: "trash" },
      { id: "yard", label: "Pick up yard — toys, hose, debris, dog waste (BEFORE mowing)", day: 6 },
      { id: "mow", label: "Mow + line-trim yard (seasonal)", day: 6 },
      { id: "bedroomdeep", label: "SAT RESET — deep-clean own bedroom", day: 6 },
    ],
    Blake: [
      { id: "laundry", label: "Personal laundry — wash, dry, fold, put away", day: 4 },
      { id: "towels", label: "Towels & rags — wash & put away (with sibling)", day: 3 },
      { id: "duckcoop", label: "Clean duck coop / pen — bedding out, fresh in", day: 6 },
      { id: "bowls", label: "Dog water bowls — scrub & disinfect", day: 6 },
      { id: "yardhelp", label: "Help pick up yard before mowing", day: 6 },
      { id: "bedroomdeep", label: "SAT RESET — deep-clean own bedroom", day: 6 },
    ],
  },
  rooms: [
    { name: "Entry Way", set: "A", tasks: ["Shoes paired & racked", "Coats, bags, hats hung", "Clear & wipe console/table", "Wipe door, handle, switches", "Shake out / vacuum entry mat", "Carry stray items to their rooms"] },
    { name: "Kitchen", set: "A", tasks: ["Wipe counters & backsplash", "Clean stove top & range hood", "Wipe microwave in & out", "Wipe fronts of fridge, oven, dishwasher", "Scrub & shine sink, clear drain", "Put away clean dishes / appliances"] },
    { name: "Dining Room", set: "A", tasks: ["Clear the table completely", "Wipe table, then chairs", "Dust cabinets, light fixture", "Push in chairs, straighten"] },
    { name: "Front & Back Porch", set: "A", tasks: ["Sweep both porches & steps", "Knock down cobwebs", "Tidy & arrange furniture", "Clear clutter, shoes, toys", "Wipe rails & any tables"] },
    { name: "Living Room", set: "B", tasks: ["Put away everything (cups, blankets, toys)", "Fold blankets, straighten cushions", "Dust shelves, TV, electronics", "Wipe remotes & switches"] },
    { name: "Laundry Room", set: "B", tasks: ["Wipe tops of washer, dryer, shelves", "Clean lint trap, empty lint bin", "Tidy & wipe detergent area", "Put away clean items, sort hampers", "Empty trash"] },
    { name: "Bathroom", set: "B", tasks: ["Scrub toilet in & out", "Scrub & shine sink & faucet", "Wipe counter, tidy items", "Clean mirror", "Wipe tub/shower, clean glass", "Restock TP, soap, towels", "Empty trash, fresh liner"] },
  ],
};
const clone = (o) => JSON.parse(JSON.stringify(o));
function withChoreDefaults(c) {
  c = c || {};
  return {
    animals: c.animals || clone(DEFAULT_CHORES.animals),
    dishes: c.dishes || clone(DEFAULT_CHORES.dishes),
    tidy: c.tidy || clone(DEFAULT_CHORES.tidy),
    weekly: c.weekly || clone(DEFAULT_CHORES.weekly),
    rooms: c.rooms || clone(DEFAULT_CHORES.rooms),
  };
}
function choresOn(dateStr, data) {
  const hist = (data.choreHistory && data.choreHistory.length) ? data.choreHistory : [{ effective: "1970-01-01", chores: DEFAULT_CHORES }];
  let chosen = hist[0].chores;
  for (const v of hist) { if (v.effective <= dateStr) chosen = v.chores; else break; }
  return chosen;
}
const activeChores = (data) => {
  const hist = data.choreHistory || [];
  return hist.length ? hist[hist.length - 1].chores : DEFAULT_CHORES;
};

/* ---------- task generation (reads editable chores) ---------- */
function tasksFor(person, dateStr, settings, chores) {
  const d = parse(dateStr), wd = d.getDay(), even = d.getDate() % 2 === 0, out = [];
  const push = (group, id, label) => out.push({ group, id, label });
  (chores.animals[person] || []).forEach((l, i) => push("Animals", `an-${i}`, l));
  const dish = chores.dishes[person] || { even: "", odd: "" };
  push("Dishes", "dishes", even ? dish.even : dish.odd);
  const tidy = chores.tidy[person] || { bedroom: "", even: "", odd: "" };
  push("Tidy", "tidy-bed", tidy.bedroom);
  push("Tidy", "tidy-zone", even ? tidy.even : tidy.odd);
  (chores.weekly[person] || []).forEach((w) => {
    const due = w.day === "trash" ? settings.trashDay : w.day;
    if (wd === Number(due)) push("Weekly", `wk-${w.id}`, w.label);
  });
  if (wd === 6) {
    const mine = assignedSet(person, dateStr, settings);
    (chores.rooms || []).filter((r) => r.set === mine).forEach((r) =>
      (r.tasks || []).forEach((t, i) => push(`Reset · ${r.name}`, `rs-${r.name}-${i}`, t)));
  }
  return out.filter((t) => t.label && t.label.trim());
}
function setOwner(dateStr, settings) {
  const sat = mostRecentSat(parse(dateStr)), anchor = mostRecentSat(parse(settings.resetAnchor));
  const weeks = Math.round((sat - anchor) / (7 * 864e5)), flip = ((weeks % 2) + 2) % 2;
  return flip === 0 ? settings.setAStart : otherKid(settings.setAStart);
}
const assignedSet = (person, dateStr, settings) => (setOwner(dateStr, settings) === person ? "A" : "B");

/* ---------- allowance ---------- */
function periodInfo(todayStr, settings) {
  const pd0 = parse(settings.firstPayday), base = addDays(pd0, -14), today = parse(todayStr);
  const k = Math.max(0, Math.floor((today - base) / (14 * 864e5)));
  const start = addDays(base, 14 * k);
  return { start: iso(start), payday: iso(addDays(start, 14)) };
}
function dayClean(person, dateStr, data, settings) {
  if (parse(dateStr) < parse(settings.trackingStart)) return null;
  const tasks = tasksFor(person, dateStr, settings, choresOn(dateStr, data));
  if (tasks.length === 0) return null;
  if (data.reminders[dateStr] === true) {
    const ov = (data.overrides && data.overrides[dateStr]) || "none";
    const exempt = ov === "both" || ov === person;
    if (!exempt) return false;
  }
  const done = (data.completions[dateStr] && data.completions[dateStr][person]) || {};
  return tasks.every((t) => done[t.id]);
}
function computeAllowance(person, dateStr, data, settings) {
  const { start, payday } = periodInfo(dateStr, settings);
  const startD = parse(start), trackD = parse(settings.trackingStart), todayStr = iso(new Date()), todayD = parse(todayStr);
  const days = [];
  for (let i = 0; i < 14; i++) {
    const ds = iso(addDays(startD, i)), dd = parse(ds);
    const preStart = dd < trackD, past = dd <= todayD;
    let clean = !preStart && past ? dayClean(person, ds, data, settings) : null;
    let pending = false;
    // Today is still in progress: unfinished chores don't count as a missed day
    // (and so can't void the bonus). Only a logged, non-overridden reminder does.
    if (ds === todayStr && clean === false) {
      const reminded = data.reminders[ds] === true;
      const ov = (data.overrides && data.overrides[ds]) || "none";
      const exempt = ov === "both" || ov === person;
      if (!(reminded && !exempt)) { clean = null; pending = true; }
    }
    days.push({ ds, clean, preStart, future: !past && !preStart, pending });
  }
  const cleanDays = days.filter((x) => x.clean === true).length;
  const missed = days.filter((x) => x.clean === false).length;
  const earned = cleanDays * 2.5, bonusPossible = missed === 0;
  const periodComplete = todayD >= parse(payday);
  return { start, payday, days, cleanDays, missed, earned, bonusPossible, bonus: periodComplete && missed === 0 ? 15 : 0, projected: earned + (bonusPossible ? 15 : 0) };
}

const DEFAULTS = {
  firstPayday: "2026-06-18", trackingStart: "2026-06-06", resetAnchor: "2026-06-06",
  setAStart: "Lexi", trashDay: 1, pins: { parent: "1234", Lexi: "1111", Blake: "2222" },
};

/* ================= app ================= */
export default function App() {
  const [data, setData] = useState({ completions: {}, reminders: {}, overrides: {}, choreHistory: null, settings: null });
  const [loaded, setLoaded] = useState(false);
  const [auth, setAuth] = useState(null);

  const applyingRemote = useRef(false);
  useEffect(() => subscribe((remote) => {
    const b = remote || {};
    const settings0 = { ...DEFAULTS, ...(b.settings || {}), pins: { ...DEFAULTS.pins, ...((b.settings && b.settings.pins) || {}) } };
    let history = b.choreHistory;
    if (!history || !history.length) history = [{ effective: settings0.trackingStart, chores: withChoreDefaults(b.chores) }];
    history = history.map((v) => ({ effective: v.effective, chores: withChoreDefaults(v.chores) }));
    const d = {
      completions: b.completions || {},
      reminders: b.reminders || {},
      overrides: b.overrides || {},
      choreHistory: history,
      settings: settings0,
    };
    applyingRemote.current = true;
    setData(d); setLoaded(true);
  }), []);
  useEffect(() => {
    if (!loaded) return;
    if (applyingRemote.current) { applyingRemote.current = false; return; }
    save(data);
  }, [data, loaded]);

  const settings = data.settings || DEFAULTS;
  const toggle = useCallback((person, dateStr, id) => setData((prev) => {
    const c = { ...prev.completions }, day = { ...(c[dateStr] || {}) }, p = { ...(day[person] || {}) };
    p[id] = !p[id]; day[person] = p; c[dateStr] = day; return { ...prev, completions: c };
  }), []);
  const setReminder = useCallback((dateStr, val) => setData((prev) => ({ ...prev, reminders: { ...prev.reminders, [dateStr]: val } })), []);
  const setOverride = useCallback((dateStr, val) => setData((prev) => ({ ...prev, overrides: { ...prev.overrides, [dateStr]: val } })), []);
  const updateSettings = useCallback((patch) => setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } })), []);
  const saveChores = useCallback((effective, chores) => setData((prev) => {
    const hist = [...(prev.choreHistory || [])].filter((v) => v.effective !== effective);
    hist.push({ effective, chores });
    hist.sort((a, b) => (a.effective < b.effective ? -1 : 1));
    return { ...prev, choreHistory: hist };
  }), []);

  if (!loaded) return <div className="p-8 text-slate-500">Loading…</div>;
  if (!auth) return <Login pins={settings.pins} onAuth={setAuth} />;
  if (auth.role === "kid")
    return <KidView person={auth.person} data={data} settings={settings} toggle={toggle} onLogout={() => setAuth(null)} />;
  return <Manager data={data} settings={settings} toggle={toggle} setReminder={setReminder} setOverride={setOverride} updateSettings={updateSettings} saveChores={saveChores} onLogout={() => setAuth(null)} />;
}

/* ---------- login ---------- */
function Login({ pins, onAuth }) {
  const [entry, setEntry] = useState(""); const [err, setErr] = useState(false);
  const submit = (pin) => {
    if (pin === pins.parent) return onAuth({ role: "parent" });
    const kid = KIDS.find((k) => pins[k] === pin);
    if (kid) return onAuth({ role: "kid", person: kid });
    setErr(true); setEntry(""); setTimeout(() => setErr(false), 800);
  };
  const tap = (n) => { const e = (entry + n).slice(0, 4); setEntry(e); if (e.length === 4) submit(e); };
  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white px-6">
      <Lock size={28} className="mb-3 opacity-80" />
      <div className="font-semibold mb-1">Turner Chores</div>
      <div className="text-sm text-slate-400 mb-6">Enter your PIN</div>
      <div className={`flex gap-3 mb-8 ${err ? "animate-pulse" : ""}`}>
        {[0, 1, 2, 3].map((i) => (<div key={i} className={`w-4 h-4 rounded-full border ${err ? "border-red-400 bg-red-400" : entry.length > i ? "border-white bg-white" : "border-slate-600"}`} />))}
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (<button key={n} onClick={() => tap(n)} className="w-16 h-16 rounded-full bg-slate-800 text-2xl font-light active:bg-slate-700">{n}</button>))}
        <div />
        <button onClick={() => tap(0)} className="w-16 h-16 rounded-full bg-slate-800 text-2xl font-light active:bg-slate-700">0</button>
        <button onClick={() => setEntry(entry.slice(0, -1))} className="w-16 h-16 rounded-full flex items-center justify-center active:bg-slate-800"><Delete size={22} /></button>
      </div>
      {err && <div className="text-red-400 text-sm mt-6">Wrong PIN</div>}
    </div>
  );
}

/* ---------- shared checklist ---------- */
function Checklist({ person, dateStr, data, settings, onToggle, readOnly }) {
  const tasks = useMemo(() => tasksFor(person, dateStr, settings, choresOn(dateStr, data)), [person, dateStr, settings, data]);
  const done = (data.completions[dateStr] && data.completions[dateStr][person]) || {};
  const col = C[PEOPLE[person].color]; const groups = {};
  tasks.forEach((t) => { (groups[t.group] = groups[t.group] || []).push(t); });
  return (
    <div className="space-y-4">
      {Object.entries(groups).map(([group, items]) => (
        <div key={group}>
          <div className={`text-xs font-semibold uppercase tracking-wide ${col.text} mb-1.5`}>{group}</div>
          <div className="bg-white rounded-xl divide-y divide-slate-100 shadow-sm">
            {items.map((t) => {
              const checked = !!done[t.id];
              return (
                <button key={t.id} disabled={readOnly} onClick={() => onToggle(person, dateStr, t.id)} className={`w-full flex items-start gap-3 text-left px-3 py-3 ${readOnly ? "" : "active:bg-slate-50"}`}>
                  <span className={`mt-0.5 shrink-0 w-5 h-5 rounded-md border flex items-center justify-center ${checked ? `${col.bar} border-transparent` : "border-slate-300"}`}>{checked && <Check size={14} className="text-white" />}</span>
                  <span className={`text-sm ${checked ? "line-through text-slate-400" : "text-slate-700"}`}>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function AllowanceCard({ person, dateStr, data, settings }) {
  const a = useMemo(() => computeAllowance(person, dateStr, data, settings), [person, dateStr, data, settings]);
  const col = C[PEOPLE[person].color];
  return (
    <div className="bg-white rounded-xl shadow-sm p-4">
      <div className="flex items-center gap-2 mb-3"><DollarSign size={16} className={col.text} /><span className="font-semibold text-sm">Payday {short(a.payday)}</span></div>
      <div className="flex gap-4 mb-3">
        <Stat label="Clean days" value={`${a.cleanDays}`} />
        <Stat label="Earned" value={`$${a.earned.toFixed(2)}`} />
        <Stat label={a.bonusPossible ? "Bonus on track" : "Bonus lost"} value={a.bonusPossible ? "+$15" : "$0"} good={a.bonusPossible} />
      </div>
      <div className="flex gap-1 mb-2">
        {a.days.map((x, i) => (<div key={i} title={x.ds} className={`flex-1 h-6 rounded ${x.preStart ? "bg-slate-100 opacity-40" : x.future || x.pending ? "bg-slate-100" : x.clean ? "bg-green-500" : "bg-red-300"}`} />))}
      </div>
      <div className="text-xs text-slate-500">Projected: <span className="font-semibold text-slate-700">${a.projected.toFixed(2)}</span>{a.missed > 0 && <span className="text-red-500"> · {a.missed} day{a.missed > 1 ? "s" : ""} lost</span>}</div>
    </div>
  );
}
const Stat = ({ label, value, good }) => (
  <div className="flex-1"><div className="text-xs text-slate-400">{label}</div><div className={`text-lg font-semibold ${good === false ? "text-red-500" : good === true ? "text-green-600" : "text-slate-800"}`}>{value}</div></div>
);

/* ---------- kid view ---------- */
function KidView({ person, data, settings, toggle, onLogout }) {
  const dateStr = iso(new Date());
  const d = parse(dateStr), even = d.getDate() % 2 === 0;
  const col = C[PEOPLE[person].color];
  const tasks = tasksFor(person, dateStr, settings, choresOn(dateStr, data));
  const done = (data.completions[dateStr] && data.completions[dateStr][person]) || {};
  const doneN = tasks.filter((t) => done[t.id]).length;
  const reminded = data.reminders[dateStr] === true;
  const override = (data.overrides && data.overrides[dateStr]) || "none";
  const exempt = override === "both" || override === person;
  const allDone = tasks.length > 0 && doneN === tasks.length;
  return (
    <div className="min-h-screen bg-slate-100">
      <div className="max-w-md mx-auto pb-24">
        <div className={`${col.bar} text-white px-4 pt-5 pb-4 flex items-center justify-between`}>
          <div><div className="font-semibold text-lg">Hi {person}</div><div className="text-xs text-white/80">{fmt(d)} · {even ? "Even date" : "Odd date"}</div></div>
          <button onClick={onLogout} className="p-2 rounded-lg hover:bg-white/20"><LogOut size={18} /></button>
        </div>
        {reminded && !exempt && (<div className="bg-red-100 text-red-800 text-sm px-4 py-2.5 flex items-center gap-2"><AlertTriangle size={15} /> A reminder was logged today — it doesn't count for either of you.</div>)}
        {reminded && exempt && (<div className="bg-green-100 text-green-800 text-sm px-4 py-2.5 flex items-center gap-2"><Check size={15} /> A reminder was logged, but you're still credited for today.</div>)}
        <div className="px-4 py-3 bg-white border-b">
          <div className="flex justify-between text-xs text-slate-500 mb-1"><span>{doneN} / {tasks.length} done</span><span>{allDone ? (reminded && !exempt ? "Done, but reminded" : "All done! 🎉") : ""}</span></div>
          <div className="h-2 rounded-full bg-slate-200 overflow-hidden"><div className={`h-full ${col.bar} transition-all`} style={{ width: `${tasks.length ? (doneN / tasks.length) * 100 : 0}%` }} /></div>
        </div>
        <div className="px-4 py-3 space-y-4">
          <Checklist person={person} dateStr={dateStr} data={data} settings={settings} onToggle={toggle} />
          {d.getDay() === 6 && (<div className="text-xs text-slate-500 px-1">This week you have <span className="font-semibold">Set {assignedSet(person, dateStr, settings)}</span> for the Saturday reset.</div>)}
          <AllowanceCard person={person} dateStr={dateStr} data={data} settings={settings} />
          <p className="text-center text-xs text-slate-400">Both of you have to finish with no reminders for the day to count.</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- manager portal ---------- */
function Manager({ data, settings, toggle, setReminder, setOverride, updateSettings, saveChores, onLogout }) {
  const [dateStr, setDateStr] = useState(iso(new Date()));
  const [open, setOpen] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const d = parse(dateStr), even = d.getDate() % 2 === 0, isToday = dateStr === iso(new Date());
  const reminded = data.reminders[dateStr] === true;
  const override = (data.overrides && data.overrides[dateStr]) || "none";
  return (
    <div className="min-h-screen bg-slate-100">
      <div className="max-w-md mx-auto pb-24">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 pt-5 pb-4 flex items-center justify-between">
          <div className="font-semibold">Manager Portal</div>
          <div className="flex gap-1">
            <button onClick={() => setShowEditor(true)} className="p-2 rounded-lg hover:bg-white/20"><Pencil size={18} /></button>
            <button onClick={() => setShowSettings(true)} className="p-2 rounded-lg hover:bg-white/20"><Settings size={18} /></button>
            <button onClick={onLogout} className="p-2 rounded-lg hover:bg-white/20"><LogOut size={18} /></button>
          </div>
        </div>
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b">
          <button onClick={() => setDateStr(iso(addDays(d, -1)))} className="p-2 rounded-lg hover:bg-slate-100"><ChevronLeft size={18} /></button>
          <div className="text-center"><div className="font-semibold">{fmt(d)}</div><div className="text-xs text-slate-500">{even ? "Even date" : "Odd date"}{isToday ? " · Today" : ""}{!isToday && <button onClick={() => setDateStr(iso(new Date()))} className="ml-2 text-blue-600 underline">today</button>}</div></div>
          <button onClick={() => setDateStr(iso(addDays(d, 1)))} className="p-2 rounded-lg hover:bg-slate-100"><ChevronRight size={18} /></button>
        </div>
        <div className="px-4 py-3">
          <div className={`rounded-xl p-4 ${reminded ? "bg-red-50 border border-red-200" : "bg-white shadow-sm"}`}>
            <div className="flex items-center justify-between">
              <div><div className="font-semibold text-sm">Did you have to remind?</div><div className="text-xs text-slate-500 mt-0.5">One reminder voids the day for <span className="font-medium">both</span> kids.</div></div>
              <button onClick={() => setReminder(dateStr, !reminded)} className={`px-3 py-2 rounded-lg text-sm font-medium ${reminded ? "bg-red-600 text-white" : "bg-slate-800 text-white"}`}>{reminded ? "Reminder logged" : "Log reminder"}</button>
            </div>
            {reminded && (
              <div className="mt-3 pt-3 border-t border-red-200">
                <div className="text-xs font-medium text-slate-600 mb-1.5">Override (rare) — still credit a kid who held up their end</div>
                <div className="flex gap-1.5">
                  {[["none", "Both lose"], ["Lexi", "Credit Lexi"], ["Blake", "Credit Blake"], ["both", "Credit both"]].map(([val, label]) => (
                    <button key={val} onClick={() => setOverride(dateStr, val)} className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium border ${override === val ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-300"}`}>{label}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="px-4 space-y-3">
          {KIDS.map((person) => {
            const col = C[PEOPLE[person].color];
            const tasks = tasksFor(person, dateStr, settings, choresOn(dateStr, data));
            const done = (data.completions[dateStr] && data.completions[dateStr][person]) || {};
            const doneN = tasks.filter((t) => done[t.id]).length;
            const a = computeAllowance(person, dateStr, data, settings);
            const isOpen = open === person;
            return (
              <div key={person} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <button onClick={() => setOpen(isOpen ? null : person)} className="w-full flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${col.bar}`} /><span className="font-semibold">{person}</span><span className="text-xs text-slate-400">· {PEOPLE[person].role}</span></div>
                  <div className="flex items-center gap-3 text-sm"><span className="text-slate-500">{doneN}/{tasks.length}</span><span className={`font-medium ${a.bonusPossible ? "text-green-600" : "text-red-500"}`}>${a.earned.toFixed(2)}</span><ChevronRight size={16} className={`text-slate-400 ${isOpen ? "rotate-90" : ""}`} /></div>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 space-y-4 border-t pt-3">
                    <Checklist person={person} dateStr={dateStr} data={data} settings={settings} onToggle={toggle} />
                    {d.getDay() === 6 && <div className="text-xs text-slate-500">Set {assignedSet(person, dateStr, settings)} this week.</div>}
                    <AllowanceCard person={person} dateStr={dateStr} data={data} settings={settings} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {showSettings && <SettingsModal settings={settings} update={updateSettings} onClose={() => setShowSettings(false)} />}
      {showEditor && <ChoreEditor activeChores={activeChores(data)} onSave={saveChores} onClose={() => setShowEditor(false)} />}
    </div>
  );
}

/* ---------- chore editor ---------- */
function ChoreEditor({ activeChores, onSave, onClose }) {
  const [w, setW] = useState(() => withChoreDefaults(clone(activeChores)));
  const [person, setPerson] = useState("Lexi");
  const [effective, setEffective] = useState(() => iso(new Date()));
  const upd = (fn) => setW((prev) => { const n = clone(prev); fn(n); return n; });
  const dayOpts = [["0", "Sun"], ["1", "Mon"], ["2", "Tue"], ["3", "Wed"], ["4", "Thu"], ["5", "Fri"], ["6", "Sat"], ["trash", "Trash day"]];
  const save = () => { onSave(effective, w); onClose(); };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50" onClick={onClose}>
      <div className="bg-slate-50 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b bg-white rounded-t-2xl">
          <div className="font-semibold">Edit Chores</div>
          <div className="flex items-center gap-2">
            <button onClick={save} className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-medium">Save</button>
            <button onClick={onClose}><X size={18} /></button>
          </div>
        </div>

        <div className="overflow-y-auto px-4 py-4 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-3">
            <div className="text-xs font-medium text-slate-600 mb-1">Apply these changes starting</div>
            <input type="date" value={effective} onChange={(e) => setEffective(e.target.value)} className="border rounded-lg px-2 py-1 text-sm w-full" />
            <div className="text-xs text-slate-400 mt-1">Days before this date keep the old chore list. Default is today.</div>
          </div>
          {/* per-kid toggle */}
          <div className="flex gap-2">
            {KIDS.map((p) => (<button key={p} onClick={() => setPerson(p)} className={`px-3 py-1.5 rounded-full text-sm font-medium ${person === p ? `${C[PEOPLE[p].color].bar} text-white` : "bg-white border border-slate-300 text-slate-600"}`}>{p}</button>))}
          </div>

          <EditSection title={`${person} · Daily animals`}>
            {w.animals[person].map((val, i) => (
              <Row key={i} value={val} onChange={(v) => upd((n) => (n.animals[person][i] = v))} onDelete={() => upd((n) => n.animals[person].splice(i, 1))} />
            ))}
            <AddBtn onClick={() => upd((n) => n.animals[person].push("New chore"))} />
          </EditSection>

          <EditSection title={`${person} · Dishes`}>
            <Labeled label="Even date"><Inp value={w.dishes[person].even} onChange={(v) => upd((n) => (n.dishes[person].even = v))} /></Labeled>
            <Labeled label="Odd date"><Inp value={w.dishes[person].odd} onChange={(v) => upd((n) => (n.dishes[person].odd = v))} /></Labeled>
          </EditSection>

          <EditSection title={`${person} · Tidy`}>
            <Labeled label="Bedroom (daily)"><Inp value={w.tidy[person].bedroom} onChange={(v) => upd((n) => (n.tidy[person].bedroom = v))} /></Labeled>
            <Labeled label="Even date zone"><Inp value={w.tidy[person].even} onChange={(v) => upd((n) => (n.tidy[person].even = v))} /></Labeled>
            <Labeled label="Odd date zone"><Inp value={w.tidy[person].odd} onChange={(v) => upd((n) => (n.tidy[person].odd = v))} /></Labeled>
          </EditSection>

          <EditSection title={`${person} · Weekly`}>
            {w.weekly[person].map((wk, i) => (
              <div key={wk.id} className="flex gap-2 items-center">
                <input value={wk.label} onChange={(e) => upd((n) => (n.weekly[person][i].label = e.target.value))} className="flex-1 border rounded-lg px-2 py-1.5 text-sm" />
                <select value={String(wk.day)} onChange={(e) => upd((n) => (n.weekly[person][i].day = e.target.value === "trash" ? "trash" : Number(e.target.value)))} className="border rounded-lg px-1 py-1.5 text-sm">
                  {dayOpts.map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
                </select>
                <button onClick={() => upd((n) => n.weekly[person].splice(i, 1))} className="text-slate-400 hover:text-red-500"><Trash2 size={16} /></button>
              </div>
            ))}
            <AddBtn onClick={() => upd((n) => n.weekly[person].push({ id: "c" + Date.now(), label: "New weekly chore", day: 6 }))} />
          </EditSection>

          <EditSection title="Saturday reset rooms (shared)">
            {w.rooms.map((room, ri) => (
              <div key={ri} className="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
                <div className="flex gap-2 items-center">
                  <input value={room.name} onChange={(e) => upd((n) => (n.rooms[ri].name = e.target.value))} className="flex-1 border rounded-lg px-2 py-1.5 text-sm font-medium" />
                  <div className="flex rounded-lg overflow-hidden border border-slate-300">
                    {["A", "B"].map((s) => (<button key={s} onClick={() => upd((n) => (n.rooms[ri].set = s))} className={`px-2.5 py-1.5 text-xs font-medium ${room.set === s ? "bg-slate-800 text-white" : "bg-white text-slate-500"}`}>Set {s}</button>))}
                  </div>
                  <button onClick={() => upd((n) => n.rooms.splice(ri, 1))} className="text-slate-400 hover:text-red-500"><Trash2 size={16} /></button>
                </div>
                {room.tasks.map((t, ti) => (
                  <Row key={ti} value={t} onChange={(v) => upd((n) => (n.rooms[ri].tasks[ti] = v))} onDelete={() => upd((n) => n.rooms[ri].tasks.splice(ti, 1))} small />
                ))}
                <AddBtn label="Add task" onClick={() => upd((n) => n.rooms[ri].tasks.push("New task"))} />
              </div>
            ))}
            <AddBtn label="Add room" onClick={() => upd((n) => n.rooms.push({ name: "New Room", set: "A", tasks: ["New task"] }))} />
          </EditSection>

          <p className="text-xs text-slate-400 pb-2">Saved as a version effective from the date above. Every day is scored against the chore list in effect on that day, so past days stay exactly as they were.</p>
        </div>
      </div>
    </div>
  );
}
const EditSection = ({ title, children }) => (
  <div><div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">{title}</div><div className="space-y-2">{children}</div></div>
);
const Row = ({ value, onChange, onDelete, small }) => (
  <div className="flex gap-2 items-center">
    <input value={value} onChange={(e) => onChange(e.target.value)} className={`flex-1 border rounded-lg px-2 py-1.5 ${small ? "text-xs" : "text-sm"}`} />
    <button onClick={onDelete} className="text-slate-400 hover:text-red-500"><Trash2 size={small ? 14 : 16} /></button>
  </div>
);
const Inp = ({ value, onChange }) => (<input value={value} onChange={(e) => onChange(e.target.value)} className="w-full border rounded-lg px-2 py-1.5 text-sm" />);
const Labeled = ({ label, children }) => (<div><div className="text-xs text-slate-500 mb-1">{label}</div>{children}</div>);
const AddBtn = ({ onClick, label = "Add" }) => (
  <button onClick={onClick} className="flex items-center gap-1 text-sm text-blue-600 font-medium"><Plus size={15} /> {label}</button>
);

/* ---------- settings ---------- */
function SettingsModal({ settings, update, onClose }) {
  const setPin = (who, v) => update({ pins: { ...settings.pins, [who]: v.replace(/\D/g, "").slice(0, 4) } });
  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><div className="font-semibold">Settings</div><button onClick={onClose}><X size={18} /></button></div>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Parent PIN"><PinInput value={settings.pins.parent} onChange={(v) => setPin("parent", v)} /></Field>
          <Field label="Lexi PIN"><PinInput value={settings.pins.Lexi} onChange={(v) => setPin("Lexi", v)} /></Field>
          <Field label="Blake PIN"><PinInput value={settings.pins.Blake} onChange={(v) => setPin("Blake", v)} /></Field>
        </div>
        <Field label="First payday"><input type="date" value={settings.firstPayday} onChange={(e) => update({ firstPayday: e.target.value })} className="border rounded-lg px-2 py-1 text-sm w-full" /></Field>
        <Field label="Tracking start (ignore days before this)"><input type="date" value={settings.trackingStart} onChange={(e) => update({ trackingStart: e.target.value })} className="border rounded-lg px-2 py-1 text-sm w-full" /></Field>
        <Field label="Saturday-reset anchor"><input type="date" value={settings.resetAnchor} onChange={(e) => update({ resetAnchor: e.target.value })} className="border rounded-lg px-2 py-1 text-sm w-full" /></Field>
        <Field label="Who has Set A on the anchor week"><select value={settings.setAStart} onChange={(e) => update({ setAStart: e.target.value })} className="border rounded-lg px-2 py-1 text-sm w-full"><option>Lexi</option><option>Blake</option></select></Field>
        <Field label="Trash / recycling day"><select value={settings.trashDay} onChange={(e) => update({ trashDay: Number(e.target.value) })} className="border rounded-lg px-2 py-1 text-sm w-full">{WD.map((wd, i) => <option key={i} value={i}>{wd}</option>)}</select></Field>
        <p className="text-xs text-slate-400">Data is shared across every device that opens this app. PINs here are a soft gate, not bank-grade security.</p>
      </div>
    </div>
  );
}
const PinInput = ({ value, onChange }) => (<input inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} className="border rounded-lg px-2 py-1 text-sm w-full text-center tracking-widest" />);
const Field = ({ label, children }) => (<label className="block"><div className="text-xs font-medium text-slate-600 mb-1">{label}</div>{children}</label>);
