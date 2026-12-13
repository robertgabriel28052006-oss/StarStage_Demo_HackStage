// Organizer talent budget and contracted lineup. Kept in event.talent, apart from event.acts:
// only acts linked by actId (MIRA) live in the StarStage portfolio, and their slot is read from
// and written to the act's own Set Time, so Manager and Artist schedules stay in sync.
export const tiers = ["Internațional", "Local"];
export const contractOptions = [30, 45, 50, 60, 75, 90];
export const defaultStages = ["Mainstage", "Second Stage"];

const money = new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 0 });
export const eur = (n) => money.format(Math.round(n || 0)) + " €";
const pad = (n) => String(n).padStart(2, "0");
export const clock = (n) => `${pad(Math.floor(n / 60) % 24)}:${pad(n % 60)}${n >= 1440 ? " (+1)" : ""}`;
export const clockInput = (n) => `${pad(Math.floor(n / 60) % 24)}:${pad(n % 60)}`;
// Festival night: times before 06:00 belong to the next calendar day.
export function parseClock(text) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(text || "").trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const n = +m[1] * 60 + +m[2];
  return n < 360 ? n + 1440 : n;
}

const showCall = (act) => act?.calls.find((c) => c.show);
const actStage = (act) => act.stage || act.calls.find((c) => /stage|scen/i.test(c.note || ""))?.note || "";

export function resolveLineup(talent, acts) {
  return (talent?.lineup || []).map((row) => {
    const act = row.actId ? acts.find((x) => x.id === row.actId) : null;
    if (row.actId) {
      const call = showCall(act);
      // A portfolio act's fee is its finance gross: one value for Organizer, Manager, Artist and monday.com.
      return { ...row, name: act?.name || row.name, fee: act?.settlement?.gross ?? row.fee, linked: true, slot: call ? { stage: actStage(act) || defaultStages[0], at: call.at, length: call.length } : null };
    }
    return { ...row, linked: false, slot: row.stage && Number.isFinite(row.at) && row.length > 0 ? { stage: row.stage, at: row.at, length: row.length } : null };
  });
}

// Conflicts only exist on one stage: "Mainstage" and " mainstage" are the same stage, Second Stage never collides with it.
export const sameStage = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
// Half-open intervals: a set ending at 20:00 and one starting at 20:00 do not overlap.
export const overlaps = (x, y) => sameStage(x.stage, y.stage) && x.at < y.at + y.length && y.at < x.at + x.length;
// The minutes two same-stage slots share, e.g. 19:30–19:50.
const sharedWindow = (x, y) => ({ at: Math.max(x.at, y.at), end: Math.min(x.at + x.length, y.at + y.length) });

export function lineupIssues(rows) {
  const issues = {};
  for (const row of rows) {
    const over = row.slot ? row.slot.length - row.contractMaxMinutes : 0;
    const clashes = row.slot ? rows.filter((o) => o.id !== row.id && o.slot && overlaps(row.slot, o.slot)).map((o) => ({ id: o.id, name: o.name, stage: row.slot.stage, ...sharedWindow(row.slot, o.slot) })).toSorted((x, y) => x.at - y.at) : [];
    issues[row.id] = { over: over > 0 ? over : 0, clash: clashes.map((c) => c.name), clashes };
  }
  return issues;
}

// Every overlapping pair once, per stage: the honest count of schedule conflicts.
export function stageConflicts(rows) {
  const slotted = rows.filter((r) => r.slot), pairs = [];
  for (let i = 0; i < slotted.length; i++) for (let j = i + 1; j < slotted.length; j++) {
    const [x, y] = [slotted[i], slotted[j]];
    if (overlaps(x.slot, y.slot)) pairs.push({ stage: x.slot.stage, a: x.name, b: y.name, ids: [x.id, y.id], ...sharedWindow(x.slot, y.slot) });
  }
  return pairs;
}

// The artist budget envelope is owned by Finance (event.ledger.artistBudget); the lineup only spends it.
export const artistBudget = (ev) => Number(ev.ledger?.artistBudget) || 0;
export function budgetOf(ev, rows = resolveLineup(ev.talent, ev.acts)) {
  const spend = (tier) => rows.filter((r) => r.tier === tier).reduce((sum, r) => sum + (Number(r.fee) || 0), 0);
  const international = spend("Internațional"), local = spend("Local"), budget = artistBudget(ev);
  return { budget, international, local, total: international + local, remaining: budget - international - local };
}
// Every lineup act has a rider list; portfolio acts (MIRA) keep theirs on the act itself.
export function upgradeLineupRiders(ev) {
  for (const r of ev.talent?.lineup || []) if (!r.actId && !Array.isArray(r.riders)) r.riders = seedLineupRiders(r);
}
// One-time move of the old lineup-owned budget into Finance.
export function moveBudgetToFinance(ev) {
  if (!ev.talent || !("budget" in ev.talent)) return;
  ev.ledger ??= { initial: 0, income: 0, items: [] };
  ev.ledger.artistBudget ??= ev.talent.budget;
  delete ev.talent.budget;
}

// Writes a slot on the cloned event: linked acts move their Set Time and Run of Show cues.
export function writeSlot(ev, rowId, slot) {
  const row = ev.talent.lineup.find((r) => r.id === rowId);
  if (!row) return;
  if (!row.actId) {
    Object.assign(row, slot ? { stage: slot.stage, at: slot.at, length: slot.length } : { stage: "", at: null, length: null });
    return;
  }
  const act = ev.acts.find((x) => x.id === row.actId);
  const call = showCall(act);
  if (!call || !slot) return;
  call.at = slot.at;
  call.length = slot.length;
  if (/^\d+ min$/.test(call.note || "")) call.note = slot.length + " min";
  act.stage = slot.stage;
  for (const cue of ev.rundown?.cues || []) {
    // A new slot is a new plan: drop the live-shift baseline so it is not read as a delay.
    delete cue.planned;
    if (cue.id === "show-" + call.id) Object.assign(cue, { at: slot.at * 60, duration: slot.length * 60 });
    if (cue.id === "standby-" + call.id) cue.at = Math.max(0, slot.at * 60 - 300);
  }
}

// Riders sent by the other lineup acts' own managers (outside StarStage): the organizer only reads and checks them off.
const T = "Stage", S = "Audio", H = "Hospitality", L = "Logistics";
const riderSeed = {
  "talent-nova": [[S, "2 × Shure Axient Digital cu capsulă SM58 + 1 rezervă", "Ready on Stage"], [S, "Monitorizare in-ear stereo, 4 mixuri separate", "Confirmed"], [S, "Consolă FOH DiGiCo SD12 sau echivalent", "Confirmed"], [T, "Riser DJ 3 × 2 m, 60 cm, fustă neagră", "Requested"], [H, "Cabină privată pentru 8 persoane, oglindă și cuier", "Ready in Green Room"], [H, "12 × apă plată, 6 × apă minerală, la temperatura camerei", "Requested"], [L, "Transfer aeroport OTP → hotel, Mercedes V-Class", "Confirmed"]],
  "talent-velvet": [[T, "Backline: set tobe Gretsch, 2 × amplificator Fender Twin", "Confirmed"], [T, "Riser tobe 2 × 2 m, 40 cm", "Requested"], [S, "6 × monitoare wedge pe 4 mixuri", "Requested"], [S, "2 × DI box activ pentru clape", "Requested"], [H, "Cină caldă pentru 6 persoane după soundcheck", "Requested"], [L, "Parcare pentru 1 van de echipament lângă rampa de încărcare", "Confirmed"]],
  "talent-sora": [[S, "1 × microfon wireless Shure Beta 58A", "Ready on Stage"], [S, "1 mix in-ear pentru voce", "Confirmed"], [H, "Ceai cald cu miere și lămâie", "Requested"], [H, "4 × prosoape negre pentru scenă", "Requested"]],
  "talent-solenne": [[S, "Consolă de monitor dedicată și inginer local", "Requested"], [T, "Ecran LED în spatele scenei, input HDMI la DJ booth", "Requested"], [H, "Cabină pentru 4 persoane, fructe proaspete", "Requested"], [L, "2 camere de hotel, 2 nopți", "Confirmed"]],
  "talent-atlas": [[S, "2 × CDJ-3000 + DJM-A9 conectate în rețea", "Confirmed"], [T, "DJ booth la 110 cm, fără vibrații", "Requested"], [H, "1 sticlă de vodka premium, gheață, 6 × Red Bull", "Requested"]],
};
export function seedLineupRiders(row) {
  return (riderSeed[row.id] || []).map(([category, name, status], i) => ({ id: `${row.id}-rider-${i}`, name, category, tech: category === T || category === S, status, notes: "", location: "", heading: "" }));
}
const row = (id, name, tier, fee, contractMaxMinutes, stage, at, length) => ({ id, name, tier, fee, contractMaxMinutes, stage, at, length, riders: seedLineupRiders({ id }) });
export function seedTalent(index, mira) {
  const linked = mira ? [{ id: "talent-mira", actId: mira.id, name: mira.name, tier: "Local", fee: mira.settlement?.gross || 3200, contractMaxMinutes: 60 }] : [];
  if (index === 1) return {
    budget: 1200000,
    lineup: [
      row("talent-solenne", "SOLENNE", "Internațional", 450000, 60, "Mainstage", 1260, 60),
      row("talent-atlas", "ATLAS NOIR", "Internațional", 380000, 75, "Mainstage", 1425, 75),
      ...linked,
      row("talent-coastline", "Coastline Collective", "Local", 22000, 50, "Harbour Stage", 1200, 50),
      row("talent-ioana", "Ioana Dima", "Local", 15000, 45, "Harbour Stage", 1290, 45),
    ],
  };
  return {
    budget: 2000000,
    lineup: [
      row("talent-nova", "NOVA RAY", "Internațional", 780000, 75, "Mainstage", 1380, 75),
      row("talent-velvet", "THE VELVET HOURS", "Internațional", 520000, 60, "Mainstage", 1215, 60),
      row("talent-kairo", "KAIRO", "Internațional", 340000, 60, "Second Stage", 1320, 70),
      ...linked,
      // Demo conflict: SORA (18:30–19:20) overlaps Delta Nouă (18:00–18:45) on Mainstage, to show conflict handling.
      row("talent-sora", "SORA", "Local", 25000, 50, "Mainstage", 1110, 50),
      row("talent-andrei", "Andrei Vlase", "Local", 18000, 45, "Second Stage", 1200, 45),
      row("talent-delta", "Delta Nouă", "Local", 12000, 45, "Mainstage", 1080, 45),
    ],
  };
}
