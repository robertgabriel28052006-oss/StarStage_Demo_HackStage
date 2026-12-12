import { useDeferredValue, useState } from "react";
import { Mic2, Pencil, Plus, QrCode, Search } from "lucide-react";
import { translate as tr, passStatus } from "./labels";
import "./TeamList.css";

const statuses = ["Pending", "Approved", "Checked-In", "Rejected", "Revoked"];
const tones = { Pending: "amber", Approved: "green", "Checked-In": "blue", Rejected: "red", Revoked: "red" };
const fold = (text) => String(text || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const label = passStatus;
const isActive = (p) => !["Rejected", "Revoked"].includes(p.status);
const isValid = (p) => ["Approved", "Checked-In"].includes(p.status);

// Only facts the gate knows: a scanned wristband means checked in. No location guesses.
function presence(p) {
  return p.status === "Checked-In" ? "check-in făcut" : "";
}

function arrival(act, crew) {
  const issued = crew.filter(isValid).length;
  const checked = crew.filter((p) => p.status === "Checked-In").length;
  const pending = crew.filter((p) => p.status === "Pending").length;
  return `Acreditare: ${issued} brățări emise · ${checked} check-in · ${pending} în așteptare`;
}

export default function TeamList({ acts, canEdit, onAdd, onEdit, onPass, onDetails }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [group, setGroup] = useState("");
  const search = fold(useDeferredValue(query).trim());
  const groups = [...new Set(acts.flatMap((act) => act.crew.map((p) => p.group)))].filter(Boolean);
  const filtering = Boolean(search || status || group);
  const sections = acts
    .map((act) => ({
      act,
      people: act.crew.filter(
        (p) =>
          (!status || p.status === status) &&
          (!group || p.group === group) &&
          (!search || [p.name, p.role, p.pass, act.name, tr(p.group)].some((value) => fold(value).includes(search))),
      ),
    }))
    .filter(({ people }) => !filtering || people.length);

  return (
    <div className="team-list">
      <div className="team-tools">
        <label className="team-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            name="team-search"
            aria-label="Caută în echipă"
            placeholder="Caută după nume, rol, artist sau cod…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select aria-label="Filtrează după stare" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Toate stările</option>
          {statuses.map((value) => <option key={value} value={value}>{label(value)}</option>)}
        </select>
        <select aria-label="Filtrează după grup" value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="">Toate grupurile</option>
          {groups.map((value) => <option key={value} value={value}>{tr(value)}</option>)}
        </select>
      </div>

      {sections.length ? (
        <table className="team-table">
          <thead>
            <tr>
              <th scope="col">Cod</th>
              <th scope="col">Persoană</th>
              <th scope="col">Zonă de acces</th>
              <th scope="col">Stare</th>
              {canEdit && <th scope="col"><span className="sr-only">Acțiuni</span></th>}
            </tr>
          </thead>
          {sections.map(({ act, people }) => {
            const used = act.crew.filter(isActive).length;
            return (
              <tbody key={act.id}>
                <tr className="team-artist">
                  <th scope="rowgroup" colSpan={canEdit ? 5 : 4}>
                    <div className="team-artist-row">
                      <div className="team-artist-name">
                        <Mic2 aria-hidden="true" />
                        <span>
                          <strong>{act.name}</strong>
                          <small>
                            {act.format}
                            {canEdit && <button type="button" className="team-link" onClick={() => onDetails(act)}>Detalii</button>}
                          </small>
                        </span>
                      </div>
                      <div className="team-artist-meta">
                        <span className="team-quota">Membri: {used}/{act.crewLimit}</span>
                        {canEdit && (
                          <button type="button" className="team-add" disabled={used >= act.crewLimit} onClick={() => onAdd(act)}>
                            <Plus aria-hidden="true" />Membru
                          </button>
                        )}
                      </div>
                    </div>
                  </th>
                </tr>
                <tr className="team-note">
                  <td colSpan={canEdit ? 5 : 4}>{arrival(act, act.crew)}</td>
                </tr>
                {people.length ? (
                  people.map((p) => (
                    <tr key={p.id} className={isActive(p) ? "" : "is-inactive"}>
                      <td className="team-code" translate="no">{p.pass || "—"}</td>
                      <td className="team-person">
                        <strong>{p.name}</strong>
                        <small>{[p.role, tr(p.group), presence(p)].filter(Boolean).join(" · ")}</small>
                      </td>
                      <td className="team-zone">{tr(p.zone)}</td>
                      <td>
                        {isValid(p) ? (
                          <button type="button" className={`team-status ${tones[p.status]}`} aria-label={`${label(p.status)}, deschide acreditarea ${p.name}`} onClick={() => onPass(act, p)}>
                            <QrCode aria-hidden="true" />{label(p.status)}
                          </button>
                        ) : (
                          <span className={`team-status ${tones[p.status] || ""}`}>{label(p.status)}</span>
                        )}
                      </td>
                      {canEdit && (
                        <td className="team-actions">
                          <button type="button" aria-label={`Editează ${p.name}`} onClick={() => onEdit(act, p)}><Pencil aria-hidden="true" /></button>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr className="team-empty"><td colSpan={canEdit ? 5 : 4}>Niciun membru adăugat încă.</td></tr>
                )}
              </tbody>
            );
          })}
        </table>
      ) : (
        <p className="team-none">Nicio persoană nu corespunde căutării.</p>
      )}
    </div>
  );
}
