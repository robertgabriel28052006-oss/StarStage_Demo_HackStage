export const DAY_SECONDS = 86400;
export const cueColors = ["#7d96b7", "#8d80b3", "#659a8f", "#b585a0", "#8394a6", "#719fab"];
export const technicalColumns = [
  { id: "audio", name: "Audio", visible: true },
  { id: "lights", name: "Lumini", visible: true },
  { id: "video", name: "Video / ecrane", visible: false },
];
const pad = (n) => String(n).padStart(2, "0");
export function contrastForColor(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "#17263b";
  const luminance = (color) => {
    const rgb = [1,3,5].map((i) => parseInt(color.slice(i,i+2),16) / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  };
  const value = luminance(hex);
  const dark = luminance("#17263b");
  return (1.05 / (value + .05)) > ((Math.max(value,dark) + .05) / (Math.min(value,dark) + .05)) ? "#ffffff" : "#17263b";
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
  const add = (id, title, type, at, duration, artistId, color, notes = "") => cues.push({
    id, title, type, timing: at == null ? "linked" : "fixed", at: at ?? 0, duration,
    artistId, color, owner: "Stage manager", status: "draft", notes,
    cells: { audio: "De confirmat", lights: "De confirmat", video: "" },
  });
  shows.forEach(({ act, call }, index) => {
    const at = call.at * 60;
    add(`standby-${call.id}`, `Standby · ${act.name}`, "Pregătire", Math.max(0, at - 300), 300, act.id, cueColors[0], "Confirmă artistul la scenă și departamentele pregătite. Așteaptă GO de la showcaller.");
    add(`show-${call.id}`, act.name, "Concert", at, call.length * 60, act.id, cueColors[1], "Confirmă intrarea și finalul setului cu managerul artistului.");
    if (index < shows.length - 1) add(`change-${call.id}`, "Schimbare de scenă", "Changeover", null, 900, act.id, cueColors[2], "Durată propusă: verifică timpul necesar cu echipa tehnică.");
  });
  if (shows.length) add(`end-${shows.at(-1).call.id}`, "Încheiere spectacol", "Final", null, 60, "", cueColors[4], "Confirmă mesajul de final, luminile de sală și evacuarea coordonată.");
  return { version: 1, revision: 0, name: "Run of Show · Scena principală", start: cues[0]?.at ?? 19 * 3600, cues, columns: technicalColumns.map((c) => ({ ...c })), colorMode: "accent", runtime: null, updatedAt: null };
}
export function finishCue(rundown, now) {
  if (!rundown.runtime) return rundown;
  return { ...rundown, runtime: null, cues: rundown.cues.map((cue) => cue.id === rundown.runtime.id ? { ...cue, status: "done", actualStart: rundown.runtime.startedAt, actualEnd: now } : cue) };
}
export function startCue(rundown, id, now) {
  if (rundown.runtime?.id === id || !rundown.cues.some((cue) => cue.id === id)) return rundown;
  const next = finishCue(rundown, now);
  return { ...next, runtime: { id, startedAt: now } };
}
