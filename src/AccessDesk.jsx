import { useDeferredValue, useMemo, useState } from "react";
import { Search, Check, X, QrCode, ChevronRight, ArrowUp, ArrowDown, Phone } from "lucide-react";
import { translate as tr } from "./labels";
import "./AccessDesk.css";

// Accreditation desk: one row per access request, built for thousands of rows.
// Approval, wristband and check-in are three separate facts and get three columns.
const PAGE = 50;
const views = [["all", "Toate"], ["pending", "De aprobat"], ["approved", "Aprobate"], ["rejected", "Respinse"]];
const inView = { all: () => true, pending: (s) => s === "Pending", approved: (s) => s === "Approved" || s === "Checked-In", rejected: (s) => s === "Rejected" || s === "Revoked" };
const statusOrder = { Pending: 0, Approved: 1, "Checked-In": 2, Revoked: 3, Rejected: 4 };
const approval = { Pending: ["pending", "În așteptare"], Approved: ["approved", "Aprobat"], "Checked-In": ["approved", "Aprobat"], Rejected: ["rejected", "Respins"], Revoked: ["rejected", "Revocat"] };
const collator = new Intl.Collator("ro", { sensitivity: "base", numeric: true });
const keyOf = ({ x, kind, p }) => `${x.id}:${kind}:${p.id}`;
const roleOf = ({ kind, p }) => kind === "guest" ? p.role || "Invitat" : p.role || tr(p.group) || "Echipă";
const sorters = {
  person: (a, b) => collator.compare(a.p.name, b.p.name),
  artist: (a, b) => collator.compare(a.x.name, b.x.name) || collator.compare(a.p.name, b.p.name),
  zone: (a, b) => collator.compare(tr(a.p.zone) || "", tr(b.p.zone) || "") || collator.compare(a.p.name, b.p.name),
  status: (a, b) => (statusOrder[a.p.status] ?? 9) - (statusOrder[b.p.status] ?? 9) || collator.compare(a.p.name, b.p.name),
};

function Wristband({ p }) {
  if (!p.pass) return <span className="acc-muted">—</span>;
  const live = p.status === "Approved" || p.status === "Checked-In";
  return <span className={"acc-band" + (live ? "" : " is-void")} title={live ? "Brățară emisă" : "Brățară anulată"}><span>{live ? "Emisă" : "Anulată"}</span><code>{p.pass}</code></span>;
}
function CheckIn({ p }) {
  if (p.status === "Checked-In") return <span className="acc-checkin is-in">Intrat{p.at && <time>{p.at.slice(0, 5)}</time>}</span>;
  if (p.status === "Approved") return <span className="acc-checkin">Neintrat</span>;
  return <span className="acc-muted">—</span>;
}

export default function AccessDesk({ rows, managerOf, onDecide, onBulk, onPass }) {
  const [view, setView] = useState("pending");
  const [query, setQuery] = useState("");
  const [artist, setArtist] = useState("");
  const [zone, setZone] = useState("");
  const [kind, setKind] = useState("");
  const [entry, setEntry] = useState("");
  const [sort, setSort] = useState({ key: "status", dir: 1 });
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState(() => new Set());
  const [open, setOpen] = useState(null);
  const [confirmReject, setConfirmReject] = useState(false);
  const search = useDeferredValue(query.trim().toLocaleLowerCase("ro"));

  const artists = useMemo(() => [...new Map(rows.map(({ x }) => [x.id, x.name])).entries()].sort((a, b) => collator.compare(a[1], b[1])), [rows]);
  const zones = useMemo(() => [...new Set(rows.map(({ p }) => p.zone).filter(Boolean))].sort((a, b) => collator.compare(tr(a), tr(b))), [rows]);
  // Everything but the status view, so the view counts follow the other filters.
  const scoped = useMemo(() => rows.filter((r) => {
    if (artist && r.x.id !== artist) return false;
    if (zone && r.p.zone !== zone) return false;
    if (kind && r.kind !== kind) return false;
    if (entry === "in" && r.p.status !== "Checked-In") return false;
    if (entry === "out" && r.p.status !== "Approved") return false;
    if (!search) return true;
    return [r.p.name, r.x.name, roleOf(r), r.p.pass, tr(r.p.zone), r.p.notes].some((v) => v && String(v).toLocaleLowerCase("ro").includes(search));
  }), [rows, artist, zone, kind, entry, search]);
  const counts = useMemo(() => Object.fromEntries(views.map(([id]) => [id, scoped.filter((r) => inView[id](r.p.status)).length])), [scoped]);
  const list = useMemo(() => scoped.filter((r) => inView[view](r.p.status)).sort((a, b) => sort.dir * sorters[sort.key](a, b)), [scoped, view, sort]);
  const shown = list.slice(0, limit);
  const pendingInList = useMemo(() => list.filter((r) => r.p.status === "Pending"), [list]);
  const picked = rows.filter((r) => selected.has(keyOf(r)) && r.p.status === "Pending");
  const allPicked = pendingInList.length > 0 && pendingInList.every((r) => selected.has(keyOf(r)));
  const filtered = Boolean(search || artist || zone || kind || entry);

  const reset = (fn) => (value) => { fn(value); setLimit(PAGE); setConfirmReject(false); };
  const toggle = (r) => setSelected((s) => { const n = new Set(s); if (n.has(keyOf(r))) n.delete(keyOf(r)); else n.add(keyOf(r)); return n; });
  const toggleAll = () => setSelected(allPicked ? new Set() : new Set(pendingInList.map(keyOf)));
  const bySort = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }));
  const bulk = (status) => { onBulk(picked, status); setSelected(new Set()); setConfirmReject(false); };
  const clear = () => { setQuery(""); setArtist(""); setZone(""); setKind(""); setEntry(""); setLimit(PAGE); };
  const header = (key, label) => <th scope="col" aria-sort={sort.key === key ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
    <button type="button" className="acc-sort" onClick={() => bySort(key)}>{label}{sort.key === key && (sort.dir > 0 ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />)}</button>
  </th>;

  return <section className="acc" aria-label="Acreditări">
    <div className="acc-toolbar">
      <div className="acc-views" role="group" aria-label="Stare aprobare">
        {views.map(([id, label]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => reset(setView)(id)}>{label}<b>{counts[id]}</b></button>)}
      </div>
      <label className="acc-search"><Search aria-hidden="true" /><span className="sr-only">Caută</span><input type="search" value={query} onChange={(e) => reset(setQuery)(e.target.value)} placeholder="Caută nume, artist, rol sau cod brățară" /></label>
      <div className="acc-filters">
        <select aria-label="Artist" value={artist} onChange={(e) => reset(setArtist)(e.target.value)}><option value="">Toți artiștii</option>{artists.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
        <select aria-label="Zonă de acces" value={zone} onChange={(e) => reset(setZone)(e.target.value)}><option value="">Toate zonele</option>{zones.map((z) => <option key={z} value={z}>{tr(z)}</option>)}</select>
        <select aria-label="Tip" value={kind} onChange={(e) => reset(setKind)(e.target.value)}><option value="">Echipă și invitați</option><option value="crew">Echipă</option><option value="guest">Invitați</option></select>
        <select aria-label="Check-in" value={entry} onChange={(e) => reset(setEntry)(e.target.value)}><option value="">Orice check-in</option><option value="in">Intrați</option><option value="out">Neintrați</option></select>
        {filtered && <button type="button" className="acc-clear" onClick={clear}>Resetează filtrele</button>}
      </div>
    </div>

    {picked.length > 0 && <div className="acc-bulk" role="region" aria-label="Acțiuni pe selecție">
      <span><b>{picked.length}</b> {picked.length === 1 ? "cerere selectată" : "cereri selectate"}</span>
      <button type="button" className="primary" onClick={() => bulk("Approved")}><Check />Aprobă {picked.length}</button>
      {confirmReject
        ? <button type="button" className="acc-danger" onClick={() => bulk("Rejected")}>Confirmă respingerea a {picked.length}</button>
        : <button type="button" onClick={() => setConfirmReject(true)}><X />Respinge</button>}
      <button type="button" className="acc-link" onClick={() => { setSelected(new Set()); setConfirmReject(false); }}>Anulează selecția</button>
    </div>}

    <div className="acc-scroll" tabIndex={0} role="region" aria-label="Tabel acreditări, derulare orizontală">
      <table className="acc-table">
        <caption className="sr-only">Cereri de acreditare: {list.length} rezultate</caption>
        <thead><tr>
          <th scope="col" className="acc-pick"><input type="checkbox" aria-label="Selectează toate cererile în așteptare din listă" checked={allPicked} disabled={!pendingInList.length} onChange={toggleAll} /></th>
          {header("person", "Persoană")}
          {header("artist", "Artist")}
          <th scope="col">Rol</th>
          {header("zone", "Zonă de acces")}
          {header("status", "Aprobare")}
          <th scope="col">Brățară</th>
          <th scope="col">Check-in</th>
          <th scope="col"><span className="sr-only">Acțiuni</span></th>
        </tr></thead>
        <tbody>{shown.flatMap((r) => {
          const id = keyOf(r), { x, p } = r, expanded = open === id, [tone, label] = approval[p.status] || ["", p.status];
          const m = managerOf(x);
          const line = <tr key={id} className={"acc-row is-" + tone + (selected.has(id) ? " is-selected" : "")}>
            <td className="acc-pick">{p.status === "Pending" && <input type="checkbox" aria-label={`Selectează ${p.name}`} checked={selected.has(id)} onChange={() => toggle(r)} />}</td>
            <td className="acc-person"><div>
              <button type="button" className="acc-expand" aria-expanded={expanded} aria-controls={id + "-detail"} aria-label={`${expanded ? "Ascunde" : "Arată"} detaliile pentru ${p.name}`} onClick={() => setOpen(expanded ? null : id)}><ChevronRight /></button>
              <span><strong>{p.name}</strong><small>{r.kind === "guest" ? "Invitat" : "Echipă"}</small></span>
            </div></td>
            <td>{x.name}</td>
            <td>{roleOf(r)}</td>
            <td>{tr(p.zone) || <span className="acc-muted">—</span>}</td>
            <td><span className={"acc-status is-" + tone}>{label}</span></td>
            <td><Wristband p={p} /></td>
            <td><CheckIn p={p} /></td>
            <td className="acc-actions"><div>{p.status === "Pending"
              ? <><button type="button" className="acc-approve" onClick={() => onDecide(r, "Approved")}><Check />Aprobă</button><button type="button" className="acc-icon" aria-label={`Respinge ${p.name}`} title="Respinge" onClick={() => onDecide(r, "Rejected")}><X /></button></>
              : (p.status === "Approved" || p.status === "Checked-In") && <button type="button" className="acc-icon" aria-label={`Brățara lui ${p.name}`} title="Brățara (QR)" onClick={() => onPass(r)}><QrCode /></button>}</div></td>
          </tr>;
          if (!expanded) return [line];
          return [line, <tr key={id + "-detail"} id={id + "-detail"} className="acc-detail"><td colSpan={9}><dl>
            {p.notes && <div className="acc-detail-wide"><dt>Notă</dt><dd>{p.notes}</dd></div>}
            {r.kind === "crew" && p.group && <div><dt>Grup</dt><dd>{tr(p.group)}</dd></div>}
            {r.kind === "crew" && p.call && <div><dt>Ora de prezentare</dt><dd>{p.call}</dd></div>}
            {r.kind === "crew" && p.presence && <div><dt>Prezență</dt><dd>{tr(p.presence)}{p.eta ? `, sosire ${p.eta}` : ""}</dd></div>}
            {p.pass && <div><dt>Cod brățară</dt><dd><code>{p.pass}</code></dd></div>}
            {p.at && <div><dt>Ultima schimbare</dt><dd>{p.at}</dd></div>}
            <div><dt>Cerere trimisă de</dt><dd>{m ? <>{m.name}, {m.role}{m.phone && <a className="acc-phone" href={"tel:" + String(m.phone).replace(/[^+0-9]/g, "")}><Phone aria-hidden="true" />{m.phone}</a>}</> : "Managerul artistului"}</dd></div>
          </dl></td></tr>];
        })}</tbody>
      </table>
      {!list.length && <div className="acc-empty">{filtered ? <>Nicio cerere nu corespunde filtrelor. <button type="button" className="acc-link" onClick={clear}>Resetează filtrele</button></> : view === "pending" ? "Nicio cerere în așteptare." : "Nicio cerere în această categorie."}</div>}
    </div>
    {list.length > 0 && <div className="acc-footer">
      <span>{shown.length} din {list.length}</span>
      {list.length > limit && <button type="button" onClick={() => setLimit((n) => n + PAGE)}>Afișează încă {Math.min(PAGE, list.length - limit)}</button>}
    </div>}
  </section>;
}
