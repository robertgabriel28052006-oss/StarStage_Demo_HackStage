import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize, Pencil } from "lucide-react";
import { clockLabel, durationLabel } from "./rundown";

const PAGE_SIZE = 6;
const clockParts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone: "Europe/Bucharest" });
function secondsOfDay(time) {
  const [h, m, s] = clockParts.format(time).split(":").map(Number);
  return h * 3600 + m * 60 + s;
}
export default function RunOfShowScreen({ event, rundown, rows, live, elapsed, onEdit, onBack, canEdit }) {
  const root = useRef(null);
  const [paging, setPaging] = useState({ page: 0, activeId: null });
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState("");
  const showElapsed = live && rundown.runtime?.startedAt ? Math.max(0, (now - rundown.runtime.startedAt) / 1000) : elapsed;
  const showTime = live ? live.start + showElapsed : null;
  const drift = live ? Math.round(secondsOfDay(now) - (showTime % 86400)) : 0;
  const activeIndex = rows.findIndex((row) => row.id === live?.id);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = paging.activeId !== (live?.id ?? null) && activeIndex >= 0 ? Math.floor(activeIndex / PAGE_SIZE) : Math.min(paging.page, totalPages - 1);
  const setPage = (page) => setPaging({ page, activeId: live?.id ?? null });
  const visible = rows.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const columns = rundown.columns.filter((column) => column.visible);
  const [eventTitle, ...edition] = event.name.split(/\s+[—–]\s+/);
  const stage = rundown.name.replace(/^Run of Show\s*[·—–-]\s*/i, "");
  const date = new Date(`${event.date} 00:00:00 GMT`).toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  async function fullscreen() {
    try { await root.current.requestFullscreen(); setError(""); }
    catch { setError("Browserul nu a permis afișarea pe tot ecranul."); }
  }
  return <section ref={root} className="ros-screen" aria-label="Run of Show — ecran">
    <div className="ros-screen-tools">
      <button onClick={onBack}><ArrowLeft />Înapoi</button>
      <div>{canEdit && <button onClick={onEdit}><Pencil />Editare</button>}<button onClick={fullscreen}><Maximize />Ecran complet</button></div>
    </div>
    <div className="ros-screen-heading"><div><div className="ros-screen-eyebrow">RUN OF SHOW</div><h1>{eventTitle}</h1><div className="ros-screen-meta"><span>{stage}</span>{edition.length > 0 && <span>{edition.join(" · ")}</span>}<span>{date}</span></div></div><div className="ros-screen-clock"><small>Ora locală · România</small><time>{new Date(now).toLocaleTimeString("ro-RO", { timeZone: "Europe/Bucharest" })}</time>{live ? <div className="ros-screen-showtime"><span>Ora show <b>{clockLabel(Math.floor(showTime))}</b></span><em className={Math.abs(drift) < 60 ? "on-time" : drift > 0 ? "late" : "early"}>{Math.abs(drift) < 60 ? "La timp" : (drift > 0 ? "Întârziere " : "În avans ") + durationLabel(Math.abs(drift))}</em></div> : <div className="ros-screen-showtime"><span>{rows.length && rows.every((row) => row.status === "done") ? "Show încheiat" : <>Start planificat <b>{clockLabel(rows[0]?.start ?? rundown.start)}</b></>}</span></div>}</div></div>
    {error && <p role="alert">{error}</p>}
    <div className="ros-screen-table-wrap">
      <table className="ros-screen-table">
        <caption className="sr-only">Run of Show · {event.name}</caption>
        <thead><tr><th scope="col">#</th><th scope="col">Ora</th><th scope="col">Durată</th><th scope="col">Segment / artist</th><th scope="col">Responsabil</th><th scope="col">Producție</th></tr></thead>
        <tbody>{visible.map((row) => <tr key={row.id} className={[row.id === live?.id ? "ros-screen-active" : row.status === "done" ? "ros-screen-done" : "", row.highlight && "ros-screen-highlight"].filter(Boolean).join(" ") || undefined}>
          <td className="ros-screen-number">{String(row.number).padStart(2,"0")}</td>
          <td className="ros-screen-time"><strong>{clockLabel(row.start)}</strong><small>→ {clockLabel(row.end)}</small></td>
          <td className="ros-screen-duration">{durationLabel(row.duration)}{row.id === live?.id && <strong className={elapsed > row.duration ? "ros-screen-over" : ""}>{elapsed > row.duration ? "+" : ""}{durationLabel(Math.abs(row.duration - elapsed))}<small>{elapsed > row.duration ? "depășire" : "rămas"}</small></strong>}</td>
          <td className="ros-screen-title"><strong>{row.title}</strong><small>{row.id === live?.id ? "ACUM" : row.status === "done" ? "ÎNCHEIAT" : row.type}</small></td>
          <td>{row.owner || "—"}</td>
          <td className="ros-screen-notes">{columns.map((column) => row.cells[column.id] ? <p key={column.id}><b>{column.name}</b> {row.cells[column.id]}</p> : null)}{row.notes && <p>{row.notes}</p>}</td>
        </tr>)}</tbody>
      </table>
      {!rows.length && <div className="ros-screen-empty">Niciun cue în program.</div>}
    </div>
    {totalPages > 1 && <div className="ros-screen-pages"><button aria-label="Pagina anterioară" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></button><span>{currentPage + 1} / {totalPages}</span><button aria-label="Pagina următoare" disabled={currentPage === totalPages - 1} onClick={() => setPage(currentPage + 1)}><ChevronRight /></button></div>}
  </section>;
}
