import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Pencil, X, ArrowUp, ArrowDown, Highlighter, Monitor, SlidersHorizontal, Play, Square, Clock3, LockKeyhole, Link2, Copy, Trash2, RotateCcw, ListOrdered } from "lucide-react";
import { clockInput, clockLabel, parseClock, durationLabel, createRundown, resolveRundown, moveCue, startCue, finishCue } from "./rundown";
import "./RunOfShow.css";
import RunOfShowScreen from "./RunOfShowScreen";

const uid = () => crypto.randomUUID();
const statuses = { draft: "De confirmat", ready: "Pregătit", done: "Încheiat" };
const types = ["Pregătire", "Intro", "Concert", "Changeover", "Pauză", "Anunț", "Video", "Final"];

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
  const [now, setNow] = useState(Date.now);
  useEffect(() => { if (!rundown.runtime) return; const timer = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(timer); }, [rundown.runtime]);
  const live = rows.find((row) => row.id === rundown.runtime?.id);
  const elapsed = live ? Math.max(0, (now - rundown.runtime.startedAt) / 1000) : 0;
  const next = live ? rows[rows.indexOf(live) + 1] : rows.find((row) => row.status !== "done");
  const visibleColumns = rundown.columns.filter((column) => column.visible);
  const overlaps = rows.filter((row) => row.gap < 0);
  const gaps = rows.filter((row) => row.gap > 0);
  const editable = canEdit && !live;
  const change = (value, message) => { if (canEdit) onChange(value, `Run of Show · ${message}`); };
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
  const badge = (row) => live?.id === row.id ? ["live", "LIVE NOW"] : row.status === "done" ? ["done", "DONE"] : next?.id === row.id ? ["next", "UP NEXT"] : null;
  const edit = (cue) => { setError(""); setEditor({ ...cue, at: cue.timing === "linked" ? cue.start ?? cue.at : cue.at, cells: { ...cue.cells }, revision: rundown.revision }); };
  const add = () => edit({ id: uid(), title: "", type: "Concert", timing: "linked", at: rows.at(-1)?.end ?? rundown.start, duration: 300, artistId: "", owner: "", highlight: false, notes: "", cells: {}, status: "draft", isNew: true });
  function saveCue(e) {
    e.preventDefault();
    if (editor.revision !== rundown.revision) return setError("Desfășurătorul a fost actualizat. Redeschide rândul înainte de a salva.");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const duration = parseClock(data.duration);
    const at = Number(data.day) * 86400 + parseClock(data.at);
    if (!data.title.trim() || !Number.isFinite(duration) || !Number.isFinite(at)) return setError("Verifică titlul, ora și durata.");
    const { isNew, revision: _revision, number: _number, start: _start, end: _end, gap: _gap, ...original } = editor;
    const cue = { ...original, title: data.title.trim(), type: data.type.trim(), owner: data.owner.trim(), artistId: data.artistId, timing: data.timing, at, duration, highlight: !!data.highlight, color: data.color || original.color, notes: data.notes.trim(), status: data.status, cells: Object.fromEntries(rundown.columns.map((column) => [column.id, data[`cell-${column.id}`]?.trim() || ""])) };
    change({ ...rundown, cues: isNew ? [...rundown.cues, cue] : rundown.cues.map((row) => row.id === cue.id ? cue : row) }, `${isNew ? "Adăugat" : "Actualizat"}: ${cue.title}`);
    close();
  }
  function saveSettings(e) {
    e.preventDefault();
    if (settings.revision !== rundown.revision) return setError("Desfășurătorul a fost actualizat. Redeschide personalizarea.");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const start = Number(data.day) * 86400 + parseClock(data.start);
    if (!data.name.trim() || !Number.isFinite(start)) return setError("Completează numele și ora de început.");
    const columns = settings.columns.map((column) => ({ ...column, name: data[`name-${column.id}`]?.trim() || column.name, visible: Boolean(data[`visible-${column.id}`]) }));
    change({ ...rundown, name: data.name.trim(), start, columns }, "Personalizare și coloane actualizate");
    close();
  }
  const run = (id) => { if (!canCall) return; const timestamp = Date.now(); setNow(timestamp); change(startCue(rundown, id, timestamp), `GO · ${rows.find((row) => row.id === id)?.title}`); };
  if (screen) return <><RunOfShowScreen event={event} rundown={rundown} rows={rows} live={live} elapsed={elapsed} canEdit={canEdit} onEdit={() => setScreen(false)} onBack={onBack} /></>;
  return <section className="ros" aria-label="Run of Show">
    <div className="ros-heading"><div><h2>{rundown.name}</h2><p>{event.venue} · {event.date} · Europe/Bucharest</p></div><div className="wrap">
      <button onClick={() => setScreen(true)}><Monitor />Afișare TV</button>
      {canEdit && <button disabled={!editable} onClick={() => { setError(""); setSettings({ ...rundown, columns: rundown.columns.map((c) => ({ ...c })) }); }}><SlidersHorizontal />Personalizează</button>}
      {canEdit && <button className="primary" disabled={!editable} onClick={add}><Plus />Adaugă cue</button>}
    </div></div>
    <div className="ros-summary">
      <div><small>Început planificat</small><strong>{clockLabel(rows[0]?.start ?? rundown.start)}</strong></div>
      <div><small>Final planificat</small><strong>{clockLabel(rows.at(-1)?.end ?? rundown.start)}</strong></div>
      <div><small>Cue-uri</small><strong>{rows.length}<span> · {rows.filter((row) => row.status === "ready" || row.status === "done").length} confirmate</span></strong></div>
      <div><small>Versiune</small><strong>{rundown.revision ? `v${rundown.revision}` : "Draft"}<span>{rundown.updatedAt ? ` · ${new Date(rundown.updatedAt).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" })}` : " · de verificat"}</span></strong></div>
    </div>
    <div className="ros-live-strip">
      <div className="ros-now"><span className="ros-live-caption"><Clock3 />{live ? "Cue activ · urmărire locală" : "Showcaller · urmărire locală"}</span><strong>{live ? `${String(live.number).padStart(2, "0")} · ${live.title}` : next ? "În așteptarea comenzii GO" : "Toate cue-urile sunt încheiate"}</strong></div>
      {live && <div className={elapsed > live.duration ? "ros-overrun" : "ros-countdown"}><strong>{elapsed > live.duration ? "+" : ""}{durationLabel(Math.abs(live.duration - elapsed))}</strong><small>{elapsed > live.duration ? "peste durata planificată" : "rămas din cue"}</small></div>}
      <div className="ros-next"><small>Urmează</small><span>{next ? `${String(next.number).padStart(2, "0")} · ${next.title}` : "Final de desfășurător"}</span></div>
      {canCall && <div className="wrap">{(live || next) && <div className="ros-shift" role="group" aria-label="Decalează programul"><button onClick={() => shiftShow(10)}>+10m</button><button onClick={() => shiftShow(15)}>+15m</button></div>}{next && <button className="primary" onClick={() => run(next.id)}><Play />{live ? "GO următorul" : "GO"}</button>}{live && <button onClick={() => change(finishCue(rundown, Date.now()), `Încheiat: ${live.title}`)}><Square />Încheie cue</button>}{!live && rows.some((row) => row.status === "done") && <button aria-label="Resetează urmărirea" onClick={() => { if (confirm("Resetezi urmărirea și timpii efectivi? Programul planificat rămâne păstrat.")) change({ ...rundown, runtime: null, cues: rundown.cues.map(({ actualStart: _start, actualEnd: _end, ...cue }) => ({ ...cue, status: cue.status === "done" ? "ready" : cue.status })) }, "Urmărire resetată"); }}><RotateCcw /></button>}</div>}
    </div>
    {overlaps.length > 0 && <div className="ros-warning" role="status"><strong>{overlaps.length} suprapuneri la ore fixe.</strong> Ajustează durata sau reperul fix; orele fixe nu sunt mutate automat.</div>}
    <div className="ros-legend"><span><LockKeyhole />Oră fixă</span><span><Link2 />După cue-ul anterior</span><span><ListOrdered />Ordine de execuție</span><small>{gaps.length ? `${gaps.length} intervale libere între cue-uri` : "Fără intervale libere"}</small></div>
    <div className="ros-table-scroll" tabIndex={0} role="region" aria-label="Tabel Run of Show, derulare orizontală">
      <table className="ros-table">
        <caption>Run of Show · {event.name}. Ordinea rândurilor reprezintă ordinea de execuție.</caption>
        <thead><tr><th scope="col">#</th><th scope="col">Început / final</th><th scope="col">Durată</th><th scope="col">Cue / acțiune</th><th scope="col">Responsabil</th>{visibleColumns.map((column) => <th key={column.id} scope="col">{column.name}</th>)}<th scope="col">Stare</th>{canEdit && <th scope="col"><span className="sr-only">Acțiuni</span></th>}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={row.id} data-cue-id={row.id} style={{ "--cue": row.color || "#8fa1b6" }} className={[live?.id === row.id && "ros-current", row.highlight && "ros-highlight"].filter(Boolean).join(" ")}>
          <td className="ros-number">{String(row.number).padStart(2, "0")}</td>
          <td className="ros-time"><strong>{clockLabel(row.start)}</strong><small>→ {clockLabel(row.end)}</small><span className="ros-time-mode">{row.timing === "fixed" ? <LockKeyhole /> : <Link2 />}{row.timing === "fixed" ? "Fix" : "Auto"}</span>{row.gap !== 0 && <small className={row.gap < 0 ? "ros-conflict" : "ros-gap"}>{row.gap < 0 ? "Suprapunere " : "Interval liber "}{durationLabel(row.gap)}</small>}</td>
          <td className="ros-duration">{durationLabel(row.duration)}</td>
          <td className="ros-title"><strong>{row.title}</strong><small>{row.type}{row.artistId && ` · ${event.acts.find((act) => act.id === row.artistId)?.name || "Artist eliminat"}`}</small>{row.notes && <p>{row.notes}</p>}</td>
          <td>{row.owner || <span className="ros-unassigned">Neatribuit</span>}</td>
          {visibleColumns.map((column) => <td className="ros-department" key={column.id}>{row.cells[column.id] || "—"}</td>)}
          <td className="ros-status">{badge(row) && <span className={"ros-badge " + badge(row)[0]}>{badge(row)[1]}</span>}{row.planned != null && row.start - row.planned >= 60 && row.status !== "done" && <span className="ros-badge delayed">DELAYED +{Math.round((row.start - row.planned) / 60)}m</span>}{live?.id === row.id ? "În desfășurare" : statuses[row.status]}{row.planned != null && row.start - row.planned >= 60 && <small>Planificat {clockLabel(row.planned)}</small>}{row.actualStart && <small>GO {new Date(row.actualStart).toLocaleTimeString("ro-RO", { timeZone: "Europe/Bucharest" })}</small>}{row.actualEnd && <small>Efectiv {durationLabel((row.actualEnd - row.actualStart) / 1000)}</small>}</td>
          {canEdit && <td><div className="ros-row-actions"><button className="ros-highlight-toggle" aria-pressed={!!row.highlight} disabled={!editable} aria-label={`Evidențiază cue ${row.number}`} title={row.highlight ? "Scoate evidențierea" : "Evidențiază"} onClick={() => change({ ...rundown, cues: rundown.cues.map((cue) => cue.id === row.id ? { ...cue, highlight: !cue.highlight } : cue) }, `${row.highlight ? "Evidențiere scoasă" : "Evidențiat"}: ${row.title}`)}><Highlighter /></button><button disabled={!editable} aria-label={`Editează cue ${row.number}`} title="Editează cue" onClick={() => edit(row)}><Pencil /></button><button disabled={!editable || index === 0} aria-label={`Mută cue ${row.number} în sus`} title="Mută în sus" onClick={() => change(moveCue(rundown, row.id, -1), `Mutat în sus: ${row.title}`)}><ArrowUp /></button><button disabled={!editable || index === rows.length - 1} aria-label={`Mută cue ${row.number} în jos`} title="Mută în jos" onClick={() => change(moveCue(rundown, row.id, 1), `Mutat în jos: ${row.title}`)}><ArrowDown /></button></div></td>}
        </tr>)}</tbody>
      </table>
      {!rows.length && <div className="empty-state">Adaugă primul cue pentru a construi desfășurătorul.</div>}
    </div>
    {editor && <Dialog title={editor.isNew ? "Adaugă cue" : "Editează cue"} close={close}><form className="ros-form" onSubmit={saveCue}>
      <label className="ros-span">Cue / acțiune *<input name="title" defaultValue={editor.title} required autoFocus /></label>
      <label>Tip<input name="type" defaultValue={editor.type} list="ros-types" /><datalist id="ros-types">{types.map((type) => <option key={type} value={type} />)}</datalist></label>
      <label>Artist<select name="artistId" defaultValue={editor.artistId}><option value="">Întregul eveniment</option>{event.acts.map((act) => <option key={act.id} value={act.id}>{act.name}</option>)}</select></label>
      <label>Calculul orei<select name="timing" value={editor.timing} onChange={(e) => setEditor({ ...editor, timing: e.target.value })}><option value="linked">După cue-ul anterior</option><option value="fixed">Oră fixă</option></select></label>
      <label>Durată (HH:MM:SS) *<input name="duration" type="time" step="1" defaultValue={clockInput(editor.duration)} required /></label>
      <label>Ora fixă<input name="at" type="time" step="1" defaultValue={clockInput(editor.at)} readOnly={editor.timing !== "fixed"} required /></label>
      <label>Zi față de eveniment<input name="day" type="number" min="0" max="30" defaultValue={Math.floor(editor.at / 86400)} readOnly={editor.timing !== "fixed"} required /></label>
      <label>Responsabil<input name="owner" defaultValue={editor.owner} placeholder="Nume / rol / canal radio" /></label>
      <label>Stare<select name="status" defaultValue={editor.status}>{Object.entries(statuses).map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Culoarea acestui cue<input name="color" type="color" defaultValue={editor.color || "#8fa1b6"} /></label>
      <label className="ros-check"><input name="highlight" type="checkbox" defaultChecked={!!editor.highlight} />Evidențiază în galben</label>
      <p className="ros-helper">La ora automată, începutul se calculează din durata rândului anterior. Ziua 0 este ziua evenimentului.</p>
      {rundown.columns.map((column) => <label key={column.id} className="ros-span">{column.name}<textarea name={`cell-${column.id}`} defaultValue={editor.cells[column.id] || ""} rows={2} placeholder="Instrucțiune clară pentru departament" /></label>)}
      <label className="ros-span">Note / cue de execuție<textarea name="notes" defaultValue={editor.notes} rows={3} placeholder="Ce trebuie să se întâmple și la ce semnal?" /></label>
      {error && <p className="ros-form-error ros-span" role="alert">{error}</p>}
      <div className="ros-form-actions ros-span"><button className="primary" type="submit">Salvează cue</button>{!editor.isNew && <><button type="button" onClick={() => { const { number: _number, start: _start, end: _end, gap: _gap, actualStart: _actualStart, actualEnd: _actualEnd, ...copy } = editor; edit({ ...copy, id: uid(), title: `${editor.title} · copie`, timing: "linked", status: "draft", isNew: true }); }}><Copy />Duplică</button><button type="button" onClick={() => { if (confirm(`Ștergi cue-ul „${editor.title}”? Timpii automați se vor recalcula.`)) { change({ ...rundown, cues: rundown.cues.filter((cue) => cue.id !== editor.id) }, `Șters: ${editor.title}`); close(); } }}><Trash2 />Șterge</button></>}</div>
    </form></Dialog>}
    {settings && <Dialog title="Personalizează Run of Show" close={close}><form className="ros-form" onSubmit={saveSettings}>
      <label className="ros-span">Nume desfășurător *<input name="name" defaultValue={settings.name} required /></label>
      <label>Ora de pornire<input name="start" type="time" step="1" defaultValue={clockInput(settings.start)} required /></label><label>Zi față de eveniment<input name="day" type="number" min="0" max="30" defaultValue={Math.floor(settings.start / 86400)} required /></label>
      <p className="ros-helper ros-span">Ora de pornire se aplică primului cue automat. Un cue cu oră fixă își păstrează reperul.</p>
      <h3 className="ros-span">Coloane tehnice și personalizate</h3>
      <p className="ros-helper ros-span">Bifează coloanele vizibile. Ascunderea păstrează conținutul. Numele și ordinea se salvează pentru acest eveniment.</p>
      {settings.columns.map((column, index) => <div key={column.id} className="ros-column-setting ros-span"><input type="checkbox" name={`visible-${column.id}`} defaultChecked={column.visible} aria-label={`Afișează ${column.name}`} /><input name={`name-${column.id}`} defaultValue={column.name} aria-label={`Nume coloană ${index + 1}`} required /><button type="button" aria-label={`Coloana ${column.name} la stânga`} disabled={index === 0} onClick={() => { const columns = [...settings.columns]; [columns[index - 1], columns[index]] = [columns[index], columns[index - 1]]; setSettings({ ...settings, columns }); }}><ArrowUp /></button></div>)}
      <button className="ros-span" type="button" onClick={() => setSettings({ ...settings, columns: [...settings.columns, { id: uid(), name: "Coloană nouă", visible: true }] })}><Plus />Adaugă coloană</button>
      {error && <p className="ros-form-error ros-span" role="alert">{error}</p>}
      <button className="primary ros-span" type="submit">Salvează personalizarea</button>
    </form></Dialog>}
  </section>;
}
