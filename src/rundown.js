export const DAY_SECONDS = 86400;
export const cueColors = ["#9b9fa8", "#d6b768", "#8e9196", "#b49172", "#7d8087", "#a39a8a"];
const legacyCueColors = { "#7d96b7": "#9b9fa8", "#8d80b3": "#d6b768", "#659a8f": "#8e9196", "#b585a0": "#b49172", "#8394a6": "#7d8087", "#719fab": "#a39a8a", "#8fa1b6": "#9b9fa8" };
// Maps a stored color onto the Star palette: known legacy tones by table, any green hue to graphite.
export function starColor(hex, legacy = legacyCueColors) {
  const key = String(hex || "").toLowerCase();
  if (legacy[key]) return legacy[key];
  if (!/^#[0-9a-f]{6}$/.test(key)) return hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(key.slice(i, i + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max - min < 16) return hex;
  const hue = max === r ? (((g - b) / (max - min)) % 6) * 60 : max === g ? ((b - r) / (max - min) + 2) * 60 : ((r - g) / (max - min) + 4) * 60;
  const h = (hue + 360) % 360;
  return h >= 70 && h < 175 ? "#8e9196" : hex;
}
export const technicalColumns = [
  { id: "audio", name: "Audio", visible: true },
  { id: "lights", name: "Lumini", visible: true },
  { id: "video", name: "Video / ecrane", visible: false },
];
const pad = (n) => String(n).padStart(2, "0");
export function contrastForColor(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "#111215";
  const luminance = (color) => {
    const rgb = [1,3,5].map((i) => parseInt(color.slice(i,i+2),16) / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  };
  const value = luminance(hex);
  const dark = luminance("#111215");
  return (1.05 / (value + .05)) > ((Math.max(value,dark) + .05) / (Math.min(value,dark) + .05)) ? "#ffffff" : "#111215";
}
export function clockInput(seconds) {
  const n = ((Math.round(seconds) % DAY_SECONDS) + DAY_SECONDS) % DAY_SECONDS;
  return `${pad(Math.floor(n / 3600))}:${pad(Math.floor(n / 60) % 60)}:${pad(n % 60)}`;
}
export function clockLabel(seconds) {
  const day = Math.floor(seconds / DAY_SECONDS);
  return `${clockInput(seconds)}${day ? ` (${day > 0 ? "+" : ""}${day} zi)` : ""}`;
}
export function parseClock(text) {
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(text)) return NaN;
  const [h, m, s = 0] = text.split(":").map(Number);
  return h < 24 && m < 60 && s < 60 ? h * 3600 + m * 60 + s : NaN;
}
export function durationLabel(seconds) {
  const value = Math.abs(Math.round(seconds));
  return `${seconds < 0 ? "−" : ""}${pad(Math.floor(value / 3600))}:${pad(Math.floor(value / 60) % 60)}:${pad(value % 60)}`;
}
export function resolveRundown(rundown) {
  let end = rundown.start;
  return rundown.cues.map((cue, index) => {
    const start = cue.timing === "fixed" ? cue.at : end;
    const gap = start - end;
    const row = { ...cue, number: index + 1, start, end: start + cue.duration, gap };
    end = row.end;
    return row;
  });
}
// `planned` is the start a cue had before a live shift (+10/+15 min); start − planned is its delay.
// Editing the plan (times, order, lineup slot, start of the rundown) defines a new plan, so the old
// baseline must go: kept, it turns every later plan change into a false delay (e.g. "+370 min").
export function replan(rundown) {
  return { ...rundown, cues: rundown.cues.map(({ planned: _planned, ...cue }) => cue) };
}
// Minutes a cue runs behind its pre-shift plan; 0 when it was never shifted or has finished.
export function delayMinutes(row) {
  return row.planned != null && row.status !== "done" ? Math.round((row.start - row.planned) / 60) : 0;
}
export function moveCue(rundown, id, direction) {
  const cues = [...rundown.cues];
  const from = cues.findIndex((cue) => cue.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= cues.length) return rundown;
  [cues[from], cues[to]] = [cues[to], cues[from]];
  return { ...rundown, cues };
}
export function createRundown(event) {
  const shows = event.acts.flatMap((act) => act.calls.filter((c) => c.show).map((call) => ({ act, call }))).sort((a, b) => a.call.at - b.call.at);
  const cues = [];
  const add = (id, title, type, at, duration, artistId, color, notes = "", role = "Stage Manager", owner = "", status = "draft") => cues.push({
    id, title, type, timing: at == null ? "linked" : "fixed", at: at ?? 0, duration,
    artistId, color, owner, role, status, notes,
    cells: { audio: "De confirmat", lights: "De confirmat", video: "" },
  });
  // Pre-show frame: linked cues that land exactly on the first artist's standby.
  const preShow = [
    ["doors", "Deschidere porți și muzică ambient", "Doors", 1800, "House lights 65% warm white. LED wall: loop sponsori v3. Playlist ambient la −18 LUFS.", "Production Manager", "Raluca Ionescu", "ready"],
    ["linecheck", "Line check final departamente", "Pregătire", 600, "Toate canalele scenă verificate pe intercom canal 1. Monitor engineer confirmă mixurile IEM.", "Audio Engineer", "Mihai Dobre", "ready"],
    ["safety", "Anunț siguranță RO/EN", "Anunț", 120, "VOG #1 (RO/EN). Ambient −12 dB pe durata anunțului. Ieșirile de urgență luminate.", "Stage Manager", "", "ready"],
    ["intro", "Video intro eveniment", "Video", 90, "House lights 0% (fade 3s). Resolume deck A, clip 01 (ProRes 4K + stem stereo).", "Video Director", "Andrei Stan", "ready"],
    ["mc", "MC: deschidere și sponsori", "Anunț", 300, "Mic 1 handheld HOT. Followspot 1 centru scenă. Lower third: „Elena Radu, MC”.", "Showcaller", "", "draft"],
  ];
  const preTotal = preShow.reduce((sum, cue) => sum + cue[3], 0);
  if (shows.length) preShow.forEach(([id, title, type, duration, notes, role, owner, status]) => add(`pre-${id}`, title, type, null, duration, "", cueColors[3], notes, role, owner, status));
  shows.forEach(({ act, call }, index) => {
    const at = call.at * 60;
    add(`standby-${call.id}`, `Standby · ${act.name}`, "Pregătire", Math.max(0, at - 300), 300, act.id, cueColors[0], "Confirmă artistul la scenă și departamentele pregătite. Așteaptă GO de la showcaller.");
    add(`show-${call.id}`, act.name, "Concert", at, call.length * 60, act.id, cueColors[1], "Confirmă intrarea și finalul setului cu managerul artistului.", "Showcaller");
    add(`encore-${call.id}`, `Encore · ${act.name}`, "Concert", null, 480, act.id, cueColors[1], "Doar la semnalul managerului artistului. Lumini: preset ENC-1. Confetti la ultimul refren.", "Showcaller");
    if (index < shows.length - 1) add(`change-${call.id}`, "Schimbare de scenă", "Changeover", null, 900, act.id, cueColors[2], "Durată propusă: verifică timpul necesar cu echipa tehnică.");
  });
  if (shows.length) {
    const last = shows.at(-1).call.id;
    add(`end-${last}`, "Încheiere spectacol", "Final", null, 60, "", cueColors[4], "Confirmă mesajul de final, luminile de sală și evacuarea coordonată.");
    add(`outro-${last}`, "Video outro și lumini de sală", "Video", null, 180, "", cueColors[4], "House lights 70% (fade 5s). LED wall: mulțumiri sponsori. Muzică ambient la −18 LUFS.", "Video Director", "Andrei Stan");
    add(`exit-${last}`, "Evacuare coordonată", "Final", null, 900, "", cueColors[4], "Ușile C și D deschise. VOG #2. Toate microfoanele de scenă pe MUTE.", "Production Manager", "Raluca Ionescu");
  }
  const firstStandby = cues.find((cue) => cue.id.startsWith("standby-"));
  const start = firstStandby ? Math.max(0, firstStandby.at - preTotal) : 19 * 3600;
  return { version: 1, revision: 0, name: "Run of Show · Scena principală", start, cues, columns: technicalColumns.map((c) => ({ ...c })), colorMode: "accent", runtime: null, updatedAt: null };
}export function finishCue(rundown, now) {
  if (!rundown.runtime) return rundown;
  return { ...rundown, runtime: null, cues: rundown.cues.map((cue) => cue.id === rundown.runtime.id ? { ...cue, status: "done", actualStart: rundown.runtime.startedAt, actualEnd: now } : cue) };
}
export function startCue(rundown, id, now) {
  if (rundown.runtime?.id === id || !rundown.cues.some((cue) => cue.id === id)) return rundown;
  const next = finishCue(rundown, now);
  return { ...next, runtime: { id, startedAt: now } };
}
// Production roles offered for the Responsible column (name + role).
export const productionRoles = ["Showcaller", "Stage Manager", "Production Manager", "Audio Engineer", "FOH Engineer", "Monitor Engineer", "Lighting Designer", "Video Director", "Artist Liaison"];
// Older rundowns stored a role in `owner` ("Stage manager"); read it as the role, not as a person's name.
export function responsibleOf(row) {
  const owner = String(row.owner || "").trim();
  const legacy = !row.role && productionRoles.find((role) => role.toLowerCase() === owner.toLowerCase());
  return { name: legacy ? "" : owner, role: row.role || legacy || "" };
}
// Operational states of one rundown: exactly one LIVE (the running cue), at most one NEXT (the first
// unfinished cue after LIVE; the first unfinished cue when idle), DONE for finished cues, QUEUED for the rest.
export function cueStates(rows, runtimeId) {
  const liveIndex = rows.findIndex((row) => row.id === runtimeId);
  const next = rows.find((row, index) => index > liveIndex && row.status !== "done") || null;
  const stateOf = (row) => row.id === runtimeId ? "live" : row.status === "done" ? "done" : row.id === next?.id ? "next" : "queued";
  return { live: rows[liveIndex] || null, next, stateOf };
}
// A LIVE cue running past its duration pushes the linked cues behind it; the first fixed-time cue does not
// move. Returns that cue and the extra seconds of collision the overrun causes (planned overlaps excluded).
export function fixedConflict(rows, live, elapsed) {
  if (!live || elapsed <= live.duration) return null;
  const reach = (end) => {
    let t = end;
    for (const row of rows.slice(rows.indexOf(live) + 1)) {
      if (row.status === "done") continue;
      if (row.timing === "fixed") return { row, seconds: t - row.start };
      t += row.duration;
    }
    return null;
  };
  const now = reach(live.start + elapsed), planned = reach(live.end);
  const extra = now ? now.seconds - Math.max(0, planned.seconds) : 0;
  return extra > 0 ? { row: now.row, seconds: extra } : null;
}
