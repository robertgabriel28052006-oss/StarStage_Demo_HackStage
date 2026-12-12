import { lazy, Suspense, useEffect, useState, useRef, memo } from "react";
import {
  Star,
  Moon,
  Sun,
  LayoutDashboard,
  BookOpen,
  History,
  Mic2,
  Users,
  Headphones,
  Radio,
  RotateCcw,
  Plus,
  Pencil,
  X,
  Send,
  Zap,
  CalendarDays,
  Pin,
  Phone,
  Ticket,
  CheckCheck,
  ShieldCheck,
  SlidersHorizontal,
  QrCode,
  ListChecks,
  MessageCircle,
  Droplets,
  CupSoda,
  Layers,
  Snowflake,
  BatteryCharging,
  Activity,
  Check,
  ArrowUpRight,
  Wallet,
  Link2,
  Copy,
  ExternalLink,
} from "lucide-react";

import "./Planner.css";
import "./App.css";
import "./Motion.css";
import "./Dark.css";
import "./Theme.css";
import { translate as tr, passStatus } from "./labels";
const RunOfShow = lazy(() => import("./RunOfShow"));
const RiderDocuments = lazy(() => import("./RiderDocuments"));
import RiderSheet from "./RiderSheet";
import TeamList from "./TeamList";
import ArtistPicker from "./ArtistPicker";
import Guide from "./Guide";
import ArtistHome from "./ArtistHome";
import { seedFinance, upgradeFinance } from "./money";
import { resolveRundown } from "./rundown";
const Finance = lazy(() => import("./Finance"));

const KEY = "stagepass.ro.workspace.v1";
const LOG_LIMIT = 500;
const roles = [{ id: 3, name: "Organizator", icon: Radio }, { id: 1, name: "Manager", icon: Users }, { id: 2, name: "Echipă", icon: Headphones }, { id: 0, name: "Artist", icon: Mic2 }];
const zones = [
  "ARTIST GUEST",
  "BACKSTAGE",
  "STAGE / SOUNDCHECK",
  "AAA / All Access",
];
const groups = ["Dancers", "Band / DJ", "Technical Crew", "PR / Media"];
const categories = [
  "Technical & Stage",
  "Hospitality & Green Room",
  "Wardrobe / Styling",
  "Content / Media",
];
const steps = [
  "Requested",
  "Confirmed",
  "Alternative Proposed",
  "Ready in Green Room",
  "Ready on Stage",
];
const shortcuts = [
  "Apă plată",
  "Ceai cu miere",
  "Prosoape",
  "Gheață",
  "Încărcător",
  "Verificare microfon / IEM",
];
const locations = ["Green Room A", "Side Stage", "Tour Bus"];
const uid = () => crypto.randomUUID().slice(0, 13).toUpperCase();
const passId = () => "SP-" + uid();
const minutes = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
const pad = (n) => String(n).padStart(2, "0");
const time = (n) =>
  pad(((Math.floor(n / 60) % 24) + 24) % 24) + ":" + pad(((n % 60) + 60) % 60);
const display = (n) =>
  time(n) +
  (n < 0
    ? " " + Math.floor(n / 1440)
    : n >= 1440
      ? " +" + Math.floor(n / 1440)
      : "");
const stamp = () =>
  new Date().toLocaleTimeString("ro-RO", { timeZone: "Europe/Bucharest" });
const active = (p) => !["Rejected", "Revoked"].includes(p.status);
const valid = (p) => ["Approved", "Checked-In"].includes(p.status);
const count = (a, kind) => a[kind].filter(active).length;
const show = (a) => a.calls.find((c) => c.show);
const showTime = (a) => (show(a) ? display(show(a).at) : "TBD");
const managerOf = (a) => a.contacts.find((c) => /tour manager|manager artist/i.test(c.role)) || a.contacts.find((c) => /manager/i.test(c.role) && !/production|stage/i.test(c.role));
const tel = (phone) => "tel:" + String(phone || "").replace(/[^+0-9]/g, "");
const stageOf = (a) => a.stage || a.calls.find((c) => /stage|scen/i.test(c.note || ""))?.note || "";
const palette = {
  Cazare: "#8d80b3",
  Masă: "#7895b6",
  Repetiții: "#7d92b8",
  Studio: "#629aa7",
  Deplasare: "#61978f",
  "Concert / Press": "#a77b99",
  Production: "#7989a9",
};
const DAY = 1440;
const dateOf = (event, d) =>
  new Date(Date.parse(event.date + " 00:00:00 GMT") + d * 86400000)
    .toISOString()
    .slice(0, 10);
const dateLabel = (event, d) =>
  new Date(dateOf(event, d)).toLocaleDateString("ro-RO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const duration = (n) =>
  [n >= 60 ? Math.floor(n / 60) + "h" : "", n % 60 ? (n % 60) + "m" : ""]
    .filter(Boolean)
    .join(" ");
// Preloaded rider for the demo: served from public/demo, so it survives "Reset demo" and needs no upload.
const demoDocument = { id: "demo-day-2-docx", name: "DAY 2.docx", size: 24752, hash: "demo-day-2-docx", src: "demo/DAY 2.docx", demo: true, artistId: "", createdAt: "2027-06-01T09:00:00.000Z" };
function enrich(events) {
  for (const [index, event] of events.entries()) {
    if (!event.demoDocVersion) {
      if (index === 0 && !(event.documents || []).some((doc) => doc.id === demoDocument.id)) event.documents = [{ ...demoDocument }, ...(event.documents || [])];
      event.demoDocVersion = 1;
    }
    if (!event.hospitalityExampleVersion) {
      if (["Bucharest Arena Fest — Mainstage Day 1", "Summer Coast Festival — Night 2"].includes(event.name)) {
        const demoArtist = event.acts.find((act) => act.name === 'MIRA');
        if (demoArtist) {
          const examples = [
            '24 × sticle de apă plată, 500 ml, la temperatura camerei',
            '12 × sticle de apă minerală, 500 ml, reci',
            '10 × prosoape albe, curate, pentru mâini',
            '6 × prosoape albe de baie',
            '1 × platou de fructe de sezon, spălate și porționate',
            '8 × sandvișuri, dintre care 2 vegetariene',
            '1 × fierbător cu ceai de mentă, miere și lămâie',
            '10 × cafele, cu lapte și alternativă vegetală',
            '1 × frapieră cu gheață și clește',
            '20 × pahare, 20 × seturi de tacâmuri și șervețele',
          ];
          for (const [i, name] of examples.entries()) {
            const id = `hospitality-example-v1-${demoArtist.id}-${i}`;
            if (!demoArtist.riders.some((row) => row.id === id)) demoArtist.riders.push({ id, name, category: 'Hospitality & Green Room', tech: false, status: 'Requested', notes: '' });
          }
        }
      }
      event.hospitalityExampleVersion = 1;
    }
    if (!event.financeVersion) seedFinance(event);
    else upgradeFinance(event);
    for (const act of event.acts) {
      for (const request of act.requests) {
        if (request.from === act.name) request.from = "Manager";
      }
      for (const call of act.calls) {
        if (["#ffc45c", "#a3e635"].includes(call.color)) call.color = palette[call.category] || "#7895b6";
        delete call.artist;
      }
    }
    if (event.calendarVersion) continue;
    event.calendarVersion = 1;
    event.importCleanupVersion = 1;
    const coast = index === 1;
    const hotel = coast
      ? { place: "Hotel Iaki · Mamaia", address: "Bd. Mamaia 411, Constanța" }
      : { place: "Hotel Caro", address: "Bd. Barbu Văcărescu 164A, București" };
    const venue = {
      place: event.venue,
      address: coast
        ? "Portul Tomis, Constanța"
        : "Bd. Basarabia 37–39, București",
    };
    for (const [i, x] of event.acts.entries()) {
      const sample =
        i < 2 &&
        x.calls.some(
          (c) =>
            c.name === "Lobby Call" &&
            c.note === (coast ? "Hotel Continental" : "Hotel Caro"),
        );
      for (const c of x.calls) {
        const [category, length] = {
          "Lobby Call": ["Deplasare", 45],
          Arrival: ["Deplasare", 30],
          "Load-In": ["Production", 60],
          Soundcheck: ["Repetiții", 60],
          Doors: ["Production", 30],
          "Set Time": ["Concert / Press", i ? 45 : 60],
          "Curfew / Load-Out": ["Production", 45],
        }[c.name] || ["Production", 30];
        Object.assign(c, {
          category,
          color: palette[category],
          length,
          team: true,
          ops: true,
          ...(sample
            ? c.name === "Lobby Call"
              ? {
                  ...hotel,
                  place: c.note,
                  address: coast
                    ? "Str. Mircea cel Bătrân 39B–41, Constanța"
                    : hotel.address,
                }
              : { ...venue, room: x.notes }
            : {}),
        });
      }
      if (!sample) continue;
      const stay = {
        ...hotel,
        room: i ? "Etaj 2 · Camera 214" : "Etaj 3 · Camera 308",
        window: "Early check-in 09:00 · Check-out 11:00 (+1)",
      };
      function add(name, at, length, category, location, note, team = true) {
        x.calls.push({
          name,
          at,
          length,
          category,
          color: palette[category],
          id: uid(),
          ...location,
          note,
          team,
          ops: false,
        });
      }
      add(
        "Hotel check-in",
        540,
        60,
        "Cazare",
        stay,
        "Cheile sunt la recepție pe numele echipei.",
      );
      add(
        "Mic dejun",
        600,
        45,
        "Masă",
        { ...hotel, room: "Restaurant · Parter" },
        "Bufet pentru echipă",
      );
      add(
        i ? "Repetiție acustică" : "Studio session",
        660,
        90,
        i ? "Repetiții" : "Studio",
        {
          place: coast ? "Studio Tomis" : "Studio Floreasca",
          address: coast
            ? "Bd. Tomis 97, Constanța"
            : "Calea Floreasca 111, București",
          room: "Studio B · Etaj 1",
        },
        "Înregistrare live pentru radio",
      );
      add(
        "Prânz",
        765,
        60,
        "Masă",
        { ...hotel, room: "Terasă" },
        "Meniu vegetarian disponibil",
      );
      add(
        "Transfer la hotel",
        coast ? 1515 : 1440,
        45,
        "Deplasare",
        { ...hotel, room: "Minibus · Ieșire artiști" },
        "Plecare după load-out",
      );
      add(
        "Hotel check-out",
        DAY + 600,
        60,
        "Cazare",
        stay,
        "Predare chei la recepție",
      );
      add(
        "Interviu radio",
        DAY + 720,
        45,
        "Concert / Press",
        { ...hotel, room: "Lobby" },
        "Interviu telefonic cu echipa de presă",
        false,
      );
      add(
        "Repetiții",
        2 * DAY + 840,
        90,
        "Repetiții",
        venue,
        "Pregătire pentru următorul concert",
      );
    }
  }
  return events;
}
function lanes(rows) {
  let group = [],
    ends = [],
    edge = 0;
  for (const row of rows) {
    if (row.start >= edge) {
      group = [];
      ends = [];
    }
    let lane = ends.findIndex((t) => t <= row.start);
    if (lane < 0) lane = ends.length;
    ends[lane] = Math.max(row.end, row.start + 30);
    edge = Math.max(edge, ends[lane]);
    row.lane = lane;
    group.push(row);
    for (const item of group) item.width = ends.length;
  }
  return rows;
}
function Inspector({ row, event, staff, editCall, delay, close }) {
  const { c, x } = row;
  const [copy, setCopy] = useState("Copiază adresa");
  const address = [c.place, c.address].filter(Boolean).join(", ");
  const link = /^https?:\/\//i.test(c.map || "")
    ? c.map
    : "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(address);
  return (
    <Modal title={c.name} close={close}>
      <div className="inspect stack" style={{ "--tone": c.color }}>
        <div className="type">
          {tr(c.category)} · {x.name}
        </div>
        <strong>
          {dateLabel(event, Math.floor(c.at / DAY))} · {time(c.at)} –{" "}
          {time(c.at + c.length)}{" "}
          {Math.floor((c.at + c.length) / DAY) > Math.floor(c.at / DAY) &&
            dateLabel(event, Math.floor((c.at + c.length) / DAY))}
        </strong>
        {address && (
          <div>
            <small>
              {c.category === "Cazare" ? "Cazare echipă" : "Locație"}
            </small>
            <strong>{c.place}</strong>
            <div>{c.address}</div>
          </div>
        )}
        {c.room && (
          <div>
            <small>Cameră / etaj / poartă / PIN</small>
            {c.room}
          </div>
        )}
        {c.window && (
          <div>
            <small>Sosire / plecare</small>
            {c.window}
          </div>
        )}
        {c.note && <div className="description">{c.note}</div>}
        <div className="wrap">
          {(address || c.map) && (
            <a href={link} target="_blank" rel="noreferrer">
              Deschide harta <ArrowUpRight />
            </a>
          )}
          {address && (
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(address);
                  setCopy("Copiat");
                } catch {
                  setCopy("Selectează adresa de mai sus");
                }
              }}
            >
              {copy}
            </button>
          )}
        </div>
        {staff && (
          <>
            <button
              className="primary"
              onClick={() => {
                close();
                editCall(c, x);
              }}
            >
              <Pencil />
              Editează activitatea
            </button>
            <small>
              Decalează această activitate și următoarele{" "}
              {row.master ? "pentru întregul eveniment" : "pentru " + x.name}
            </small>
            <div className="wrap">
              {[10, 15].map((n) => (
                <button
                  key={n}
                  onClick={() => {
                    delay(c.at, n);
                    close();
                  }}
                >
                  +{n}m
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
function Calendar({ event, a, role, person, editCall, delay, moveCall, children }) {
  const staff = role === 1 || role === 3,
    master = role === 3;
  const [view, setView] = useState(() =>
    window.innerWidth < 760 ? "Agenda" : "Day",
  );
  const [day, setDay] = useState(0),
    [filter, setFilter] = useState(""),
    [selected, select] = useState("");
  const dragging = useRef(null);
  const span = view === "Week" ? 7 : view === "3 days" ? 3 : 1;
  const rows = (master ? event.acts : [a])
    .flatMap((x) =>
      x.calls
        .filter(
          (c) =>
            role === 1 ||
            role === 0 ||
            (master
              ? c.ops
              : person && (c.team || c.members?.includes(person.id))),
        )
        .map((c) => ({ x, c, master })),
    )
    .sort((l, r) => l.c.at - r.c.at);
  const current = rows.find(({ c }) => c.id === selected);
  const types = new Map(rows.map(({ c }) => [c.category, c.color]));
  const days = Array.from({ length: span }, (_, i) => day + i);
  const visible = rows.filter(
    ({ c }) =>
      (!filter || !types.has(filter) || filter === c.category) &&
      c.at < (day + span) * DAY &&
      c.at + c.length > day * DAY,
  );
  const columns = days.map((d) =>
    lanes(
      visible
        .filter(({ c }) => c.at < (d + 1) * DAY && c.at + c.length > d * DAY)
        .map((row) => ({
          ...row,
          start: Math.max(0, row.c.at - d * DAY),
          end: Math.min(DAY, row.c.at + row.c.length - d * DAY),
        })),
    ),
  );
  const start = Math.min(
    8,
    ...columns.flat().map((b) => Math.floor(b.start / 60)),
  );
  const hours = Array.from({ length: 24 - start }, (_, i) => start + i);

  const canvas = useRef(null);
  const firstHour = Math.floor(
    (columns.find((col) => col.length)?.[0].start ?? 480) / 60,
  );
  const scrolled = useRef("");
  useEffect(() => {
    const key = day + "/" + view + "/" + filter;
    if (scrolled.current === key) return;
    scrolled.current = key;
    const el = canvas.current;
    const hour = el.querySelector(".hour");
    if (hour)
      el.scrollTop = Math.max(0, firstHour - start - 0.5) * hour.offsetHeight;
  }, [day, view, filter, firstHour, start]);
  const [compact, setCompact] = useState(() => window.innerWidth < 760);
  useEffect(() => {
    const resize = () => setCompact(window.innerWidth < 760);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const grouped =
    compact && (span > 1 || columns.flat().some((row) => row.width > 4));
  const totals = new Map();
  for (const { c, start, end } of columns.flat())
    totals.set(c.category, (totals.get(c.category) || 0) + end - start);
  const total = [...totals.values()].reduce((s, n) => s + n, 0);
  const [timestamp, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const now = new Date(timestamp).toLocaleString("sv-SE", {
    timeZone: "Europe/Bucharest",
  });
  const clock =
    (Date.parse(now.slice(0, 10)) - Date.parse(dateOf(event, 0))) / 60000 +
    minutes(now.slice(11, 16));
  const upcoming = visible
    .filter(({ c }) => c.at + c.length > clock)
    .slice(0, 3);
  const stay =
    rows.find(
      ({ c }) =>
        c.category === "Cazare" && c.at >= day * DAY && c.at < (day + 1) * DAY,
    ) || rows.find(({ c }) => c.category === "Cazare");
  function grab(e, x, c) {
    if (!staff || e.button !== 0) return;
    const el = e.currentTarget,
      scroller = canvas.current,
      tracks = [...scroller.querySelectorAll(".track")],
      origin = tracks.indexOf(el.parentElement);
    if (origin < 0) return;
    const rects = tracks.map((t) => t.getBoundingClientRect()),
      perMin = rects[origin].height / (hours.length * 60),
      sx = e.clientX,
      sy = e.clientY,
      d = { px: sx, py: sy, top: scroller.scrollTop, at: c.at, moved: false, frame: 0, speed: 0 };
    dragging.current = false;
    const place = () => {
      const dy = d.py - sy + scroller.scrollTop - d.top;
      if (!d.moved && Math.hypot(d.px - sx, dy) < 4) return;
      if (!d.moved) {
        d.moved = true;
        el.classList.add("is-dragging");
        document.body.classList.add("is-dragging");
      }
      const first = rects[0].left, last = rects.at(-1).right, width = rects[0].width;
      let col = rects.findIndex((r) => d.px >= r.left && d.px < r.right);
      if (col < 0) col = d.px < first ? (first - d.px > 24 ? -1 : 0) : (d.px - last > 24 ? rects.length : rects.length - 1);
      col = Math.max(-day, col);
      const target = day + col, base = c.at + (col - origin) * DAY;
      const at = Math.min((target + 1) * DAY - c.length, Math.max(target * DAY, base + Math.round(dy / perMin / 5) * 5));
      d.at = at;
      d.target = target;
      const x = col < 0 ? first - rects[origin].left - width * 0.35 : col >= rects.length ? last - rects[origin].right + width * 0.35 : rects[col].left - rects[origin].left;
      el.style.transform = `translate3d(${x}px,${(at - base) * perMin}px,0)`;
      el.dataset.time = time(at) + (target !== day + origin || span > 1 ? " · " + dateLabel(event, target) : "");
    };
    const scroll = () => {
      d.frame = 0;
      if (!d.speed) return;
      scroller.scrollTop += d.speed;
      place();
      d.frame = requestAnimationFrame(scroll);
    };
    const move = (ev) => {
      d.px = ev.clientX;
      d.py = ev.clientY;
      const box = scroller.getBoundingClientRect(),
        edge = 56;
      d.speed = ev.clientY < box.top + edge ? -Math.ceil((box.top + edge - ev.clientY) / 4) : ev.clientY > box.bottom - edge ? Math.ceil((ev.clientY - box.bottom + edge) / 4) : 0;
      if (d.speed && !d.frame) d.frame = requestAnimationFrame(scroll);
      place();
    };
    const stop = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keydown", cancel);
      cancelAnimationFrame(d.frame);
      document.body.classList.remove("is-dragging");
      el.classList.remove("is-dragging");
      el.style.transform = "";
      delete el.dataset.time;
      dragging.current = d.moved;
      if (d.moved && ev?.type === "pointerup" && d.at !== c.at) {
        moveCall(x, c, d.at);
        if (d.target < day || d.target >= day + span) setDay(d.target);
      }
    };
    const cancel = (ev) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      stop(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keydown", cancel);
  }
  function nudge(e, x, c) {
    if (!staff || !e.altKey) return;
    const step = { ArrowUp: -15, ArrowDown: 15, ArrowLeft: -DAY, ArrowRight: DAY }[e.key];
    if (!step) return;
    e.preventDefault();
    moveCall(x, c, c.at + step);
  }
  const summary = (r) => (
    <button
      key={r.c.id}
      className="preview"
      style={{ "--tone": r.c.color }}
      onClick={() => select(r.c.id)}
    >
      <b>{time(r.c.at)}</b>
      <span>
        {r.c.name}
        <small>{master ? r.x.name : r.c.place}</small>
      </span>
    </button>
  );
  return (
    <section className="calendar">
      <div className="tools wrap">
        <div className="row">
          <button
            aria-label="Perioada anterioară"
            onClick={() => setDay(day - span)}
          >
            ‹
          </button>
          <button
            className="period"
            title="Revino la ziua spectacolului"
            onClick={() => setDay(0)}
          >
            {dateLabel(event, day)}
            {span > 1 ? " – " + dateLabel(event, day + span - 1).slice(5) : ""}
          </button>
          <button aria-label="Perioada următoare" onClick={() => setDay(day + span)}>
            ›
          </button>
        </div>
        {staff && (
          <button
            className="primary"
            onClick={() => editCall(null, a, day * DAY + 540)}
          >
            <Plus />
            Activitate
          </button>
        )}
        <div className="modes">
          {["Day", "3 days", "Week", "Agenda"].map((v) => (
            <button
              key={v}
              aria-pressed={v === view}
              onClick={() => setView(v)}
            >
              {tr(v)}
            </button>
          ))}
        </div>
      </div>
      <div className="filters">
        <button aria-pressed={!filter} onClick={() => setFilter("")}>
          Toate
        </button>
        {[...types].map(([t, color]) => (
          <button
            key={t}
            style={{ "--tone": color }}
            aria-pressed={filter === t}
            onClick={() => setFilter(filter === t ? "" : t)}
          >
            <i />
            {tr(t)}
          </button>
        ))}
      </div>
      {person?.call && role === 2 && (
        <strong>Ora de prezentare · {person.call}</strong>
      )}
      <div className="planner">
        <div
          ref={canvas}
          className="canvas"
          key={day + view + filter + compact}
        >
          {view === "Agenda" || grouped ? (
            <div>
              {columns.map((col, i) => (
                <div key={i}>
                  {grouped && (
                    <h3>
                      {dateLabel(event, day + i)} · {col.length} calls
                    </h3>
                  )}
                  {col.map(({ c, x, start, end }) => (
                    <button
                      className="agenda"
                      key={c.id}
                      style={{ "--tone": c.color }}
                      onClick={() => select(c.id)}
                    >
                      <b>
                        {time(start)}
                        <small>{end === DAY ? "24:00" : time(end)}</small>
                      </b>
                      <span>
                        {c.name}
                        <small>
                          {master ? x.name + " · " : ""}
                          {c.place || c.note}
                        </small>
                      </span>
                      <ArrowUpRight />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div
              className="matrix"
              style={{
                gridTemplateColumns: "46px repeat(" + span + ", minmax(0,1fr))",
              }}
            >
              <div>
                <div className="cap">RO</div>
                {hours.map((h) => (
                  <div className="hour" key={h}>
                    {pad(h)}:00
                  </div>
                ))}
              </div>
              {columns.map((col, i) => (
                <div key={i}>
                  <div className="cap">
                    {dateLabel(event, day + i).slice(0, span === 7 ? 7 : 13)}
                  </div>
                  <div className="track">
                    {hours.map((h) =>
                      staff ? (
                        <button
                          key={h}
                          className="empty"
                          aria-label={
                            "Add at " + h + ":00 " + dateLabel(event, day + i)
                          }
                          onClick={() =>
                            editCall(null, a, (day + i) * DAY + h * 60)
                          }
                        />
                      ) : (
                        <div key={h} className="empty" />
                      ),
                    )}
                    {col.map(({ c, x, start: s, end, lane, width }) => (
                      <button
                        key={c.id}
                        className={"block" + (staff ? " movable" : "")}
                        aria-label={x.name + " " + time(s) + " " + c.name}
                        aria-keyshortcuts={staff ? "Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight" : undefined}
                        onPointerDown={(e) => grab(e, x, c)}
                        onKeyDown={(e) => nudge(e, x, c)}
                        title={time(s) + " · " + x.name + " · " + c.name}
                        style={{
                          "--tone": c.color,
                          top:
                            (((s - start * 60) / 60) * 100) / hours.length +
                            "%",
                          height: (((end - s) / 60) * 100) / hours.length + "%",
                          left: (lane / width) * 100 + "%",
                          width: 100 / width + "%",
                        }}
                        onClick={() => {
                          if (dragging.current) dragging.current = false;
                          else select(c.id);
                        }}
                      >
                        <b>
                          {time(s)} {master && x.name}
                        </b>
                        <span>{c.name}</span>
                        {end - s >= 50 && <small>{c.place || c.note}</small>}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {!visible.length && (
            <small className="nothing">Nicio activitate pentru filtrele alese</small>
          )}
        </div>
        <div className="breakdown">
          {stay && !master && (
            <button className="stay" onClick={() => select(stay.c.id)}>
              <Pin />
              <span>
                Cazare echipă<small>{stay.c.place || stay.c.name}</small>
              </span>
            </button>
          )}
          <h3>Urmează în program</h3>
          {upcoming.length ? (
            upcoming.map(summary)
          ) : (
            <small>Nu mai sunt activități în această perioadă</small>
          )}
          <h3>Timp pe categorii · {duration(total) || "0m"}</h3>
          <div className="bar">
            {[...totals].map(([t, n]) => (
              <span key={t} style={{ background: types.get(t), flex: n }} />
            ))}
          </div>
          {[...totals].map(([t, n]) => (
            <div className="row split" key={t}>
              <i style={{ background: types.get(t) }} />
              <span className="grow">{tr(t)}</span>
              {duration(n)}
            </div>
          ))}
          {children}
        </div>
      </div>
      {current && (
        <Inspector
          key={selected}
          row={current}
          event={event}
          staff={staff}
          editCall={editCall}
          delay={delay}
          close={() => select("")}
        />
      )}
    </section>
  );
}
function talent(name, format) {
  return {
    id: uid(),
    name,
    format,
    crewLimit: 8,
    guestLimit: 5,
    delay: 0,
    arrival: "En Route",
    eta: "",
    notes: "",
    crew: [],
    guest: [],
    calls: [],
    riders: [],
    requests: [],
    contacts: [],
    support: [],
  };
}
// Event teams the organizer assigns to an artist (separate from the artist's own touring crew).
// Each team is reached through its coordinator; meeting times live in the schedule, not here.
const teamTypes = ["Echipa machiaj", "Echipa garderobă / dress", "Echipa sunet & tehnic", "Echipa lumini", "Echipa scenă"];
function supportSeed(alt) {
  const rows = alt
    ? [["Echipa machiaj", "Machiaj și coafură înainte de concert", "Larisa Enache"], ["Echipa sunet & tehnic", "FOH, monitoare și backline acustic", "Victor Iancu"], ["Echipa scenă", "Montaj scaune, prize și schimbarea setului", "Cosmin Badea"]]
    : [["Echipa machiaj", "Machiaj și coafură pentru artistă și dansatori", "Elena Dobre"], ["Echipa garderobă / dress", "Costume, ajustări și schimbări rapide în culise", "Cristina Pop"], ["Echipa sunet & tehnic", "FOH, monitoare in-ear și backline", "Radu Ionescu"], ["Echipa lumini", "Programarea și operarea luminilor pe show", "Alex Mihai"], ["Echipa scenă", "Stage hands, riser tobe și schimbări de set", "Dan Voicu"]];
  return rows.map(([name, purpose, coordinator], i) => ({ id: uid(), name, purpose, coordinator, phone: "+40 731 200 " + String((alt ? 20 : 10) + i).padStart(3, "0") }));
}
function seedAct(coast, alt) {
  const a = talent(
    alt ? "Matei Radu" : "MIRA",
    alt ? "Acoustic trio" : "Pop • Live band & dancers",
  );
  const shift = (coast ? 60 : 0) + (alt ? -105 : 0);
  a.notes = coast
    ? "Gate B · Portul Tomis • Dressing room 2 · PIN 3816"
    : "Gate C · Str. Maior Coravu • Dressing room A · PIN 2846";
  a.arrival = alt ? "On-Site" : "En Route";
  a.eta = alt ? "" : time(990 + shift);
  a.contacts = ["Stage Manager", "Production Manager", "Tour Manager"].map(
    (role, i) => ({
      id: uid(),
      role,
      name: ["Vlad Popescu", "Anca Dobre", alt ? "Paul Ene" : "Irina Stan"][i],
      phone: "+40 721 000 00" + i,
    }),
  );
  a.calls = [
    "Lobby Call",
    "Arrival",
    "Load-In",
    "Soundcheck",
    "Doors",
    "Set Time",
    "Curfew / Load-Out",
  ].map((name, i) => ({
    id: uid(),
    name,
    at:
      [945, 990, 1020, 1080, 1140, 1290, 1395][i] +
      (i === 4 ? Number(coast) * 60 : shift),
    note: [
      coast ? "Hotel Continental" : "Hotel Caro",
      "Artist entrance",
      "Dock 2",
      alt ? "Acoustic stage" : "Mainstage",
      "Public access",
      alt ? "45 min" : "60 min",
      "Production exit",
    ][i],
    show: i === 5,
  }));
  a.crewLimit = alt ? 4 : 8;
  a.support = supportSeed(alt);
  a.crew = (
    alt
      ? ["Sorin Oprea", "Ioana Dinu", "Andrei Lazăr"]
      : [
          "Bianca Marin",
          "Ana Ionescu",
          "Rareș Luca",
          "Mihai Neagu",
          "Daria Ilie",
          "Tudor Pavel",
        ]
  ).map((name, i) => ({
    id: uid(),
    name,
    group: groups[(alt ? [1, 1, 2] : [0, 0, 1, 2, 3, 2])[i]],
    role: (alt
      ? ["Guitar", "Cello", "FOH engineer"]
      : [
          "Lead dancer",
          "Dancer",
          "Live DJ",
          "FOH engineer",
          "Photographer",
          "Monitor engineer",
        ])[i],
    zone: zones[i === 4 ? 1 : 2],
    status:
      i === 5 ? "Pending" : i === 1 || i === 2 ? "Checked-In" : "Approved",
    pass: i === 5 ? "" : passId(),
    presence: i === 0 ? "En Route" : "Not Arrived",
    eta: i === 0 ? time(1000 + shift) : "",
    notes: i === 0 ? "Meet at stage left for line check." : "",
    window: "10:00 – 03:00 (+1)",
  }));
  a.guest = (
    alt ? ["Maria Dinu"] : ["Alex Dumitru", "Ioana Pavel", "Radu Toma"]
  ).map((name, i) => ({
    id: uid(),
    name,
    zone: zones[0],
    status: i === 1 ? "Pending" : "Approved",
    pass: i === 1 ? "" : passId(),
    window: "18:00 – 01:00 (+1)",
  }));
  a.riders = (
    alt
      ? [
          "2 × DPA 4099 for strings",
          "Acoustic DI • Radial J48",
          "Ceai de tei și miere",
        ]
      : [
          "4 × Shure PSM 1000 IEM",
          "Pioneer DJM-A9 + 2 × CDJ-3000",
          "12 × Aqua Carpatica plată",
          "Fructe proaspete și ceai de ghimbir",
        ]
  ).map((name, i) => ({
    name,
    id: uid(),
    category: categories[Number(i >= 2)],
    tech: i < 2,
    status: alt && i < 2 ? steps[4] : steps[i],
  }));
  a.requests = alt
    ? []
    : [
        {
          id: uid(),
          name: "Prosoape curate × 4",
          from: "Manager",
          to: "Runner",
          location: locations[0],
          priority: "Normal",
          status: "On the Way",
          history: [
            "16:12 · Manager · Trimisă",
            "16:14 · Runner · În curs",
          ],
        },
      ];
  return a;
}
function seed() {
  return enrich(
    [
      "Bucharest Arena Fest — Mainstage Day 1",
      "Summer Coast Festival — Night 2",
    ].map((name, i) => ({
      name,
      venue: i ? "Portul Tomis, Constanța" : "Arena Națională, București",
      date: i ? "17 JUL 2027" : "12 JUN 2027",
      acts: [seedAct(i, false), seedAct(i, true)],
      log: [],
    })),
  );
}
function save(events) {
  try {
    localStorage.setItem(KEY, JSON.stringify(events));
    return true;
  } catch {
    return false;
  }
}
function read() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
      const events = JSON.parse(saved);
      if (events.some((e) => !e.importCleanupVersion)) {
        for (const e of events) {
          // Artists created only by rider import (no schedule, team, guests or contacts) are not part of the line-up.
          e.acts = e.acts.filter((x, i) => i < 2 || x.calls.length || x.crew.length || x.guest.length || x.contacts.length || !x.riders.every((r) => r.sourceDocumentId));
          e.importCleanupVersion = 1;
        }
        save(events);
      }
      if (events.some((e) => (e.supportVersion || 0) < 2)) {
        for (const e of events) {
          for (const x of e.acts) if (!x.support?.length || x.support.some((t) => !t.coordinator)) x.support = x.name === "MIRA" ? supportSeed(false) : x.name === "Matei Radu" ? supportSeed(true) : [];
          e.supportVersion = 2;
        }
        save(events);
      }
      if (events.some((e) => !e.calendarVersion || !e.hospitalityExampleVersion || (e.financeVersion || 0) < 2 || !e.demoDocVersion)) {
        enrich(events);
        save(events);
      }
      return events;
    }
    const events = seed();
    localStorage.setItem(KEY, JSON.stringify(events));
    return events;
  } catch {
    return seed();
  }
}

const QR = memo(function QR({ value }) {
  const bytes = [0x40 | (value.length >> 4)];
  let tail = value.length & 15;
  for (const c of value) {
    const n = c.charCodeAt(0);
    bytes.push(tail * 16 + (n >> 4));
    tail = n & 15;
  }
  bytes.push(tail * 16);
  for (let i = 0; bytes.length < 19; i++) bytes.push(i % 2 ? 17 : 236);
  function mul(x, y) {
    let z = 0;
    while (y) {
      if (y & 1) z ^= x;
      x = (x << 1) ^ (x & 128 ? 285 : 0);
      y >>= 1;
    }
    return z;
  }
  const ecc = Array(7).fill(0);
  for (const b of bytes) {
    const f = b ^ ecc.shift();
    ecc.push(0);
    [127, 122, 154, 164, 11, 68, 117].forEach((g, i) => (ecc[i] ^= mul(f, g)));
  }
  const bits = bytes
    .concat(ecc)
    .flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1));
  const grid = Array.from({ length: 21 }, () => Array(21).fill(null));
  for (let i = 0; i < 21; i++) grid[i][6] = grid[6][i] = 1 - (i % 2);
  for (const [x, y] of [
    [3, 3],
    [17, 3],
    [3, 17],
  ])
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++) {
        const d = Math.max(Math.abs(j), Math.abs(i));
        if (grid[y + j] && x + i >= 0 && x + i < 21)
          grid[y + j][x + i] = d !== 2 && d !== 4;
      }
  for (let i = 0; i < 15; i++) {
    const v = (0x77c4 >> i) & 1;
    if (i < 8) grid[i < 6 ? i : i + 1][8] = v;
    else grid[8][i === 8 ? 7 : 14 - i] = v;
    if (i < 8) grid[8][20 - i] = v;
    else grid[6 + i][8] = v;
  }
  grid[13][8] = 1;
  let k = 0,
    up = true;
  for (let r = 20; r > 0; r -= 2) {
    if (r === 6) r--;
    for (let j = 0; j < 21; j++)
      for (const x of [r, r - 1]) {
        const y = up ? 20 - j : j;
        if (grid[y][x] === null)
          grid[y][x] = bits[k++] ^ Number((x + y) % 2 === 0);
      }
    up = !up;
  }
  return (
    <svg
      className="qr"
      role="img"
      aria-label={"QR " + value}
      viewBox="-4 -4 29 29"
      shapeRendering="crispEdges"
    >
      <path
        d={grid
          .map((row, y) =>
            row
              .map((v, x) => (v ? "M" + x + " " + y + "h1v1h-1z" : ""))
              .join(""),
          )
          .join("")}
      />
    </svg>
  );
});
function Clock() {
  const [now, set] = useState(stamp);
  useEffect(() => {
    const t = setInterval(() => set(stamp()), 1000);
    return () => clearInterval(t);
  }, []);
  return <b>{now} RO</b>;
}
function Badge({ children, pass }) {
  return (
    <span
      className={
        "badge " +
        (/urgent|reject|revok/i.test(children)
          ? "red"
          : /approved|delivered|ready|checked|on-site|confirmed/i.test(children)
            ? "green"
            : /pending|sent|alternative|route/i.test(children)
              ? "amber"
              : "")
      }
    >
      {pass ? passStatus(children) : tr(children)}
    </span>
  );
}
function Panel({ icon: Icon, title, action, children }) {
  return (
    <section>
      <div className="row head">
        <Icon />
        <h2>{tr(title)}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
function Edit({ onClick, title = "Editează" }) {
  return (
    <button className="flat" title={title} aria-label={title} onClick={onClick}>
      <Pencil />
    </button>
  );
}
function Modal({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    if (matchMedia("(hover: hover)").matches) d.querySelector("form input:not([type=hidden]):not([type=checkbox]), form select, form textarea")?.focus({ preventScroll: true });
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="row head">
        <h2>{tr(title)}</h2>
        <button aria-label="Închide" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Field({ field, data }) {
  const [key, label, type, options] = field;
  const props = {
    name: key,
    defaultValue: data[key] ?? "",
    required: label.endsWith("*"),
  };
  return (
    <label>
      {tr(label)}
      {type === "check" ? (
        <input type="checkbox" name={key} defaultChecked={data[key]} />
      ) : type === "area" ? (
        <textarea {...props} />
      ) : type === "select" ? (
        <select {...props}>
          {options.map((s) => (
            <option key={s} value={s}>{tr(s)}</option>
          ))}
        </select>
      ) : (
        <input
          {...props}
          type={type || "text"}
          min={type === "number" ? 0 : undefined}
          onChange={
            key === "category" && data.colors
              ? (e) => {
                  const color = data.colors[e.target.value];
                  if (typeof color === "string")
                    e.target.form.elements.namedItem("color").value = color;
                }
              : undefined
          }
          list={options ? key + "-list" : undefined}
        />
      )}
      {options && type !== "select" && (
        <datalist id={key + "-list"}>
          {options.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
    </label>
  );
}
const values = (form) =>
  Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
function Editor({ config, close }) {
  const [error, setError] = useState("");
  const { title, data, fields, save, remove } = config;
  return (
    <Modal title={title} close={close}>
      <form
        className={data.colors ? "stack blockForm" : "stack"}
        onSubmit={(e) => {
          e.preventDefault();
          const v = values(e.currentTarget);
          if (fields.some(([k, l]) => l.endsWith("*") && !v[k]))
            return setError("Completează câmpurile obligatorii.");
          for (const [k, , t] of fields) {
            if (t === "check") v[k] = !!v[k];
            if (t === "number") v[k] = Number(v[k]);
          }
          const message = save(v);
          if (message) setError(message);
        }}
      >
        {fields.map((f) => (
          <Field key={f[0]} field={f} data={data} />
        ))}
        {error && <strong className="red">{error}</strong>}
        <div className="modal-actions">
          {remove && (
            <button
              type="button"
              className="red"
              onClick={() => {
                if (confirm("Ștergi această înregistrare?")) remove();
              }}
            >
              Șterge
            </button>
          )}
          <button className="primary">Salvează modificările</button>
        </div>
      </form>
    </Modal>
  );
}

const requestFields = [
  ["priority", "Priority", "text", ["Normal", "Showtime Urgent"]],
  ["location", "Location", "text", locations],
  ["to", "Recipient", "text", ["Runner", "Stage Manager", "Tour Manager"]],
  ["tag", "Tags / category"],
  ["notes", "Notes", "area"],
];
const notes = ["notes", "Notes", "area"];
const presence = [
  ["presence", "Presence", "select", ["Not Arrived", "En Route"]],
  ["eta", "ETA", "time"],
];
function Composer({ send }) {
  const ref = useRef();
  function submit(name) {
    const v = values(ref.current);
    if (!(name || v.name)) return;
    send({ ...v, name: name || v.name });
    if (!name) ref.current.reset();
  }
  return (
    <form
      ref={ref}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="wrap chips">
        {shortcuts.map((s, i) => {
          const Icon = [
            Droplets,
            CupSoda,
            Layers,
            Snowflake,
            BatteryCharging,
            Mic2,
          ][i];
          return (
            <button key={s} type="button" onClick={() => submit(s)}>
              <Icon />
              {s}
            </button>
          );
        })}
      </div>
      <div className="row compose">
        <input
          name="name"
          aria-label="Cerere personalizată"
          placeholder="De ce are nevoie echipa?"
          required
        />
        <button className="primary" aria-label="Trimite cererea">
          <Send />
        </button>
      </div>
      <details>
        <summary>
          <SlidersHorizontal /> Prioritate, destinatar și detalii
        </summary>
        <div className="stack">
          {requestFields.map((f) => (
            <Field
              key={f[0]}
              field={f}
              data={{
                priority: "Normal",
                location: locations[0],
                to: "Runner",
              }}
            />
          ))}
        </div>
      </details>
    </form>
  );
}


const bootDemo = (() => {
  const q = new URLSearchParams(window.location.search);
  const kind = q.get("demo");
  return kind === "dans" || kind === "artist" ? { kind, ev: Number(q.get("ev")) || 0, name: q.get("artist") || "" } : null;
})();
const demoRole = (kind) => (kind === "artist" ? 0 : 2);

export default function App() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "light");
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    if (next === "dark") document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    localStorage.setItem("stagepass.theme", next);
    setTheme(next);
  }
  const [page, setPage] = useState(0),
    [agendaView, setAgendaView] = useState("ros"),
    [rundownScreen, setRundownScreen] = useState(false),
    [drawer, setDrawer] = useState(false);
  const [events, setEvents] = useState(read),
    [index, setIndex] = useState(() => (bootDemo && events[bootDemo.ev] ? bootDemo.ev : 0)),
    [aid, setAid] = useState(() => (bootDemo && events[bootDemo.ev]?.acts.find((x) => x.name === bootDemo.name)?.id) || ""),
    [role, setRole] = useState(() => (bootDemo ? demoRole(bootDemo.kind) : 3)),
    [phantom, setPhantom] = useState(bootDemo),
    [copiedLink, setCopiedLink] = useState(""),
    [member, setMember] = useState(""),
    [accessView, setAccessView] = useState("Pending"),
    [modal, open] = useState(null),
    [pulse, toast] = useState(null),
    [problem, warn] = useState("");
  const event = events[index],
    a = event.acts.find((x) => x.id === aid) || event.acts[0];
  const person = a.crew.find((x) => x.id === member) || a.crew[0];
  const ops = role === 3,
    manager = role === 1,
    staff = ops || manager,
    crew = role === 2,
    artist = role === 0;
  const tabs = artist
    ? [{ id: "home", label: "Program & Cazare", icon: CalendarDays }, { id: "finance", label: "Câștiguri", icon: Wallet }]
    : crew
    ? [{ id: "agenda", label: "Agenda mea", icon: CalendarDays }, { id: "pass", label: "Acreditarea mea", icon: QrCode }]
    : [
        { id: "overview", label: "Privire de ansamblu", icon: LayoutDashboard },
        ...(ops ? [{ id: "ros", label: "Run of Show", icon: CalendarDays }] : []),
        { id: "team", label: "Team", icon: Users },
        { id: "riders", label: "Riders", icon: ListChecks },
        ...(ops ? [] : [{ id: "guests", label: "Invitați", icon: Ticket }]),
        ...(ops ? [{ id: "access", label: "Acces", icon: QrCode }] : []),
        { id: "finance", label: "Finanțe", icon: Wallet },
        { id: "log", label: "Jurnal", icon: History },
      ];
  const tab = tabs[page]?.id || tabs[0].id;
  const selectedTab = tabs[page]?.label || tabs[0].label;
  const isRundown = tab === "ros" && agendaView === "ros";
  const isTV = isRundown && rundownScreen;
  const showRequests = !artist && (crew || tab === "overview" || tab === "riders");
  const requestsRef = useRef(null);
  const requestsTriggerRef = useRef(null);
  useEffect(() => {
    const panel = requestsRef.current;
    if (!panel) return;
    if (drawer && showRequests) {
      panel.showPopover();
      panel.querySelector('.dismiss')?.focus({ preventScroll: true });
    } else if (panel.matches(':popover-open')) panel.hidePopover();
  }, [drawer, showRequests]);
  const actor = crew ? person?.name || "Echipă" : roles.find((r) => r.id === role).name;
  const close = () => open(null);
  useEffect(() => {
    document.title = "StarStage · Spațiul echipei";
    function sync(e) {
      if (e.key !== KEY || !e.newValue) return;
      const next = enrich(JSON.parse(e.newValue));
      setEvents(next);
      open((current) =>
        current?.fields
          ? {
              ...current,
              save: () =>
                "Datele au fost actualizate în altă filă. Redeschide formularul pentru a edita ultima versiune.",
              remove: null,
            }
          : current,
      );
      if (next[index].log[0]?.id !== events[index].log[0]?.id)
        toast(next[index].log[0] || { text: "Spațiu de lucru actualizat" });
      if (next.every((ev) => !ev.log.length)) {
        close();
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [index, events]);
  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => toast(null), 4200);
    return () => clearTimeout(t);
  }, [pulse]);
  function persist(next) {
    for (const ev of next) if (ev.log.length > LOG_LIMIT) ev.log.length = LOG_LIMIT;
    setEvents(next);
    warn(save(next) ? "" : "Salvarea locală nu este disponibilă. Modificările sunt păstrate doar în memorie.");
  }
  function commit(text, change = () => {}, target = a) {
    const next = structuredClone(events),
      ev = next[index],
      act = target ? ev.acts.find((x) => x.id === target.id) : null;
    const entry = {
      text: (target ? target.name + " · " : "") + text,
      actor,
      time: stamp(),
      id: uid(),
    };
    change(act, ev);
    ev.log.unshift(entry);
    persist(next);
    toast(entry);
  }
  function navigate(r = role, id = a.id, idx = index) {
    setRundownScreen(false);
    setDrawer(false);
    setRole(r);
    if (r !== role) setPage(0);
    // Artists that exist only from an imported rider have no manager / artist view: fall back to a real line-up artist.
    const target = events[idx]?.acts.find((x) => x.id === id);
    if (r !== 3 && target?.fromDocument) id = events[idx].acts.find((x) => !x.fromDocument)?.id || id;
    setAid(id);
    setIndex(idx);
    setMember("");
    const context = r !== role;
    close();
    if (context) {
      window.scrollTo(0, 0);
      document.querySelector("main")?.scrollTo(0, 0);
    }
  }
  function updateRundown(rundown, message) {
    if (!staff) return;
    const next = structuredClone(events);
    next[index].rundown = { ...rundown, revision: (next[index].rundown?.revision || 0) + 1, updatedAt: new Date().toISOString() };
    const entry = { text: message, actor, time: stamp(), id: uid() };
    next[index].log.unshift(entry);
    persist(next);
    toast(entry);
  }
  function reset() {
    if (!confirm("Resetezi ambele evenimente și toate modificările demo?")) return;
    setPage(0);
    persist(seed());
    navigate(3, "", 0);
    toast({ text: "Datele demo au fost restaurate" });
  }
  function profile(add, target = a) {
    const data = add ? talent("", "") : target;
    open({
      title: add ? "Adaugă artist în program" : "Fișa artistului coordonat",
      data,
      fields: [
        ["name", "Nume artist *"],
        ["format", "Format spectacol"],
        ["stage", "Stage"],
        ["crewLimit", "Cotă echipă *", "number"],
        ["guestLimit", "Cotă invitați *", "number"],
        [
          "arrival",
          "Prezență confirmată de echipă",
          "select",
          ["On-Site", "En Route", "Not Arrived"],
        ],
        ["eta", "ETA", "time"],
        ["notes", "Notițe de producție", "area"],
      ],
      save: (v) => {
        if (["crew", "guest"].some((k) => v[k + "Limit"] < count(data, k)))
          return "Cota trebuie să acopere toate acreditările active.";
        commit((add ? "Creat: " : "Actualizat: ") + v.name, (x, ev) => {
          if (add) ev.acts.push({ ...data, ...v });
          else Object.assign(x, v);
        }, add ? a : target);
        if (add) navigate(role, data.id);
        else close();
      },
    });
  }
  function edit(kind, title, item, fields, defaults = {}, target = a) {
    const data = { ...defaults, ...item };
    if (kind === "calls") {
      data.time = time(data.at);
      data.date = dateOf(event, Math.floor(data.at / DAY));
      data.until = time(data.at + data.length);
      data.endDate = dateOf(event, Math.floor((data.at + data.length) / DAY));
      for (const p of target.crew)
        data["member_" + p.id] = data.members?.includes(p.id);
    }
    open({
      title,
      data,
      fields,
      save: (v) => {
        const record = { id: uid(), ...data, ...v };
        delete record.colors;
        if (kind === "calls") {
          const offset = (date) =>
            (Date.parse(date) - Date.parse(dateOf(event, 0))) / 60000;
          record.at = offset(v.date) + minutes(v.time);
          record.length = offset(v.endDate) + minutes(v.until) - record.at;
          if (!Number.isFinite(record.length) || record.length <= 0)
            return "Sfârșitul activității trebuie să fie după Început.";
          record.members = target.crew
            .filter((p) => v["member_" + p.id])
            .map((p) => p.id);
          for (const key of Object.keys(record))
            if (
              key.startsWith("member_") ||
              ["date", "time", "until", "endDate"].includes(key)
            )
              delete record[key];
        }
        if (kind === "crew" || kind === "guest") {
          if (
            !active(record) ||
            !item ||
            ["name", "zone", "window"].some((k) => v[k] !== item[k])
          )
            Object.assign(record, { status: "Pending", pass: "" });
          if (
            (!item || !active(item)) &&
            count(target, kind) >= target[kind + "Limit"]
          )
            return "Cota este ocupată. Mărește-o din fișa artistului coordonat.";
        }
        if (kind === "requests")
          record.history = [
            ...record.history,
            stamp() + " · " + actor + " · " + record.status + " (editat)",
          ];
        commit(
          (item ? "Actualizat: " : "Adăugat: ") +
            record.name +
            (record.status ? " · " + record.status : ""),
          (x) => {
            if (record.show && kind === "calls")
              x.calls.forEach((c) => (c.show = false));
            if (item)
              x[kind] = x[kind].map((p) => (p.id === item.id ? record : p));
            else x[kind].push(record);
          },
          target,
        );
        close();
      },
      remove: item
        ? () => {
            commit(
              "Eliminat: " + item.name + (item.pass ? " · " + item.pass : ""),
              (x) => (x[kind] = x[kind].filter((p) => p.id !== item.id)),
              target,
            );
            close();
          }
        : null,
    });
  }
  function editPerson(kind, p, target = a) {
    const isCrew = kind === "crew";
    edit(
      kind,
      isCrew ? "Membru echipă" : "Invitați",
      p,
      [
        ["name", "Nume complet *"],
        ...(isCrew
          ? [
              [
                "group",
                "Grup echipă *",
                "text",
                [...new Set([...groups, ...target.crew.map((x) => x.group)])],
              ],
              ["role", "Rol *"],
              ["call", "Ora de prezentare", "time"],
              ...presence,
            ]
          : [["role", "Cine este (ex. mama, prieten, presă)"]]),
        ["zone", "Zonă de acces *", "text", zones],
        ["window", "Interval de valabilitate *"],
        notes,
      ],
      {
        status: "Pending",
        zone: zones[isCrew ? 2 : 0],
        window: "10:00 – 03:00 (+1)",
        presence: "Not Arrived",
      },
      target,
    );
  }
  function credential(kind, p, status, target = a, self = false) {
    if (!self && !ops) return;
    if (self && (!crew || p.id !== person?.id || kind !== "crew")) return;
    if (status === "Checked-In" && p.status !== "Approved") return;
    const pass = status === "Approved" ? passId() : p.pass;
    commit(
      p.name + " · " + status + " " + (pass || ""),
      (x) =>
        Object.assign(
          x[kind].find((y) => y.id === p.id),
          { status, pass, at: stamp() },
        ),
      target,
    );
    if (status === "Approved") open({ kind, id: p.id, aid: target.id });
  }
  function passCard(kind, p, target = a, inline = false) {
    return (
      <div className="pass stack">
        <div className="row">
          <Badge>{p.zone}</Badge>
          <Clock />
        </div>
        <strong>{p.name}</strong>
        <small>
          {target.name} • {p.role || "Invitat"} • {event.date}
        </small>
        {valid(p) && <QR value={p.pass} />}
        <b>{p.pass}</b>
        <small>
          {event.venue} • {p.window}
        </small>
        <div>
          <Badge pass>{p.status}</Badge> {p.at}
        </div>
        {inline && valid(p) && (
          <button onClick={() => open({ kind, id: p.id, aid: a.id })}>
            <QrCode />
            Deschide acreditarea
          </button>
        )}
        {crew && p.status === "Approved" && (
          <button
            className="primary"
            onClick={() => credential(kind, p, "Checked-In", target, true)}
          >
            Sunt la locație · Înregistrează sosirea
          </button>
        )}
        {ops && valid(p) && (
          <>
            {p.status === "Approved" && (
              <button
                className="primary"
                onClick={() => credential(kind, p, "Checked-In", target)}
              >
                Simulează scanarea la intrare
              </button>
            )}
            <button
              className="red"
              onClick={() => credential(kind, p, "Revoked", target)}
            >
              Revocă accesul
            </button>
          </>
        )}
      </div>
    );
  }
  function roster(kind, target = a) {
    const people = target[kind],
      n = count(target, kind),
      max = target[kind + "Limit"],
      team = kind === "crew";
    return (
      <Panel
        title={team ? "Echipa artistului · Touring party" : "Invitații artistului · Guest list"}
        icon={team ? Users : Ticket}
        action={
          <button onClick={() => editPerson(kind, undefined, target)}>
            <Plus />
            {team ? "Membru" : "Invitat"}
          </button>
        }
      >
        <small>
          {n} / {max}{" "}
          {team
            ? "membri · " +
              people.filter((p) => p.status === "Checked-In").length +
              " la locație"
            : "invitații folosite"}
        </small>
        <progress value={n} max={max || 1} />
        {!people.length && <p className="roster-empty">{q ? "Niciun rezultat în această listă." : team ? "Niciun membru adăugat încă." : "Niciun invitat adăugat încă."}</p>}
        {[...new Set(people.map((p) => p.group))].map((group) => (
          <div key={group || "guests"}>
            {group && <h3>{tr(group)}</h3>}
            {people
              .filter((p) => p.group === group)
              .map((p) => (
                <div className="row line" key={p.id}>
                  <div className="grow">
                    {p.name}
                    <small>
                      {p.role || tr(p.zone)}{" "}
                      {team &&
                        active(p) &&
                        " · " +
                          (p.status === "Checked-In"
                            ? tr("On-Site")
                            : p.presence === "En Route"
                              ? tr("En Route") + " " + p.eta
                              : tr(p.presence))}
                    </small>
                  </div>
                  {valid(p) ? (
                    <button className="status-label" onClick={() => open({ kind, id: p.id, aid: target.id })}>
                      <QrCode />
                      {passStatus(p.status)}
                    </button>
                  ) : (
                    <Badge pass>{p.status}</Badge>
                  )}
                  <Edit onClick={() => editPerson(kind, p, target)} />
                </div>
              ))}
          </div>
        ))}
      </Panel>
    );
  }

  function editCall(c, target = a, at = 540) {
    const colors = Object.fromEntries([
      ...Object.entries(palette),
      ...target.calls.map((r) => [r.category, r.color]),
    ]);
    edit(
      "calls",
      c ? "Editează activitatea" : "Activitate nouă · " + target.name,
      c,
      [
        ["name", "Activitate *"],
        ["date", "Data începerii *", "date"],
        ["time", "Început *", "time"],
        ["endDate", "Data încheierii *", "date"],
        ["until", "Sfârșit *", "time"],
        ["category", "Categorie sau tag personalizat *", "text", Object.keys(colors)],
        ["color", "Culoare activitate", "color"],
        ["place", "Hotel / locație"],
        ["address", "Adresă"],
        ["room", "Cameră / etaj / poartă / PIN"],
        ["window", "Interval de sosire / plecare"],
        ["map", "Link hartă", "url"],
        ["note", "Notes", "area"],
        ["show", "Ora de începere a spectacolului", "check"],
        ["ops", "Vizibil pentru organizator", "check"],
        ["team", "Toată echipa (include selecțiile individuale)", "check"],
        ...target.crew.map((p) => [
          "member_" + p.id,
          p.name + " · " + p.role,
          "check",
        ]),
      ],
      {
        at,
        length: 60,
        category: "Repetiții",
        color: colors["Repetiții"],
        team: true,
        ops: true,
        show: false,
        colors,
      },
      target,
    );
  }
  function moveCall(target, call, at) {
    if (!staff) return;
    commit(call.name + " mutată la " + display(at), (act) => {
      const c = act.calls.find((x) => x.id === call.id);
      if (c) c.at = at;
    }, target);
  }
  function delay(at, n) {
    commit(
      "Programul de la " + display(at) + " decalat cu +" + n + " min",
      (act, ev) =>
        (manager ? [act] : ev.acts).forEach((x) => {
          let changed = false;
          x.calls.forEach((c) => {
            if (c.at >= at) {
              c.at += n;
              changed = true;
            }
          });
          x.crew.forEach((p) => {
            if (p.call && minutes(p.call) >= at)
              p.call = time(minutes(p.call) + n);
          });
          if (changed) x.delay += n;
        }),
    );
  }
  // One contact list per artist + event: manager first, then production contacts, then event-team coordinators.
  const lead = managerOf(a);
  const stay = a.calls.filter((c) => c.category === "Cazare").toSorted((x, y) => x.at - y.at)[0];
  const contactBook = <section className="contact-book" aria-label={"Contacte " + a.name}>
    <div className="contact-book-head"><h3>{crew ? "Contactul tău · managerul" : "Contacte rapide · " + a.name}</h3>{staff && <button type="button" onClick={() => contact()}><Plus />Contact</button>}</div>
    {crew && stay && <a className="contact-stay" href={stay.map || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([stay.place, stay.address].filter(Boolean).join(", "))} target="_blank" rel="noreferrer"><Pin /><span><b>{stay.place || stay.name}</b><small>{stay.address || "Cazare"} · Deschide în Maps</small></span></a>}
    <ul>
      {/* The artist team talks only to its manager: crew sees one number. */}
      {[...(lead ? [lead] : []), ...(crew ? [] : a.contacts.filter((p) => p !== lead))].map((p, i) => <li key={p.id} className={p === lead ? "is-lead" : ""}>
        <span className="contact-who"><b>{p.name}</b><small>{p === lead ? (crew ? "Managerul tău · " : "Manager · ") + p.role : i === 1 && crew ? "Rezervă · " + p.role : p.role}</small></span>
        <a className="contact-call" href={tel(p.phone)} aria-label={"Sună " + p.name}><Phone /><span>{p.phone}</span></a>
        {staff ? <Edit onClick={() => contact(p)} /> : <span />}
      </li>)}
      {!crew && (a.support || []).map((t) => <li key={t.id}>
        <span className="contact-who"><b>{t.coordinator}</b><small>Coordonator · {t.name}</small></span>
        <a className="contact-call" href={tel(t.phone)} aria-label={"Sună " + t.coordinator}><Phone /><span>{t.phone}</span></a>
        <span />
      </li>)}
    </ul>
    {!lead && !a.contacts.length && !(a.support || []).length && <p className="muted">Niciun contact setat încă.</p>}
  </section>;
  const timeline = (
    <Calendar
      key={a.id + role + (person?.id || "")}
      event={event}
      a={a}
      role={role}
      person={person}
      editCall={editCall}
      delay={delay}
      moveCall={moveCall}
    >
      {(ops || manager || crew) && (
        <>
          {(crew || manager) && (
            <div className="note">
              <Pin />
              {a.notes || "Nu există notițe"} {crew && person?.notes}
            </div>
          )}
        </>
      )}
    </Calendar>
  );
  function contact(p) {
    edit("contacts", "Contact de producție", p, [
      ["name", "Nume *"],
      ["role", "Rol *"],
      ["phone", "Telefon *", "tel"],
    ]);
  }

  function ticket(x, r, status, reply) {
    commit(
      r.name + " · " + (reply || status),
      (t) => {
        const row = t.requests.find((y) => y.id === r.id);
        row.status = status;
        row.history.push(stamp() + " · " + actor + " · " + (reply || status));
      },
      x,
    );
  }
  const requests = (
    <div id="requests" ref={requestsRef} popover="auto" role="dialog" aria-label="Cererile echipei" onToggle={(e) => setDrawer(e.newState === 'open')}>
      <button
        className="dismiss"
        aria-label="Închide cererile"
        onClick={() => { setDrawer(false); requestsTriggerRef.current?.focus({ preventScroll: true }); }}
      >
        <X />
      </button>
      <Panel
        icon={Zap}
        title={
          ops
            ? "Cererile echipei"
            : manager
              ? "Cererile echipei"
              : "Cererile echipei"
        }
        action={
          <span className="live">
            <i className="lit" />
            LOCAL
          </span>
        }
      >
        <Composer
          key={actor + a.id}
          send={(v) =>
            commit("Cerere trimisă · " + v.name, (x) =>
              x.requests.unshift({
                ...v,
                id: uid(),
                from: actor,
                status: "Sent",
                history: [stamp() + " · " + actor + " · Trimisă"],
              }),
            )
          }
        />
        {(ops ? event.acts : [a])
          .flatMap((x) => x.requests.map((r) => ({ x, r })))
          .sort(
            (l, r) =>
              Number(/urgent/i.test(r.r.priority)) -
              Number(/urgent/i.test(l.r.priority)),
          )
          .map(({ x, r }) => (
            <div className="line" key={r.id}>
              <div className="row">
                <div className="grow">
                  <strong>{r.name}</strong>
                  <small>
                    {ops ? x.name + " • " : ""}
                    {r.from} → {r.to} · {r.location}
                  </small>
                </div>
                <Badge>{r.status}</Badge>
                {staff && (
                  <Edit
                    onClick={() =>
                      edit(
                        "requests",
                        "Editează cererea",
                        r,
                        [
                          ["name", "Cerere *"],
                          ...requestFields,
                          [
                            "status",
                            "Stare *",
                            "text",
                            [
                              "Sent",
                              "Approved",
                              "On the Way",
                              "Delivered",
                              "Rejected",
                            ],
                          ],
                        ],
                        {},
                        x,
                      )
                    }
                  />
                )}
              </div>
              {r.priority !== "Normal" && <Badge>{r.priority}</Badge>} {r.tag}{" "}
              {r.notes}
              {staff && (
                <div className="wrap actions">
                  {(r.status === "Sent"
                    ? ["Approved", "On the Way", "Rejected"]
                    : r.status === "On the Way"
                      ? ["Delivered"]
                      : ["Delivered", "Rejected"].includes(r.status)
                        ? []
                        : ["On the Way", "Delivered", "Rejected"]
                  ).map((s) => (
                    <button key={s} onClick={() => ticket(x, r, s)}>
                      {{
                        Approved: "Aprobă",
                        Rejected: "Respinge",
                        Delivered: "Livrat",
                      }[s] || "Preia"}
                    </button>
                  ))}
                </div>
              )}
              <details>
                <summary>
                  <CheckCheck />
                  {r.history.at(-1)} · Răspunde
                </summary>
                {r.history.map((h, i) => (
                  <small key={i}>{h}</small>
                ))}
                <form
                  className="row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const msg = values(e.target).reply;
                    if (msg) {
                      ticket(x, r, r.status, msg);
                      e.target.reset();
                    }
                  }}
                >
                  <input name="reply" placeholder="Scrie un răspuns…" required />
                  <button aria-label="Trimite răspunsul">
                    <Send />
                  </button>
                </form>
              </details>
            </div>
          ))}
      </Panel>
    </div>
  );
  function rider(r) {
    edit(
      "riders",
      "Cerință rider",
      r,
      [
        ["name", "Cerință *"],
        [
          "category",
          "Categorie *",
          "text",
          [...new Set([...categories, ...a.riders.map((y) => y.category)])],
        ],
        ["tech", "Necesar pentru pregătirea tehnică", "check"],
        ["status", "Stare *", "text", steps],
        ["notes", "Alternativă / notițe", "area"],
      ],
      { category: categories[0], status: steps[0], tech: true },
    );
  }
  async function downloadRider() {
    const { riderDocx } = await import("./rider-docx");
    const url = URL.createObjectURL(riderDocx(a, event, managerOf(a)));
    const link = document.createElement("a");
    link.href = url;
    link.download = `Rider ${a.name} - ${event.name.split(" — ")[0]}.docx`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    commit("Rider descărcat (.docx) · " + a.name);
  }
  const riders = (
    <>
      {ops && <Suspense fallback={null}><RiderDocuments key={event.name} eventName={event.name} artists={event.acts} documents={[...new Map([...(event.documents || []), ...event.acts.flatMap((act) => act.documents || [])].map((doc) => [doc.id, doc])).values()]} onAttach={(doc) => commit(`Document adăugat: ${doc.name}`, (_artist, ev) => { ev.documents = [...(ev.documents || []), doc]; })} onImport={(items, doc) => commit(`Import document: ${doc.name} · ${items.length} cerințe`, (_artist, ev) => {
        for (const { target, ...item } of items) {
          // "new:NAME" = artist found only in the document: gets its own rider in this event, never the manager portfolio.
          const docName = target.startsWith("new:") ? target.slice(4) : "";
          let destination = docName ? ev.acts.find((act) => act.name.toLowerCase() === docName.toLowerCase()) : ev.acts.find((act) => act.id === target);
          if (!destination && docName) { destination = { ...talent(docName, "Din rider"), fromDocument: true }; ev.acts.push(destination); }
          if (!destination) continue;
          if (!destination.documents?.some((existing) => existing.id === doc.id)) destination.documents = [...(destination.documents || []), doc];
          if (!destination.riders.some((r) => r.sourceDocumentId === doc.id && r.sourceItem === item.sourceItem)) destination.riders.push({ ...item, id: uid(), status: steps[0], sourceDocumentId: doc.id, sourceName: doc.name });
        }
      })} /></Suspense>}
    <RiderSheet key={event.name + a.id} artist={a} event={event} onEdit={rider} author={manager} onDownload={downloadRider} onStatus={(ids, status, note) => commit(`${ids.length} cerințe: ${tr(status)}`, (artist) => {
      for (const row of artist.riders) if (ids.includes(row.id)) { row.status = status; if (note !== undefined) row.notes = note; }
    })} />
    </>
  );
  const portfolio = [...new Set(events.flatMap((ev) => ev.acts.filter((x) => !x.fromDocument).map((x) => x.name)))];
  const artistEvents = events.map((ev, i) => (ev.acts.some((x) => x.name === a.name) ? i : -1)).filter((i) => i >= 0);
  function pickArtist(name) {
    const i = events[index].acts.some((x) => x.name === name) ? index : events.findIndex((ev) => ev.acts.some((x) => x.name === name));
    navigate(role, events[i].acts.find((x) => x.name === name).id, i);
  }
  const goTab = (id) => { const i = tabs.findIndex((t) => t.id === id); if (i >= 0) setPage(i); };
  const setCall = show(a);
  const pendingCrew = a.crew.filter((p) => p.status === "Pending").length;
  const readyRiders = a.riders.filter((r) => /^Ready|Delivered|Confirmed/.test(r.status)).length;
  const openRequests = a.requests.filter((r) => !["Delivered", "Rejected"].includes(r.status)).length;
  const nextCall = [...a.calls].sort((l, r) => l.at - r.at)[0];
  const managerBrief = (
    <section className="brief" aria-label={"Situația pentru " + a.name}>
      <div className="brief-main">
        <small>{event.venue} · {dateLabel(event, 0)}</small>
        <h3>{a.name} · {setCall ? display(setCall.at) : "oră nesetată"} · {stageOf(a)}</h3>
        {nextCall && <p>Prima activitate: <b>{nextCall.name}</b> la {display(nextCall.at)}{nextCall.note ? " · " + nextCall.note : ""}</p>}
      </div>
      <div className="brief-grid">
        <button type="button" onClick={() => goTab("team")}><small>Echipă</small><b>{count(a, "crew")} / {a.crewLimit}</b><span>{pendingCrew ? pendingCrew + " în așteptarea organizatorului" : "toți aprobați"}</span></button>
        <button type="button" onClick={() => goTab("guests")}><small>Invitați</small><b>{count(a, "guest")} / {a.guestLimit}</b><span>{a.guest.filter((p) => p.status === "Pending").length} în așteptare</span></button>
        <button type="button" onClick={() => goTab("riders")}><small>Rider</small><b>{readyRiders} / {a.riders.length}</b><span>cerințe confirmate</span></button>
        <button type="button" onClick={() => setDrawer(true)}><small>Cereri deschise</small><b>{openRequests}</b><span>către organizator</span></button>
      </div>
    </section>
  );
  const lineupActs = [...event.acts].sort((l, r) => (show(l)?.at ?? 1e9) - (show(r)?.at ?? 1e9));
  const cueRows = event.rundown ? resolveRundown(event.rundown) : [];
  const rosState = (x) => {
    const cue = cueRows.find((r) => r.artistId === x.id && r.type === "Concert");
    const c = show(x);
    const at = cue ? Math.round(cue.start / 60) : c.at;
    const end = cue ? Math.round(cue.end / 60) : c.at + c.length;
    if (cue && event.rundown.runtime?.id === cue.id) return { at, end, label: "Pe scenă", tone: "is-live" };
    if (cue?.status === "done") return { at, end, label: "Încheiat", tone: "is-done" };
    const late = cue && cue.planned != null ? Math.round((cue.start - cue.planned) / 60) : x.delay || 0;
    if (late > 0) return { at, end, label: "Întârziat +" + late + " min", tone: "is-late" };
    return { at, end, label: "Programat", tone: "" };
  };
  const stages = [...new Set(lineupActs.filter(show).map((x) => stageOf(x) || "Scenă de confirmat"))];
  const sets = lineupActs.filter(show);
  const from = sets.length ? Math.floor(Math.min(...sets.map((x) => show(x).at)) / 60) * 60 - 60 : 1080;
  const to = sets.length ? Math.ceil(Math.max(...sets.map((x) => show(x).at + show(x).length)) / 60) * 60 + 60 : 1440;
  const lineup = (
    <section className="lineup" aria-label="Line-up">
      <div className="section-intro"><h3>Line-up · {sets.length} {sets.length === 1 ? "artist" : "artiști"} · {stages.length} {stages.length === 1 ? "scenă" : "scene"}</h3><span>Contactul este managerul fiecărui artist</span></div>
      <div className="stage-board" style={{ "--hours": (to - from) / 60 }}>
        <div className="stage-hours" aria-hidden="true"><span />{Array.from({ length: (to - from) / 60 }, (_, i) => <span key={i}>{display(from + i * 60)}</span>)}</div>
        {stages.map((st) => <div className="stage-lane" key={st}>
          <b>{st}</b>
          <div className="stage-track">{lineupActs.filter((x) => show(x) && (stageOf(x) || "Scenă de confirmat") === st).map((x) => { const c = rosState(x); return <button type="button" key={x.id} className={"stage-set " + c.tone} style={{ left: ((c.at - from) / (to - from)) * 100 + "%", width: ((c.end - c.at) / (to - from)) * 100 + "%" }} onClick={() => { setAid(x.id); goTab("team"); }} title={x.name + " · " + display(c.at) + "–" + display(c.end) + " · " + c.label}><strong>{x.name}</strong><small>{display(c.at)}–{display(c.end)}</small></button>; })}</div>
        </div>)}
      </div>
      <div className="lineup-list">
        {sets.map((x) => { const m = managerOf(x), st = rosState(x); return <div className="lineup-row" key={x.id}>
          <div className="lineup-artist"><strong>{x.name}</strong><small>{x.format}</small></div>
          <div className="lineup-when"><b>{display(st.at)}–{display(st.end)}</b><small>{stageOf(x) || "Scenă de confirmat"}</small></div>
          <div className="lineup-status"><span className={"ros-state " + st.tone}>{st.label}</span></div>
          {m ? <a className="lineup-contact" href={tel(m.phone)}><Phone /><span><b>{m.name}</b><small>{m.role} · {m.phone}</small></span></a> : <button type="button" className="lineup-contact muted" onClick={() => { setAid(x.id); profile(false, x); }}>Adaugă contactul managerului</button>}
        </div>; })}
      </div>
    </section>
  );
  const accessRows = event.acts.flatMap((x) => ["guest", "crew"].flatMap((kind) => x[kind].map((p) => ({ x, p, kind }))));
  const accessGroups = { Pending: accessRows.filter(({ p }) => p.status === "Pending"), Approved: accessRows.filter(({ p }) => valid(p)), Rejected: accessRows.filter(({ p }) => ["Rejected", "Revoked"].includes(p.status)) };
  const gate = (
    <Panel icon={ShieldCheck} title="Cereri de acces">
      <p className="section-description">Managerii trimit cereri pentru invitații și echipa artiștilor. Aprobi sau respingi; la aprobare se emite brățara de acces (QR).</p>
      <div className="access-tabs" role="group" aria-label="Filtru cereri">
        {[["Pending", "De aprobat"], ["Approved", "Aprobate"], ["Rejected", "Respinse"]].map(([key, label]) => <button key={key} type="button" aria-pressed={accessView === key} onClick={() => setAccessView(key)}>{label} <b>{accessGroups[key].length}</b></button>)}
      </div>
      {!accessGroups[accessView].length && <div className="empty-state">{accessView === "Pending" ? "Nicio cerere în așteptare." : "Nimic aici încă."}</div>}
      <div className="access-list">
        {accessGroups[accessView].map(({ x, p, kind }) => { const m = managerOf(x); return <article className="access-request" key={p.id}>
          <div className="access-text">
            <p><b>{x.name}</b> {p.status === "Pending" ? "vrea să aducă" : "·"} <b>{p.name}</b></p>
            <small>{kind === "guest" ? "Invitat" + (p.role ? " · " + p.role : "") : "Echipă · " + (p.role || tr(p.group)) + " · " + tr(p.zone)}{p.window ? " · " + p.window : ""}</small>
            {p.notes && <small>Notă: {p.notes}</small>}
            {m && <small>Cerere trimisă de {m.name}, {m.role}</small>}
          </div>
          {p.status === "Pending" ? <div className="access-actions">
            <button type="button" className="primary" onClick={() => credential(kind, p, "Approved", x)}><Check />Aprobă</button>
            <button type="button" onClick={() => credential(kind, p, "Rejected", x)}><X />Respinge</button>
          </div> : valid(p) ? <div className="access-actions"><Badge pass>{p.status}</Badge><button type="button" onClick={() => open({ kind, id: p.id, aid: x.id })}><QrCode />Brățara</button></div> : <div className="access-actions"><Badge pass>{p.status}</Badge></div>}
        </article>; })}
      </div>
    </Panel>
  );
  const target = event.acts.find((x) => x.id === modal?.aid);
  const holder = target?.[modal.kind]?.find((p) => p.id === modal.id);

  const tickets = (ops ? event.acts : [a])
    .flatMap((x) => x.requests)
    .filter((r) => !["Delivered", "Rejected"].includes(r.status));
  const finance = <Suspense fallback={null}><Finance key={event.name + a.id + role} mode={ops ? "ops" : manager ? "manager" : "artist"} events={events} event={event} act={a} open={open} close={close} commit={commit} /></Suspense>;
  const editSupport = (t) => edit("support", t ? "Editează · " + t.name : "Echipă nouă pentru " + a.name, t, [
    ["name", "Echipa *", "select", teamTypes],
    ["purpose", "Pentru ce o suni *", "text"],
    ["coordinator", "Coordonator (persoana de contact) *", "text"],
    ["phone", "Telefon coordonator *", "tel"],
  ], { name: teamTypes.find((n) => !(a.support || []).some((t) => t.name === n)) || teamTypes[0] });
  const people = event.acts.flatMap((x) => [...x.crew, ...x.guest]);
  const headcount = <div className="headcount" aria-label="Acreditare eveniment">
    {[["Persoane pe liste", people.filter((p) => !["Rejected", "Revoked"].includes(p.status)).length], ["Brățări emise", people.filter((p) => ["Approved", "Checked-In"].includes(p.status)).length], ["Check-in", people.filter((p) => p.status === "Checked-In").length], ["În așteptare", people.filter((p) => p.status === "Pending").length], ["Echipe eveniment", event.acts.reduce((n, x) => n + (x.support || []).length, 0)]].map(([k, v]) => <div key={k}><strong>{v}</strong><span>{k}</span></div>)}
  </div>;
  const supportRoster = <section className="roster-event" aria-label={"Echipa evenimentului pentru " + a.name}>
    <div className="roster-head"><h3>Echipele evenimentului pentru {a.name}</h3><p>Puse la dispoziție de organizator la {event.name}. Nu călătoresc cu artistul. Suni coordonatorul echipei; orele de întâlnire sunt în program.</p>{ops && <button type="button" onClick={() => editSupport()}><Plus />Adaugă echipă</button>}</div>
    {(a.support || []).length ? <div className="support-teams">{(a.support || []).map((t) => <div className="support-team" key={t.id}>
      <div className="support-team-head"><strong>{t.name}</strong>{ops && <Edit onClick={() => editSupport(t)} />}</div>
      <p>{t.purpose}</p>
      {crew ? <span className="support-coordinator"><b>{t.coordinator}</b><small>Coordonator · prin managerul tău</small></span> : <a href={tel(t.phone)}><Phone /><span><b>{t.coordinator}</b><small>Coordonator · {t.phone}</small></span></a>}
    </div>)}</div> : <p className="muted">Organizatorul nu a alocat încă echipe pentru {a.name}.</p>}
  </section>;
  const phantomUrl = (kind) => window.location.origin + window.location.pathname + "?demo=" + kind + "&ev=" + index + "&artist=" + encodeURIComponent(a.name);
  function copyPhantom(kind) {
    navigator.clipboard?.writeText(phantomUrl(kind)).catch(() => {});
    setCopiedLink(kind);
    setTimeout(() => setCopiedLink(""), 1600);
  }
  function openPhantom(kind) {
    setPhantom({ kind, ev: index, name: a.name });
    navigate(demoRole(kind), a.id, index);
    if (kind === "dans") setMember((a.crew.find((p) => p.group === "Dancers" && p.status !== "Rejected") || a.crew[0])?.id || "");
  }
  function leavePhantom() {
    setPhantom(null);
    window.history.replaceState(null, "", window.location.pathname);
    navigate(1, a.id, index);
  }
  const phantomBar = phantom && <div className="phantom-bar"><span className="phantom-badge"><Link2 />Link demo simulat · {phantom.kind === "dans" ? "Echipa de dans / Echipa artistului" : "Artist"} · {a.name} · {event.name}</span><button type="button" onClick={leavePhantom}>Înapoi la manager</button></div>;
  const phantomLinks = manager && <section className="phantom-links" aria-label="Linkuri demo">
    <div className="section-intro"><h3>Linkuri demo · {a.name} · {event.name}</h3><span>Simulate, fără cont</span></div>
    {[["dans", "Echipa de dans / Echipa artistului", "Program, cazare, contacte și echipa evenimentului. Fără finanțe."], ["artist", "Artist", "Program, cazare, câștiguri și apel rapid."]].map(([kind, name, note]) => <div className="phantom-link-row" key={kind}>
      <div><strong>{name}</strong><small>{note}</small></div>
      <code title={phantomUrl(kind)}>{phantomUrl(kind).replace(/^https?:\/\//, "")}</code>
      <button type="button" onClick={() => copyPhantom(kind)}><Copy />{copiedLink === kind ? "Copiat" : "Copiază"}</button>
      <button type="button" className="primary" onClick={() => openPhantom(kind)}><ExternalLink />Simulează link</button>
    </div>)}
  </section>;
  const audit = <Panel icon={History} title="Jurnal de activitate">
    <p className="section-description">Modificările echipei, în ordinea înregistrării.</p>
    {!event.log.length && <div className="empty-state">Încă nu sunt modificări. Acțiunile din acest eveniment vor apărea aici.</div>}
    {event.log.map((l) => <div key={l.id} className="line"><small>{l.time} · {l.actor}</small>{l.text}</div>)}
  </Panel>;
  return (
    <>
      {!isTV && <header>
        <div className="shell">
          <a className="brand" href="#" onClick={(e) => { e.preventDefault(); setPage(0); }} aria-label="StarStage · acasă">
            <Star /><span>StarStage <em className="brand-sub">Platform</em></span>
          </a>
          <div className="header-actions">
            <button className="icon-button theme-toggle" title={theme === "dark" ? "Temă deschisă" : "Temă închisă"} aria-label={theme === "dark" ? "Comută pe tema deschisă" : "Comută pe tema închisă"} aria-pressed={theme === "dark"} onClick={toggleTheme}>{theme === "dark" ? <Sun /> : <Moon />}</button>
            <button className="icon-button" title="Ghid de utilizare" aria-label="Ghid de utilizare" onClick={() => open({ help: true })}><BookOpen /></button>
            <button className="icon-button" title="Resetează datele demo" aria-label="Resetează datele demo" onClick={reset}><RotateCcw /></button>
            
          </div>
        </div>
      </header>}
      <div className={"app-shell" + (isTV ? " ros-focused" : "")}>
        {phantomBar}
        <div className="top-dock-wrap">
          <nav className="top-dock" aria-label="Module eveniment">
            
            <div className="dock-links">
              {tabs.map(({label,icon:Icon},i) => <button key={label} aria-label={label} title={label} aria-pressed={page === i} onClick={(e) => { setPage(i); e.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"}); }}><Icon /><span>{label}</span><i className="dock-indicator" /></button>)}
            </div>
          </nav>
        </div>
        <div className="workspace-toolbar">
          {phantom ? <span /> : manager || artist ? <div className="world-pickers">
            <div className="event-picker"><Mic2 /><label><span>{manager ? "PORTOFOLIU · ARTIST" : "ARTIST"}</span><select aria-label="Artist" value={a.name} onChange={(e) => pickArtist(e.target.value)}>{portfolio.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>{manager && <><Edit title="Editează fișa artistului" onClick={() => profile(false)} /><button type="button" className="icon-button" title="Adaugă artist în portofoliu" aria-label="Adaugă artist în portofoliu" onClick={() => profile(true)}><Plus /></button></>}</div>
            <div className="event-picker"><CalendarDays /><label><span>EVENIMENTELE LUI {a.name.toUpperCase()} · {artistEvents.length}</span><select aria-label="Eveniment" value={index} onChange={(e) => { const i = Number(e.target.value); navigate(role, events[i].acts.find((x) => x.name === a.name)?.id || "", i); }}>{artistEvents.map((i) => <option key={events[i].name} value={i}>{events[i].name} · {events[i].date}</option>)}</select></label></div>
          </div> : <div className="event-picker"><CalendarDays /><label><span>EVENIMENT</span><select aria-label="Eveniment" value={index} onChange={(e) => navigate(role, "", Number(e.target.value))}>{events.map((ev,i) => <option key={ev.name} value={i}>{ev.name}</option>)}</select></label></div>}
          {!phantom && <nav className="role-switch" aria-label="Rol demonstrativ">{roles.map(({id,name,icon:Icon}) => <button key={id} aria-pressed={role === id} onClick={() => navigate(id)}><Icon /><span>{name}</span></button>)}</nav>}
        </div>
        <main className={isRundown ? "rundown-layout" : "module-layout"}>
          <div className="workspace">
            <div className="content-panel">
              <div className="content-heading"><div><h2>{selectedTab}</h2></div>
                {tab === "ros" && <div className="agenda-views" role="group" aria-label="Vedere agendă"><button aria-pressed={agendaView === "ros"} onClick={() => setAgendaView("ros")}>Run of Show</button><button aria-pressed={agendaView === "calendar"} onClick={() => setAgendaView("calendar")}>Calendar logistic</button></div>}
                {ops && !isRundown && !["finance", "overview", "access"].includes(tab) && <div className="talent-picker"><ArtistPicker acts={event.acts} value={a.id} onChange={(id) => { setAid(id); setMember(""); close(); }} /><Edit title="Editează artistul coordonat" onClick={() => profile(false)}/><button title="Adaugă artist în program" aria-label="Adaugă artist în program" onClick={() => profile(true)}><Plus /></button></div>}
                {crew && <select aria-label="Membru echipă" value={person?.id || ""} onChange={(e) => setMember(e.target.value)}>{a.crew.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
              </div>
              {a.delay > 0 && <div className="note amber">Program decalat cu {a.delay} min · {a.name}</div>}
              {problem && <div className="note red" role="alert">{problem}</div>}
              <div className="sub" key={index + a.id + role + page}>
                {artist ? (tab === "home" ? <><ArtistHome act={a} when={(at) => ({ label: dateLabel(event, Math.floor(at / DAY)) + " · " + time(at), stamp: dateOf(event, Math.floor(at / DAY)).replaceAll("-", "") + "T" + time(at).replace(":", "") + "00" })} />{timeline}</> : finance) : crew ? (tab === "agenda" ? <>{contactBook}{timeline}</> : person ? passCard("crew",person,a,true) : <p>Managerul poate adăuga membrii echipei.</p>) :
                  tab === "overview" ? (ops ? lineup : <>{managerBrief}{phantomLinks}<div className="section-intro agenda-intro"><h3>Programul lui {a.name}</h3><span>Ora locală · București</span></div>{timeline}</>) :
                  tab === "ros" ? (agendaView === "ros" ? <Suspense fallback={null}><RunOfShow key={event.name} event={event} screen={rundownScreen} setScreen={setRundownScreen} canEdit={staff} canCall={ops} onChange={updateRundown} onBack={() => setRundownScreen(false)} onLogistics={() => setAgendaView("calendar")} /></Suspense> : timeline) : tab === "team" ? <Panel title="Team" icon={Users}>{ops && headcount}<div className="roster-head"><h3>Echipa artistului{ops ? "" : " · " + a.name}</h3><p>{ops ? "Trimisă de managerul fiecărui artist. Aici vezi cine e cine și starea acreditării; cererile noi le aprobi din Acces." : "Merge cu artistul la fiecare concert: dansatori, band, DJ, tehnicienii proprii. Fiecare persoană nouă ajunge la organizator pentru aprobare și primește brățara de acces (QR)."}</p></div><TeamList acts={ops ? event.acts : [a]} canEdit={manager} onAdd={(act) => editPerson("crew", undefined, act)} onEdit={(act, p) => editPerson("crew", p, act)} onPass={(act, p) => open({ kind: "crew", id: p.id, aid: act.id })} onDetails={(act) => profile(false, act)} />{supportRoster}{contactBook}</Panel> : tab === "riders" ? riders : tab === "guests" ? <div className="artist-lists">
                    {[a].map((artist) => <section key={artist.id} className="artist-party-card" aria-label={`Liste pentru ${artist.name}`}>
                      <div className="party-heading"><span className="artist-monogram" aria-hidden="true">{artist.name.slice(0,1)}</span><div><h3>{artist.name}</h3><small>{artist.format} · {showTime(artist)}</small></div><span className="party-total">{count(artist,"crew") + count(artist,"guest")} persoane</span></div>
                      <details className="touring-party"><summary><Users /><span>Echipa artistului <small>Touring party</small></span><b>{count(artist,"crew")} / {artist.crewLimit}</b></summary>{roster("crew",artist)}</details>
                      {roster("guest",artist)}
                    </section>)}
                  </div> : tab === "access" ? gate : tab === "finance" ? finance : audit}
              </div>
            </div>
          </div>
          {showRequests && requests}
        </main>
        {tab === "overview" && <footer><span><Star /> StarStage</span><button className="flat" onClick={() => open({help:true})}>Ghid & informații demo <ArrowUpRight /></button></footer>}
      </div>
      {showRequests && <button ref={requestsTriggerRef} className="requests-fab" aria-label={drawer ? "Închide panoul echipei" : "Deschide cererile echipei"} aria-expanded={drawer} aria-controls="requests" aria-haspopup="dialog" onClick={() => setDrawer(!drawer)}>{drawer ? <X /> : <MessageCircle />}{!drawer && tickets.length > 0 && <span className="requests-fab-count">{tickets.length > 99 ? '99+' : tickets.length}</span>}</button>}
      {modal?.help && <Modal title="Ghid StarStage" close={close}><Guide /></Modal>}
      {modal?.fields && <Editor config={modal} close={close} />}
      {modal?.kind && (
        <Modal title="Acreditare digitală" close={close}>
          {holder ? passCard(modal.kind, holder, target) : "Acreditare eliminată"}
          {pulse && <small role="status">{pulse.text}</small>}
        </Modal>
      )}
      {pulse && !modal && !isRundown && (
        <aside role="status">
          <Activity />
          <div>
            <b>Activitate înregistrată</b>
            <div>{pulse.text}</div>
          </div>
        </aside>
      )}
    </>
  );
}

