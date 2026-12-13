import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { budgetOf, clock, clockInput, contractOptions, defaultStages, eur, lineupIssues, overlaps, parseClock, resolveLineup, tiers, writeSlot } from "./lineup";
import "./Talent.css";

// Organizer-only: talent budget, contracted lineup and the contract-aware slot table.
export default function Talent({ event, onApply }) {
  const [error, setError] = useState("");
  const [nonce, setNonce] = useState(0);
  const newArtistId = useRef(null);
  const [artistAdded, setArtistAdded] = useState(false);
  useEffect(() => {
    if (!artistAdded) return;
    const timer = setTimeout(() => setArtistAdded(false), 4000);
    return () => clearTimeout(timer);
  }, [artistAdded]);
  useEffect(() => {
    if (!newArtistId.current) return;
    const input = document.getElementById(`talent-name-${newArtistId.current}`);
    if (input) {
      input.scrollIntoView({ block: "center", behavior: "smooth" });
      input.focus({ preventScroll: true });
      input.select();
    }
    newArtistId.current = null;
  }, [event]);
  const locked = Boolean(event.scheduleLocked);
  const rows = resolveLineup(event.talent, event.acts);
  const issues = lineupIssues(rows);
  const money = budgetOf(event, rows);
  const stages = [...new Set([...defaultStages, ...rows.map((r) => r.slot?.stage).filter(Boolean)])];
  const slotted = rows.filter((r) => r.slot).toSorted((x, y) => x.slot.stage.localeCompare(y.slot.stage) || x.slot.at - y.slot.at);
  const unslotted = rows.filter((r) => !r.slot);
  const share = (n) => (money.budget ? Math.min(100, (n / money.budget) * 100) : 0) + "%";

  const apply = (message, change) => { setError(""); onApply(message, (ev) => change(ev)); };
  const reject = (message) => { setError(message); setNonce((n) => n + 1); };
  function setField(row, field, value) {
    if (row[field] === value) return;
    apply(`Lineup · ${row.name}: ${fieldLabel[field]} actualizat`, (ev) => {
      const act = row.linked && field === "fee" && ev.acts.find((x) => x.id === row.actId);
      if (act) act.settlement = { ...act.settlement, gross: value, updated: new Date().toISOString() };
      else Object.assign(ev.talent.lineup.find((r) => r.id === row.id), { [field]: value });
    });
  }
  // Slots never overlap on a stage; a slot longer than the contract is allowed but flagged.
  function setSlot(row, patch) {
    const base = row.slot || { stage: row.stage || "", at: Number.isFinite(row.at) ? row.at : null, length: row.length || row.contractMaxMinutes };
    const slot = { ...base, ...patch };
    if (!slot.stage || !Number.isFinite(slot.at) || !(slot.length > 0)) {
      if (row.linked) return reject(`${row.name} are nevoie de scenă, oră de început și durată.`);
      return apply(`Slot ${row.name} pregătit`, (ev) => { Object.assign(ev.talent.lineup.find((r) => r.id === row.id), { stage: slot.stage || "", at: Number.isFinite(slot.at) ? slot.at : null, length: slot.length || null }); });
    }
    const clash = rows.find((o) => o.id !== row.id && o.slot && overlaps(slot, o.slot));
    if (clash) return reject(`Suprapunere pe ${slot.stage}: ${clash.name} cântă ${clock(clash.slot.at)}–${clock(clash.slot.at + clash.slot.length)}. Slotul lui ${row.name} nu a fost modificat.`);
    apply(`Slot ${row.name} · ${slot.stage} ${clock(slot.at)}–${clock(slot.at + slot.length)}`, (ev) => writeSlot(ev, row.id, slot));
  }
  function addAct() {
    const id = "talent-" + crypto.randomUUID().slice(0, 8);
    apply("Lineup · artist nou adăugat", (ev) => { ev.talent.lineup.push({ id, name: "Artist nou", tier: "Local", fee: 0, contractMaxMinutes: 45, stage: "", at: null, length: null, riders: [] }); });
    newArtistId.current = id;
    setArtistAdded(true);
  }
  function removeAct(row) {
    if (!confirm(`Elimini ${row.name} din lineup?`)) return;
    apply(`Lineup · ${row.name} eliminat`, (ev) => { ev.talent.lineup = ev.talent.lineup.filter((r) => r.id !== row.id); });
  }
  const status = (row) => {
    if (!row.slot) return <span className="talent-badge is-plain">Neprogramat</span>;
    const { over, clash } = issues[row.id];
    return <span className="talent-status">
      <span>{row.slot.stage} · {clock(row.slot.at)}–{clock(row.slot.at + row.slot.length)}</span>
      {over > 0 && <span className="talent-badge is-warn"><AlertTriangle aria-hidden="true" />Depășește contractul cu {over} min</span>}
      {clash.length > 0 && <span className="talent-badge is-clash"><AlertTriangle aria-hidden="true" />Suprapunere cu {clash.join(", ")}</span>}
    </span>;
  };

  return <section className="talent" aria-label="Buget Talent & Lineup">
    <div className="talent-head">
      <div><h3>Buget Talent & Lineup</h3><p>Lineup-ul contractat al evenimentului. Doar artiștii din portofoliul StarStage au program în Manager și Artist.</p></div>
      <div className="talent-mode" role="group" aria-label="Permisiune program">
        <button type="button" aria-pressed={!locked} onClick={() => locked && apply("Program · editare permisă", (ev) => { ev.scheduleLocked = false; })}><Pencil aria-hidden="true" />Poate edita programul/tabelul</button>
        <button type="button" aria-pressed={locked} onClick={() => !locked && apply("Program · doar vizualizare", (ev) => { ev.scheduleLocked = true; })}><Lock aria-hidden="true" />Doar vizualizare</button>
      </div>
    </div>

    <div className="talent-budget">
      <div className="talent-stats">
        <div><small>Buget alocat artiști · din Finanțe</small>{locked ? <strong>{eur(money.budget)}</strong> : <label className="talent-money"><input key={"budget" + nonce + money.budget} type="number" min="0" step="1000" aria-label="Buget alocat artiști" defaultValue={money.budget} onBlur={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0 && n !== money.budget) apply(`Buget alocat artiști: ${eur(n)}`, (ev) => { ev.ledger ??= { initial: 0, income: 0, items: [] }; ev.ledger.artistBudget = n; }); }} /><span>€</span></label>}</div>
        <div><small>Internațional</small><strong>{eur(money.international)}</strong></div>
        <div><small>Local</small><strong>{eur(money.local)}</strong></div>
        <div className={money.remaining < 0 ? "is-over" : ""}><small>Buget rămas</small><strong>{eur(money.remaining)}</strong></div>
      </div>
      <div className="talent-meter" aria-hidden="true"><i className="is-international" style={{ width: share(money.international) }} /><i className="is-local" style={{ width: share(money.local) }} /></div>
      {money.remaining < 0 && <p className="talent-alert" role="alert"><AlertTriangle aria-hidden="true" />Onorariile depășesc bugetul alocat artiștilor în Finanțe cu {eur(-money.remaining)}.</p>}
    </div>

    <div className="talent-block">
      <div className="talent-block-head"><h4>Lineup contractat <small>{rows.length} artiști</small></h4>{!locked && <button type="button" onClick={addAct}><Plus aria-hidden="true" />Adaugă artist</button>}</div>
      {artistAdded && <p className="talent-added" role="status">Artist adăugat. Completează numele în rândul nou.</p>}
      <div className="talent-scroll">
        <table className="talent-table">
          <thead><tr><th scope="col">Artist</th><th scope="col">Tip</th><th scope="col" className="num">Onorariu</th><th scope="col">Durată max. contract</th><th scope="col">Slot</th>{!locked && <th scope="col"><span className="sr-only">Acțiuni</span></th>}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}>
            <td>{locked || row.linked ? <strong className={locked ? "" : "is-inset"}>{row.name}{row.linked && <small>Portofoliu StarStage</small>}</strong> : <input id={`talent-name-${row.id}`} key={"name" + nonce + row.name} aria-label={`Nume artist ${row.name}`} defaultValue={row.name} onBlur={(e) => { const v = e.target.value.trim(); if (v) setField(row, "name", v); else reject("Numele artistului nu poate fi gol."); }} />}</td>
            <td>{locked ? row.tier : <select aria-label={`Tip ${row.name}`} value={row.tier} onChange={(e) => setField(row, "tier", e.target.value)}>{tiers.map((t) => <option key={t}>{t}</option>)}</select>}</td>
            <td className="num">{locked ? eur(row.fee) : <label className="talent-money"><input key={"fee" + nonce + row.fee} type="number" min="0" step="500" aria-label={`Onorariu ${row.name}`} defaultValue={row.fee} onBlur={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0) setField(row, "fee", n); else reject("Onorariul trebuie să fie un număr pozitiv."); }} /><span>€</span></label>}</td>
            <td>{locked ? row.contractMaxMinutes + " min" : <select aria-label={`Durată maximă contract ${row.name}`} value={row.contractMaxMinutes} onChange={(e) => setField(row, "contractMaxMinutes", Number(e.target.value))}>{[...new Set([...contractOptions, row.contractMaxMinutes])].toSorted((x, y) => x - y).map((n) => <option key={n} value={n}>{n} min</option>)}</select>}</td>
            <td>{status(row)}</td>
            {!locked && <td className="talent-actions">{!row.linked && <button type="button" aria-label={`Elimină ${row.name}`} onClick={() => removeAct(row)}><Trash2 aria-hidden="true" /></button>}</td>}
          </tr>)}</tbody>
        </table>
      </div>
    </div>

    <div className="talent-block">
      <div className="talent-block-head"><h4>Tabel sloturi & program scene <small>{slotted.length} programați{unslotted.length ? ` · ${unslotted.length} fără slot` : ""}</small></h4>{locked && <span className="talent-locked"><Lock aria-hidden="true" />Doar vizualizare</span>}</div>
      {error && <p className="talent-alert" role="alert"><AlertTriangle aria-hidden="true" />{error}</p>}
      <div className="talent-scroll">
        <table className="talent-table">
          <thead><tr><th scope="col">Artist</th><th scope="col">Scenă</th><th scope="col">Început</th><th scope="col">Durată</th><th scope="col">Final</th><th scope="col">Contract</th></tr></thead>
          <tbody>{[...slotted, ...unslotted].map((row) => { const s = row.slot; const { over, clash } = issues[row.id]; return <tr key={row.id} className={over || clash.length ? "has-issue" : ""}>
            <td><strong>{row.name}{row.linked && <small>Sincronizat cu Manager și Artist</small>}</strong></td>
            <td>{locked ? s?.stage || "—" : <><input key={"stage" + nonce + (s?.stage || "") + row.stage} list="talent-stages" aria-label={`Scenă ${row.name}`} defaultValue={s?.stage || row.stage || ""} placeholder="Alege scena" onBlur={(e) => { const v = e.target.value.trim(); if (v !== (s?.stage || row.stage || "")) setSlot(row, { stage: v }); }} /></>}</td>
            <td>{locked ? (s ? clock(s.at) : "—") : <input key={"at" + nonce + (s?.at ?? row.at)} className="talent-clock" inputMode="numeric" pattern="[0-2]?[0-9]:[0-5][0-9]" placeholder="HH:MM" maxLength={5} aria-label={`Început ${row.name}`} defaultValue={Number.isFinite(s?.at ?? row.at) ? clockInput(s?.at ?? row.at) : ""} onBlur={(e) => { const n = parseClock(e.target.value); if (n == null) return e.target.value && reject("Ora de început nu este validă."); if (n !== (s?.at ?? row.at)) setSlot(row, { at: n }); }} />}</td>
            <td>{locked ? (s ? s.length + " min" : "—") : <label className="talent-money"><input key={"len" + nonce + (s?.length ?? row.length)} type="number" min="5" max="240" step="5" aria-label={`Durată ${row.name}`} defaultValue={s?.length ?? row.length ?? row.contractMaxMinutes} onBlur={(e) => { const n = Number(e.target.value); if (!(n > 0 && n <= 240)) return reject("Durata slotului trebuie să fie între 5 și 240 de minute."); if (n !== (s?.length ?? row.length)) setSlot(row, { length: n }); }} /><span>min</span></label>}</td>
            <td className="mono">{s ? clock(s.at + s.length) : "—"}</td>
            <td>{s ? <span className="talent-status">
              {!over && !clash.length && <span className="talent-badge is-ok">În limita a {row.contractMaxMinutes} min</span>}
              {over > 0 && <span className="talent-badge is-warn"><AlertTriangle aria-hidden="true" />+{over} min peste {row.contractMaxMinutes} min</span>}
              {clash.length > 0 && <span className="talent-badge is-clash"><AlertTriangle aria-hidden="true" />Suprapunere</span>}
            </span> : <span className="talent-badge">Max. {row.contractMaxMinutes} min</span>}</td>
          </tr>; })}</tbody>
        </table>
      </div>
      <datalist id="talent-stages">{stages.map((s) => <option key={s} value={s} />)}</datalist>
    </div>
  </section>;
}

const fieldLabel = { name: "nume", tier: "tip", fee: "onorariu", contractMaxMinutes: "durată maximă" };
