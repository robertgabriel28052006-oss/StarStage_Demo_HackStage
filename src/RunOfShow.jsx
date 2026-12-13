import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Pencil, X, ArrowUp, ArrowDown, Highlighter, Play, Square, Copy, Trash2, RotateCcw, ChevronRight, AlertTriangle } from "lucide-react";
import { clockInput, clockLabel, parseClock, durationLabel, createRundown, resolveRundown, moveCue, startCue, finishCue, replan, delayMinutes, productionRoles, responsibleOf, cueStates, fixedConflict } from "./rundown";
import "./RunOfShow.css";
import RunOfShowScreen from "./RunOfShowScreen";

const uid = () => crypto.randomUUID();
// Planning status (set in the cue form). The table shows the operational status instead.
const statuses = { draft: "De confirmat", ready: "Pregătit", done: "Încheiat" };
const stateLabels = { live: "LIVE", next: "NEXT", queued: "QUEUED", done: "DONE" };
const cueNumber = (row) => String(row.number).padStart(2, "0");
const timingLabel = (row) => row.timing === "fixed" ? "Oră fixă" : "După cue-ul anterior";
const wallClock = (ms) => new Date(ms).toLocaleTimeString("ro-RO", { timeZone: "Europe/Bucharest" });
const pendingCell = (text) => !text || /^(de confirmat|—|-)$/i.test(text.trim());
const types = ["Pregătire", "Intro", "Concert", "Changeover", "Pauză", "Anunț", "Video", "Final"];
const shortTime = (seconds) => clockInput(seconds);
const dayOffset = (seconds) => Math.floor(seconds / 86400);

// Rundown columns, in production order. Widths are a per-device preference.
const COLUMNS = [
  { id: "status", label: "Status", width: 92, min: 88 },
  { id: "cue", label: "Cue", width: 78, min: 76 },
  { id: "start", label: "Start plan", width: 126, min: 122 },
  { id: "dur", label: "Dur", width: 88, min: 80 },
  { id: "segment", label: "Segment", width: 140, min: 100 },
  { id: "title", label: "Cue title", width: 210, min: 150 },
  { id: "notes", label: "Technical notes", width: 280, min: 180 },
  { id: "owner", label: "Responsible", width: 180, min: 140 },
];
const WIDTHS_KEY = "stagepass.ros.widths.v1";
const MAX_WIDTH = 720;
const defaultWidths = Object.fromEntries(COLUMNS.map((c) => [c.id, c.width]));
function useColumnWidths() {
  const [widths, setWidths] = useState(() => {
    try { return { ...defaultWidths, ...JSON.parse(localStorage.getItem(WIDTHS_KEY) || "{}") }; } catch { return defaultWidths; }
  });
  useEffect(() => { localStorage.setItem(WIDTHS_KEY, JSON.stringify(widths)); }, [widths]);
  return [widths, (id, value) => setWidths((w) => ({ ...w, [id]: value }))];
}

// Drag (pointer), arrow keys (10px, Shift 40px) or double-click to reset.
// `max` is the room left in the table: a column can never push the table past the screen edge.
function Resizer({ column, width, setWidth, max = MAX_WIDTH }) {
  const clamp = (value) => Math.min(max, MAX_WIDTH, Math.max(column.min, Math.round(value)));
  function grab(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    window.getSelection()?.removeAllRanges();
    const el = e.currentTarget, x = e.clientX, from = width;
    el.setPointerCapture(e.pointerId);
    document.body.classList.add("is-resizing");
    const move = (ev) => setWidth(clamp(from + ev.clientX - x));
    const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); document.body.classList.remove("is-resizing"); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }
  function keys(e) {
    const step = e.shiftKey ? 40 : 10;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setWidth(clamp(width + (e.key === "ArrowLeft" ? -step : step))); }
  }
  return <span className="ros-resize" role="separator" aria-orientation="vertical" tabIndex={0} aria-label={`Lățime coloană ${column.label}`} aria-valuenow={width} aria-valuemin={column.min} aria-valuemax={Math.max(column.min, Math.min(max, MAX_WIDTH))} onPointerDown={grab} onKeyDown={keys} onDoubleClick={() => setWidth(column.width)} />;
}

// Click to edit in place. Enter saves (Ctrl/Cmd+Enter in notes), Escape cancels, leaving the field saves.
function Inline({ value, label, onSave, multiline, disabled, placeholder, className = "" }) {
  const [draft, setDraft] = useState(null);
  const cancelled = useRef(false);
  if (draft === null) {
    const shown = value || <span className="ros-placeholder">{placeholder}</span>;
    return disabled ? <span className={"ros-inline is-static " + className}>{shown}</span>
      : <button type="button" className={"ros-inline " + className} aria-label={`${label}: ${value || placeholder || "gol"}. Editează`} onClick={() => { cancelled.current = false; setDraft(value || ""); }}>{shown}</button>;
  }
  const commit = () => { if (cancelled.current) return; const text = draft.trim(); setDraft(null); if (text !== (value || "")) onSave(text); };
  const keys = (e) => {
    if (e.key === "Escape") { e.preventDefault(); cancelled.current = true; setDraft(null); }
    if (e.key === "Enter" && (!multiline || e.ctrlKey || e.metaKey)) { e.preventDefault(); commit(); }
  };
  const Field = multiline ? "textarea" : "input";
  return <Field className={"ros-inline-field " + className} aria-label={label} autoFocus value={draft} rows={multiline ? Math.min(8, Math.max(3, draft.split("\n").length + 1)) : undefined} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={keys} />;
}

function Dialog({ title, children, close }) {
  const ref = useRef(null);
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog className="ros-dialog" ref={ref} onCancel={close} aria-label={title}>
    <div className="row head"><h2>{title}</h2><button type="button" aria-label="Închide" onClick={close}><X /></button></div>{children}
  </dialog>;
}

export default function RunOfShow({ event, canEdit, canCall, onChange, onBack, screen, setScreen }) {
  const rundown = useMemo(() => event.rundown || createRundown(event), [event]);
  const rows = useMemo(() => resolveRundown(rundown), [rundown]);
  const [editor, setEditor] = useState(null);
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");
  const [tableError, setTableError] = useState("");
  const [openRows, setOpenRows] = useState([]);
  const [widths, setWidth] = useColumnWidths();
  // Desktop: the table always fits its box (no horizontal scrollbar). Phones keep an inner scroller.
  const scrollRef = useRef(null);
  const [boxWidth, setBoxWidth] = useState(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setBoxWidth(Math.floor(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [screen]);
  const toggleRow = (id) => setOpenRows((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { if (!rundown.runtime) return; const timer = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(timer); }, [rundown.runtime]);
  const { live, next, stateOf } = cueStates(rows, rundown.runtime?.id);
  const elapsed = live ? Math.max(0, (now - rundown.runtime.startedAt) / 1000) : 0;
  const conflict = fixedConflict(rows, live, elapsed);
  const overlaps = rows.filter((row) => row.gap < 0);
  const gaps = rows.filter((row) => row.gap > 0);
  // Timing edits (duration, order, add/remove) wait until no cue is live; text edits do not move time.
  const editable = canEdit && !live;
  const change = (value, message) => { if (canEdit) onChange(value, `Run of Show · ${message}`); };
  // Plan edits that move times re-baseline the schedule, so earlier live shifts are not read as delays.
  const plan = (value, message) => change(replan(value), message);
  const patchCue = (id, patch, message, timing = false) => (timing ? plan : change)({ ...rundown, cues: rundown.cues.map((cue) => cue.id === id ? { ...cue, ...patch } : cue) }, message);
  // Showcaller commands (GO, finish, reset tracking) drive the live show; they stay available
  // when the schedule is locked to "Doar vizualizare", which only freezes editing.
  const call = (value, message) => { if (canCall) onChange(value, `Run of Show · ${message}`); };
  const close = () => { setEditor(null); setSettings(null); setError(""); };
  function shiftShow(minutes) {
    const pivot = live || next;
    if (!pivot || !(canEdit || canCall)) return;
    const from = rundown.cues.findIndex((cue) => cue.id === pivot.id), shift = minutes * 60;
    const cues = rundown.cues.map((cue, i) => {
      if (i < from) return cue;
      const planned = cue.planned ?? rows[i].start;
      if (cue.id === live?.id) return { ...cue, planned, duration: cue.duration + shift };
      if (i === from) return { ...cue, planned, timing: "fixed", at: rows[i].start + shift };
      return cue.timing === "fixed" ? { ...cue, planned, at: cue.at + shift } : { ...cue, planned };
    });
    onChange({ ...rundown, cues }, `Run of Show · Decalare +${minutes} min de la ${pivot.title}`);
  }
  const artistName = (row) => row.artistId ? event.acts.find((act) => act.id === row.artistId)?.name || "Artist eliminat" : "";
  const responsibleText = (row) => { const r = responsibleOf(row); return [r.name, r.role].filter(Boolean).join(" · ") || "Neatribuit"; };
  const nextDelay = next ? delayMinutes(next) : 0;
  const confirmed = rows.filter((row) => row.status === "ready" || row.status === "done").length;
  const stageName = rundown.name.replace(/^Run of Show\s*[·—–-]\s*/i, "") || rundown.name;
  const columnCount = COLUMNS.length + 1;
  const actionsWidth = canEdit ? 136 : 0;
  const tableWidth = COLUMNS.reduce((sum, c) => sum + widths[c.id], 0) + actionsWidth;
  // When saved widths do not fit (smaller laptop), only the slack above each minimum is given back,
  // so status, cue and time columns keep their size and wide text columns narrow first.
  const room = boxWidth - actionsWidth, used = tableWidth - actionsWidth;
  const slack = COLUMNS.reduce((sum, c) => sum + Math.max(0, widths[c.id] - c.min), 0);
  const deficit = Math.max(0, used - room);
  const fit = boxWidth >= 900 && deficit <= slack;
  const shown = (id) => { const c = COLUMNS.find((x) => x.id === id); return fit && deficit ? Math.floor(widths[id] - deficit * Math.max(0, widths[id] - c.min) / slack) : widths[id]; };
  const maxFor = (id) => fit ? Math.max(COLUMNS.find((c) => c.id === id).min, room - (used - widths[id])) : MAX_WIDTH;
  const edit = (cue) => { setError(""); const r = responsibleOf(cue); setEditor({ ...cue, owner: r.name, role: r.role, at: cue.timing === "linked" ? cue.start ?? cue.at : cue.at, cells: { ...cue.cells }, revision: rundown.revision }); };
  const add = () => edit({ id: uid(), title: "", type: "Concert", timing: "linked", at: rows.at(-1)?.end ?? rundown.start, duration: 300, artistId: "", owner: "", role: "", highlight: false, notes: "", cells: {}, status: "draft", isNew: true });
  function saveCue(e) {
    e.preventDefault();
    if (editor.revision !== rundown.revision) return setError("Desfășurătorul a fost actualizat. Redeschide rândul înainte de a salva.");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const duration = parseClock(data.duration);
    const at = Number(data.day) * 86400 + parseClock(data.at);
    if (!data.title.trim() || !Number.isFinite(duration) || !Number.isFinite(at)) return setError("Verifică titlul, ora și durata.");
    const { isNew, revision: _revision, number: _number, start: _start, end: _end, gap: _gap, ...original } = editor;
    const cue = { ...original, title: data.title.trim(), type: data.type.trim(), owner: data.owner.trim(), role: data.role, artistId: data.artistId, timing: data.timing, at, duration, highlight: !!data.highlight, color: data.color || original.color, notes: original.notes || "", status: data.status, cells: { ...(original.cells || {}) } };
    plan({ ...rundown, cues: isNew ? [...rundown.cues, cue] : rundown.cues.map((row) => row.id === cue.id ? cue : row) }, `${isNew ? "Adăugat" : "Actualizat"}: ${cue.title}`);
    close();
  }
  function saveSettings(e) {
    e.preventDefault();
    if (settings.revision !== rundown.revision) return setError("Desfășurătorul a fost actualizat. Redeschide personalizarea.");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const start = Number(data.day) * 86400 + parseClock(data.start);
    if (!data.name.trim() || !Number.isFinite(start)) return setError("Completează numele și ora de început.");
    plan({ ...rundown, name: data.name.trim(), start }, "Personalizare actualizată");
    close();
  }
  function saveDuration(row, text) {
    const value = parseClock(text);
    if (!Number.isFinite(value) || value <= 0) return setTableError(`Durata pentru cue ${cueNumber(row)} trebuie să fie HH:MM:SS, mai mare de zero.`);
    setTableError("");
    patchCue(row.id, { duration: value }, `Durată ${durationLabel(value)}: ${row.title}`, true);
  }
  const run = (id) => { if (!canCall) return; const timestamp = Date.now(); setNow(timestamp); call(startCue(rundown, id, timestamp), `GO · ${rows.find((row) => row.id === id)?.title}`); };
  if (screen) return <><RunOfShowScreen event={event} rundown={rundown} rows={rows} live={live} elapsed={elapsed} canEdit={canEdit} onEdit={() => setScreen(false)} onBack={onBack} /></>;
  return <section className="ros" aria-label="Run of Show">
    {/* Live execution: what is on now, what comes next, and the showcaller's commands. */}
    <section className={"ros-console" + (live ? " is-live" : "")} aria-label="Execuție live">
      <div className="ros-console-now">
        <span className="ros-console-label">{live ? "LIVE" : "Showcaller"}</span>
        <strong>{live ? <><span className="ros-console-number">{cueNumber(live)}</span>{live.title}</> : next ? "În așteptarea comenzii GO" : "Toate cue-urile sunt încheiate"}</strong>
        {live && <small>{responsibleText(live)}{artistName(live) && ` · ${artistName(live)}`}</small>}
      </div>
      {live && <div className={"ros-console-timer" + (elapsed > live.duration ? " is-over" : "")} role="timer" aria-live="off">
        <strong>{elapsed > live.duration ? "+" : ""}{durationLabel(Math.abs(live.duration - elapsed))}</strong>
        <small>{elapsed > live.duration ? "peste durată" : "rămas"}</small>
      </div>}
      {/* Next: one centered card. Label, who is on, when. A delay only tints the time. */}
      <div className={"ros-console-next ros-next-card" + (nextDelay > 0 ? " is-late" : "")} aria-live="polite">
        <span className="ros-next-label">Urmează</span>
        <strong className="ros-next-name">{next ? artistName(next) || next.title : "Final de desfășurător"}</strong>
        {next && <time className="ros-next-time" dateTime={clockInput(next.start)}>{clockInput(next.start).replace(/:00$/, "")}{dayOffset(next.start) > 0 && <span className="ros-next-day"> +{dayOffset(next.start)} zi</span>}{nextDelay > 0 && <span className="ros-next-delay"> · +{nextDelay} min</span>}</time>}
      </div>
      {canCall && <div className="ros-console-actions">
        {(live || next) && <div className="ros-shift" role="group" aria-label="Decalează programul">
          <button type="button" aria-label="Decalează cu 10 minute" onClick={() => shiftShow(10)}>+10 min</button>
          <button type="button" aria-label="Decalează cu 15 minute" onClick={() => shiftShow(15)}>+15 min</button>
        </div>}
        {!live && rows.some((row) => row.status === "done") && <button type="button" className="ros-icon" aria-label="Resetează urmărirea" title="Resetează urmărirea" onClick={() => { if (confirm("Resetezi urmărirea și timpii efectivi? Programul planificat rămâne păstrat.")) call({ ...rundown, runtime: null, cues: rundown.cues.map(({ actualStart: _start, actualEnd: _end, ...cue }) => ({ ...cue, status: cue.status === "done" ? "ready" : cue.status })) }, "Urmărire resetată"); }}><RotateCcw /></button>}
        {live && <button type="button" onClick={() => call(finishCue(rundown, Date.now()), `Încheiat: ${live.title}`)}><Square />Încheie cue</button>}
        {next && <button type="button" className="ros-go" onClick={() => run(next.id)}><Play />{live ? "GO următorul" : "GO"}</button>}
      </div>}
    </section>
    {conflict && <p className="ros-warning is-conflict" role="alert"><AlertTriangle aria-hidden="true" />Depășirea cue-ului {cueNumber(live)} ajunge peste cue-ul fix {cueNumber(conflict.row)} ({shortTime(conflict.row.start)}) cu {durationLabel(conflict.seconds)}. Ora fixă nu se mută automat: decalează cu +10/+15 min sau scurtează cue-urile dintre ele.</p>}

    {/* Planning: the plan's shape and the tools that change it. */}
    <div className="ros-plan">
      <div className="ros-plan-title">
        <h3>{stageName}</h3>
        <p>
          <span><time>{clockLabel(rows[0]?.start ?? rundown.start)}</time>–<time>{clockLabel(rows.at(-1)?.end ?? rundown.start)}</time> ora București</span>
          <span>{rows.length} cue-uri, {confirmed} confirmate</span>
          <span title={rundown.updatedAt ? `Salvat la ${wallClock(rundown.updatedAt)}` : undefined}>{rundown.revision ? `v${rundown.revision}` : "Draft"}</span>
          {gaps.length > 0 && <span>{gaps.length} {gaps.length === 1 ? "interval liber" : "intervale libere"}</span>}
        </p>
      </div>
      <div className="ros-plan-actions">
        <button type="button" onClick={() => setScreen(true)}>Afișare TV</button>
        {canEdit && <button type="button" disabled={!editable} onClick={() => { setError(""); setSettings({ ...rundown }); }}>Personalizează</button>}
        {canEdit && <button type="button" className="primary" disabled={!editable} onClick={add}><Plus />Adaugă cue</button>}
      </div>
    </div>
    {overlaps.length > 0 && <p className="ros-warning" role="status"><AlertTriangle aria-hidden="true" />{overlaps.length === 1 ? "1 suprapunere" : `${overlaps.length} suprapuneri`} la ore fixe. Ajustează durata sau ora fixă; orele fixe nu se mută automat.</p>}
    {tableError && <p className="ros-warning" role="alert"><AlertTriangle aria-hidden="true" />{tableError}</p>}

    <div ref={scrollRef} className={"ros-table-scroll" + (fit ? " is-fit" : "")} tabIndex={0} role="region" aria-label="Tabel Run of Show, derulare orizontală">
      <table className="ros-table" style={{ width: fit ? "100%" : `max(${tableWidth}px, 100%)` }}>
        <caption>Run of Show · {event.name}. Ordinea rândurilor este ordinea de execuție; orele sunt ora locală București.</caption>
        <colgroup>{COLUMNS.map((c) => <col key={c.id} style={{ width: shown(c.id) }} />)}<col className="ros-col-fill" /></colgroup>
        <thead><tr>
          {COLUMNS.map((c) => <th key={c.id} scope="col" className={`ros-th-${c.id}`}><span className="ros-th-label">{c.label}</span><Resizer column={c} width={shown(c.id)} max={maxFor(c.id)} setWidth={(value) => setWidth(c.id, value)} /></th>)}
          <th scope="col" className="ros-th-fill">{canEdit && <span className="sr-only">Acțiuni</span>}</th>
        </tr></thead>
        <tbody>{rows.flatMap((row, index) => {
          const state = stateOf(row);
          const delay = delayMinutes(row);
          const open = openRows.includes(row.id);
          const detailId = `ros-detail-${row.id}`;
          const responsible = responsibleOf(row);
          const clash = conflict?.row.id === row.id;
          const departments = (rundown.columns || []).filter((column) => !pendingCell(row.cells?.[column.id]));
          const line = <tr key={row.id} data-cue-id={row.id} className={["ros-row", `is-${state}`, state === "live" && "ros-current", open && "is-open", delay > 0 && "is-delayed", clash && "is-clash", row.highlight && "ros-highlight"].filter(Boolean).join(" ")}>
            <td className="ros-status"><span className={`ros-op is-${state}`}>{stateLabels[state]}</span></td>
            <td className="ros-cue-cell">
              <button type="button" className="ros-expand" aria-expanded={open} aria-controls={detailId} aria-label={`${open ? "Ascunde" : "Arată"} detaliile pentru cue ${row.number}`} onClick={() => toggleRow(row.id)}><ChevronRight /></button>
              <span className="ros-number"><span className="ros-cue-color" style={{ background: row.color || "#9b9fa8" }} aria-hidden="true" />{cueNumber(row)}</span>
            </td>
            <td className="ros-time">
              <span className="ros-start"><time dateTime={clockInput(row.start)}>{shortTime(row.start)}</time>{dayOffset(row.start) > 0 && <span className="ros-day">+{dayOffset(row.start)}z</span>}{row.timing === "fixed" && <abbr className="ros-fixed" title="Oră fixă: nu se mută când cue-urile anterioare se lungesc">FIX</abbr>}</span>
              {delay > 0 && <small className="ros-planned" title={`+${delay} min față de plan`}><s aria-label={`Planificat ${shortTime(row.planned)}, întârziere ${delay} minute`}>{shortTime(row.planned)}</s></small>}
              {clash && <small className="ros-conflict">Conflict +{durationLabel(conflict.seconds)}</small>}
              {row.gap !== 0 && <small className={row.gap < 0 ? "ros-conflict" : "ros-gap"}>{row.gap < 0 ? "Suprapunere " : "Liber "}{durationLabel(Math.abs(row.gap))}</small>}
            </td>
            <td className="ros-duration"><Inline label={`Durată cue ${row.number}`} value={durationLabel(row.duration)} disabled={!editable} onSave={(text) => saveDuration(row, text)} /></td>
            <td className="ros-segment"><strong>{row.type || "—"}</strong>{artistName(row) && <small>{artistName(row)}</small>}</td>
            <td className="ros-title"><Inline label={`Titlu cue ${row.number}`} value={row.title} disabled={!canEdit} onSave={(text) => text && patchCue(row.id, { title: text }, `Titlu: ${text}`)} /></td>
            <td className="ros-notes"><Inline multiline label={`Note tehnice cue ${row.number}`} value={row.notes} placeholder={canEdit ? "Adaugă note" : "—"} disabled={!canEdit} onSave={(text) => patchCue(row.id, { notes: text }, `Note tehnice: ${row.title}`)} /></td>
            <td className="ros-owner">
              <Inline label={`Responsabil cue ${row.number}`} value={responsible.name} placeholder="Neatribuit" disabled={!canEdit} className={responsible.name ? "" : "is-unassigned"} onSave={(text) => patchCue(row.id, { owner: text, role: responsible.role }, `Responsabil: ${text || "neatribuit"} · ${row.title}`)} />
              {canEdit ? <select className="ros-role" aria-label={`Rol în producție, cue ${row.number}`} value={responsible.role} onChange={(e) => patchCue(row.id, { owner: responsible.name, role: e.target.value }, `Rol ${e.target.value || "șters"}: ${row.title}`)}>
                <option value="">Fără rol</option>
                {[...new Set([...productionRoles, responsible.role].filter(Boolean))].map((role) => <option key={role} value={role}>{role}</option>)}
              </select> : responsible.role && <small className="ros-role-text">{responsible.role}</small>}
            </td>
            {canEdit && <td className="ros-actions-cell"><div className="ros-row-actions">
              <button type="button" disabled={!editable} aria-label={`Editează cue ${row.number}`} title="Editează cue" onClick={() => edit(row)}><Pencil /></button>
              <button type="button" disabled={!editable || index === 0} aria-label={`Mută cue ${row.number} în sus`} title="Mută în sus" onClick={() => plan(moveCue(rundown, row.id, -1), `Mutat în sus: ${row.title}`)}><ArrowUp /></button>
              <button type="button" disabled={!editable || index === rows.length - 1} aria-label={`Mută cue ${row.number} în jos`} title="Mută în jos" onClick={() => plan(moveCue(rundown, row.id, 1), `Mutat în jos: ${row.title}`)}><ArrowDown /></button>
              <button type="button" className="ros-highlight-toggle" aria-pressed={!!row.highlight} disabled={!editable} aria-label={`Evidențiază cue ${row.number}`} title={row.highlight ? "Scoate evidențierea" : "Evidențiază"} onClick={() => change({ ...rundown, cues: rundown.cues.map((cue) => cue.id === row.id ? { ...cue, highlight: !cue.highlight } : cue) }, `${row.highlight ? "Evidențiere scoasă" : "Evidențiat"}: ${row.title}`)}><Highlighter /></button>
            </div></td>}{!canEdit && <td className="ros-fill" aria-hidden="true" />}
          </tr>;
          if (!open) return [line];
          // Secondary information lives one click away, under its cue.
          return [line, <tr key={detailId} id={detailId} className="ros-detail"><td colSpan={columnCount}><dl>
            <div><dt>Calculul orei</dt><dd>{timingLabel(row)}</dd></div>
            <div><dt>Interval</dt><dd><time>{clockLabel(row.start)}</time> – <time>{clockLabel(row.end)}</time></dd></div>
            <div><dt>Stare în plan</dt><dd>{statuses[row.status]}</dd></div>
            {row.planned != null && <div><dt>Planificat inițial</dt><dd><time>{clockLabel(row.planned)}</time></dd></div>}
            {row.actualStart && <div><dt>GO dat la</dt><dd><time>{wallClock(row.actualStart)}</time></dd></div>}
            {row.actualEnd && <div><dt>Durată efectivă</dt><dd>{durationLabel((row.actualEnd - row.actualStart) / 1000)}</dd></div>}
            {departments.map((column) => <div key={column.id}><dt>{column.name}</dt><dd>{row.cells[column.id]}</dd></div>)}
          </dl></td></tr>];
        })}</tbody>
      </table>
      {!rows.length && <div className="empty-state">Adaugă primul cue ca să construiești desfășurătorul.</div>}
    </div>
    {editor && <Dialog title={editor.isNew ? "Adaugă cue" : "Editează cue"} close={close}><form className="ros-form" onSubmit={saveCue}>
      <label className="ros-span">Cue / acțiune *<input name="title" defaultValue={editor.title} required autoFocus /></label>
      <label>Tip<input name="type" defaultValue={editor.type} list="ros-types" /><datalist id="ros-types">{types.map((type) => <option key={type} value={type} />)}</datalist></label>
      <label>Artist<select name="artistId" defaultValue={editor.artistId}><option value="">Întregul eveniment</option>{event.acts.map((act) => <option key={act.id} value={act.id}>{act.name}</option>)}</select></label>
      <label>Calculul orei<select name="timing" value={editor.timing} onChange={(e) => setEditor({ ...editor, timing: e.target.value })}><option value="linked">După cue-ul anterior</option><option value="fixed">Oră fixă</option></select></label>
      <label>Durată (HH:MM:SS) *<input name="duration" type="time" step="1" defaultValue={clockInput(editor.duration)} required /></label>
      <label>Ora fixă<input name="at" type="time" step="1" defaultValue={clockInput(editor.at)} readOnly={editor.timing !== "fixed"} required /></label>
      <label>Zi față de eveniment<input name="day" type="number" min="0" max="30" defaultValue={Math.floor(editor.at / 86400)} readOnly={editor.timing !== "fixed"} required /></label>
      <label>Responsabil<input name="owner" defaultValue={editor.owner} placeholder="Nume / canal radio" /></label>
      <label>Rol în producție<select name="role" defaultValue={editor.role || ""}><option value="">Fără rol</option>{[...new Set([...productionRoles, editor.role].filter(Boolean))].map((role) => <option key={role} value={role}>{role}</option>)}</select></label>
      <label>Stare<select name="status" defaultValue={editor.status}>{Object.entries(statuses).map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label className="ros-color">Culoarea acestui cue<input name="color" type="color" defaultValue={editor.color || "#9b9fa8"} /></label>
      <label className="ros-check"><input name="highlight" type="checkbox" defaultChecked={!!editor.highlight} />Evidențiază în galben</label>
      <p className="ros-helper ros-span">La ora automată, începutul se calculează din durata rândului anterior. Ziua 0 este ziua evenimentului.</p>
      {error && <p className="ros-form-error ros-span" role="alert">{error}</p>}
      <div className="ros-form-actions ros-span"><button className="primary" type="submit">Salvează cue</button>{!editor.isNew && <><button type="button" onClick={() => { const { number: _number, start: _start, end: _end, gap: _gap, actualStart: _actualStart, actualEnd: _actualEnd, ...copy } = editor; edit({ ...copy, id: uid(), title: `${editor.title} · copie`, timing: "linked", status: "draft", isNew: true }); }}><Copy />Duplică</button><button type="button" onClick={() => { if (confirm(`Ștergi cue-ul „${editor.title}”? Timpii automați se vor recalcula.`)) { plan({ ...rundown, cues: rundown.cues.filter((cue) => cue.id !== editor.id) }, `Șters: ${editor.title}`); close(); } }}><Trash2 />Șterge</button></>}</div>
    </form></Dialog>}
    {settings && <Dialog title="Personalizează Run of Show" close={close}><form className="ros-form" onSubmit={saveSettings}>
      <label className="ros-span">Nume desfășurător *<input name="name" defaultValue={settings.name} required /></label>
      <label>Ora de pornire<input name="start" type="time" step="1" defaultValue={clockInput(settings.start)} required /></label><label>Zi față de eveniment<input name="day" type="number" min="0" max="30" defaultValue={Math.floor(settings.start / 86400)} required /></label>
      <p className="ros-helper ros-span">Ora de pornire se aplică primului cue automat. Un cue cu oră fixă își păstrează reperul. Lățimea coloanelor se trage direct din antetul tabelului.</p>
      {error && <p className="ros-form-error ros-span" role="alert">{error}</p>}
      <button className="primary ros-span" type="submit">Salvează personalizarea</button>
    </form></Dialog>}
  </section>;
}
