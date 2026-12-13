import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Maximize, Pencil } from "lucide-react";
import { clockInput, durationLabel, responsibleOf } from "./rundown";
import "./RunOfShowScreen.css";

// Compact rows fit a full page on a 1080p screen; paging still follows the live cue.
const PAGE_SIZE = 10;
const DAY = 86400;
const clockParts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone: "Europe/Bucharest" });
function secondsOfDay(time) {
  const [h, m, s] = clockParts.format(time).split(":").map(Number);
  return h * 3600 + m * 60 + s;
}
// Show-day time; a following day reads as quiet secondary text, never bold.
function Clock({ seconds }) {
  const day = Math.floor(seconds / DAY);
  return <>{clockInput(seconds)}{day !== 0 && <span className="ros-tv-day"> {day > 0 ? "+" : ""}{day} zi</span>}</>;
}

export default function RunOfShowScreen({ event, rundown, rows, live, elapsed, onEdit, onBack, canEdit }) {
  const root = useRef(null);
  const [paging, setPaging] = useState({ page: 0, activeId: null });
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState("");
  const showElapsed = live && rundown.runtime?.startedAt ? Math.max(0, (now - rundown.runtime.startedAt) / 1000) : elapsed;
  const showTime = live ? live.start + showElapsed : null;
  const drift = live ? Math.round(secondsOfDay(now) - (showTime % DAY)) : 0;
  const activeIndex = rows.findIndex((row) => row.id === live?.id);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = paging.activeId !== (live?.id ?? null) && activeIndex >= 0 ? Math.floor(activeIndex / PAGE_SIZE) : Math.min(paging.page, totalPages - 1);
  const setPage = (page) => setPaging({ page, activeId: live?.id ?? null });
  const visible = rows.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const [eventTitle, ...edition] = event.name.split(/\s+[—–]\s+/);
  const stage = rundown.name.replace(/^Run of Show\s*[·—–-]\s*/i, "");
  const date = new Date(`${event.date} 00:00:00 GMT`).toLocaleDateString("ro-RO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const finished = rows.length > 0 && rows.every((row) => row.status === "done");
  const driftState = Math.abs(drift) < 60 ? "on-time" : drift > 0 ? "late" : "early";
  async function fullscreen() {
    try { await root.current.requestFullscreen(); setError(""); }
    catch { setError("Browserul nu a permis afișarea pe tot ecranul."); }
  }
  const state = (row) => (row.id === live?.id ? "live" : row.status === "done" ? "done" : "next");
  return <section ref={root} className="ros-screen" aria-label="Run of Show, ecran">
    <div className="ros-screen-tools">
      <button type="button" onClick={onBack}><ArrowLeft />Înapoi</button>
      <div>{canEdit && <button type="button" onClick={onEdit}><Pencil />Editare</button>}<button type="button" onClick={fullscreen}><Maximize />Ecran complet</button></div>
    </div>

    <header className="ros-tv-head">
      <div className="ros-tv-event">
        <h1>{eventTitle}</h1>
        <p>{[stage, ...edition, date].filter(Boolean).join(" · ")}</p>
      </div>
      <div className="ros-tv-status">
        {live
          ? <><span>Ora show <b><Clock seconds={Math.floor(showTime)} /></b></span><span className={"ros-tv-drift is-" + driftState}>{driftState === "on-time" ? "La timp" : (drift > 0 ? "Întârziere " : "În avans ") + durationLabel(Math.abs(drift))}</span></>
          : <span>{finished ? "Standby" : <>Start planificat <b><Clock seconds={rows[0]?.start ?? rundown.start} /></b></>}</span>}
      </div>
      <time className="ros-tv-clock" aria-label="Ora locală, România">{new Date(now).toLocaleTimeString("ro-RO", { timeZone: "Europe/Bucharest" })}</time>
    </header>

    {error && <p className="ros-tv-error" role="alert">{error}</p>}
    <div className="ros-screen-table-wrap">
      <table className="ros-screen-table">
        <caption className="sr-only">Run of Show · {event.name}</caption>
        <colgroup><col className="c-num" /><col className="c-time" /><col className="c-dur" /><col className="c-title" /><col className="c-owner" /></colgroup>
        <thead><tr><th scope="col">#</th><th scope="col">Ora</th><th scope="col">Durată</th><th scope="col">Segment / artist</th><th scope="col">Responsabil</th></tr></thead>
        <tbody>{visible.map((row) => {
          const s = state(row);
          const over = s === "live" && elapsed > row.duration;
          return <tr key={row.id} className={["is-" + s, row.highlight && "is-highlight"].filter(Boolean).join(" ")} aria-current={s === "live" ? "step" : undefined}>
            <td className="ros-tv-num"><span className="ros-tv-mark" aria-hidden="true">{s === "done" && <Check />}</span>{String(row.number).padStart(2, "0")}</td>
            <td className="ros-tv-time"><b><Clock seconds={row.start} /></b><small><Clock seconds={row.end} /></small></td>
            <td className="ros-tv-dur">{durationLabel(row.duration)}{s === "live" && <small className={over ? "is-over" : ""}>{over ? "+" : ""}{durationLabel(Math.abs(row.duration - elapsed))} <span className="ros-tv-unit">{over ? "depășire" : "rămas"}</span></small>}</td>
            <td className="ros-tv-title"><strong>{s === "live" && <span className="ros-tv-onair" aria-label="În desfășurare"><i aria-hidden="true" />LIVE</span>}{row.title}</strong><small>{s === "done" ? "Încheiat" : row.type}{row.highlight && <span className="ros-tv-flag"> · Evidențiat</span>}</small></td>
            <td className="ros-tv-owner">{(() => { const r = responsibleOf(row); return [r.name, r.role].filter(Boolean).join(" · ") || "—"; })()}</td>
          </tr>;
        })}</tbody>
      </table>
      {!rows.length && <div className="ros-screen-empty">Niciun cue în program.</div>}
    </div>
    {totalPages > 1 && <div className="ros-screen-pages"><button type="button" aria-label="Pagina anterioară" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft /></button><span>{currentPage + 1} / {totalPages}</span><button type="button" aria-label="Pagina următoare" disabled={currentPage === totalPages - 1} onClick={() => setPage(currentPage + 1)}><ChevronRight /></button></div>}
  </section>;
}
