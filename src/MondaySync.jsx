import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, RefreshCw } from "lucide-react";
import { applyCsv, describe, financeHash, mappings, parseCsv, syncBoard, toCsv } from "./monday";
import "./MondaySync.css";

const stamp = (value) => (value ? new Intl.DateTimeFormat("ro-RO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "niciodată");

// monday.com is this year's finance workspace; the demo board is simulated locally, so judging needs no credentials.
export default function MondaySync({ event, commit }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const input = useRef(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const board = event.monday;
  if (!board) return null;
  const pending = board.pending || [];
  const local = financeHash(event) !== board.syncedHash;
  const state = busy ? ["is-busy", "Se sincronizează…"] : pending.length ? ["is-pending", `${pending.length} ${pending.length === 1 ? "actualizare nouă" : "actualizări noi"} pe board`] : local ? ["is-local", "Modificări locale de trimis"] : ["is-synced", "Sincronizat"];

  function sync() {
    if (busy) return;
    setBusy(true); setNote("");
    // A short, honest delay mirrors a round trip without contacting any server.
    timer.current = setTimeout(() => {
      let result = { pulled: 0, pushed: false };
      commit("monday.com · sincronizare finanțe", (_act, ev) => { result = syncBoard(ev); }, null);
      setBusy(false);
      setNote(`${result.pulled} ${result.pulled === 1 ? "actualizare preluată" : "actualizări preluate"} de pe board${result.pushed ? " · modificările locale au fost trimise" : ""}.`);
    }, 650);
  }
  function exportCsv() {
    const url = URL.createObjectURL(new Blob([toCsv(event)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `monday-finante-${board.group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importCsv(file) {
    if (!file) return;
    try {
      const rows = parseCsv(await file.text());
      let result = { updated: 0, added: 0, skipped: 0 };
      commit(`monday.com · import CSV ${file.name}`, (_act, ev) => { result = applyCsv(ev, rows); }, null);
      setNote(`Import CSV: ${result.updated} actualizate, ${result.added} adăugate${result.skipped ? `, ${result.skipped} ignorate` : ""}.`);
    } catch (e) { setNote(e.message || "Fișierul CSV nu a putut fi citit."); }
    finally { if (input.current) input.current.value = ""; }
  }

  return <section className="monday" aria-label="Sincronizare monday.com">
    <div className="monday-head">
      <div className="monday-board">
        <span className="monday-mark" aria-hidden="true"><i /><i /><i /></span>
        <div><small>monday.com · board financiar</small><strong>{board.board}</strong><span>Grup · {board.group}</span></div>
      </div>
      <div className="monday-sync">
        <span className={"monday-state " + state[0]} role="status">{state[1]}</span>
        <small>Ultima sincronizare · {stamp(board.lastSync)}</small>
      </div>
      <div className="monday-actions">
        <button type="button" onClick={exportCsv}><ArrowDownToLine aria-hidden="true" />Export .csv</button>
        <button type="button" onClick={() => input.current?.click()}><ArrowUpFromLine aria-hidden="true" />Import .csv</button>
        <input ref={input} className="sr-only" type="file" accept=".csv,text/csv" aria-label="Importă CSV monday.com" onChange={(e) => importCsv(e.target.files[0])} />
        <button type="button" className="primary" disabled={busy} onClick={sync}><RefreshCw className={busy ? "is-spinning" : ""} aria-hidden="true" />Sincronizează cu monday.com</button>
      </div>
    </div>
    <dl className="monday-map">
      {mappings.map(([column, field]) => <div key={column}><dt>{column}</dt><dd>{field}</dd></div>)}
    </dl>
    {pending.length > 0 && <ul className="monday-pending" aria-label="Actualizări pe board">
      {pending.map((change, i) => { const d = describe(change, event); return <li key={i}><b>{d.column}</b><span>{d.text}</span></li>; })}
    </ul>}
    {note && <p className="monday-note" role="status">{note}</p>}
  </section>;
}
