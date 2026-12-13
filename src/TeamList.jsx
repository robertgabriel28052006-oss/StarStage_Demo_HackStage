import { useDeferredValue, useState } from "react";
import { ChevronDown, Mic2, Pencil, Plus, QrCode, Search } from "lucide-react";
import { translate as tr, passStatus } from "./labels";
import "./TeamList.css";

const statuses = ["Pending", "Approved", "Checked-In", "Rejected", "Revoked"];
const tones = { Pending: "amber", Approved: "ok", "Checked-In": "blue", Rejected: "red", Revoked: "red" };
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
  return `${issued} ${issued === 1 ? "brățară emisă" : "brățări emise"} · ${checked} check-in · ${pending} în așteptare`;
}

export default function TeamList({ acts, canEdit, collapsible = false, onAdd, onEdit, onPass, onDetails }) {
  const [openIds, setOpenIds] = useState([]);
  const toggle = (id) => setOpenIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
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
        sections.map(({ act, people }) => {
          const used = act.crew.filter(isActive).length;
          // Search and filters always reveal their matches, even in a collapsed section.
          const expanded = !collapsible || filtering || openIds.includes(act.id);
          const rosterId = "team-roster-" + act.id;
          const summary = (
            <>
              <div className="team-artist-name">
                <Mic2 aria-hidden="true" />
                <span>
                  <strong>{act.name}</strong>
                  {canEdit && <small><button type="button" className="team-link" onClick={() => onDetails(act)}>Profilul artistului</button></small>}
                </span>
              </div>
              <div className="team-artist-meta">
                <span className="team-quota" title="Doar echipa care călătorește cu artistul; invitații nu sunt incluși">Echipă {used}/{act.crewLimit}</span>
                <span className="team-accreditation" title="Acreditările echipei acestui artist; totalul evenimentului include și invitații">{arrival(act, act.crew)}</span>
                {canEdit && (
                  <button type="button" className="team-add" disabled={used >= act.crewLimit} onClick={() => onAdd(act)}>
                    <Plus aria-hidden="true" />Membru
                  </button>
                )}
                {collapsible && <ChevronDown className="team-chevron" aria-hidden="true" />}
              </div>
            </>
          );
          return (
            <section key={act.id} className={"team-section" + (expanded ? " is-open" : "")} aria-label={"Echipa artistului " + act.name}>
              {collapsible ? (
                <button type="button" className="team-artist-row team-toggle" aria-expanded={expanded} aria-controls={rosterId} disabled={filtering} onClick={() => toggle(act.id)}>{summary}</button>
              ) : (
                <div className="team-artist-row">{summary}</div>
              )}
              <div className="team-collapse" id={rosterId} inert={!expanded}>
                <div>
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
                    <tbody>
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
                  </table>
                </div>
              </div>
            </section>
          );
        })
      ) : (
        <p className="team-none">Nicio persoană nu corespunde căutării.</p>
      )}
    </div>
  );
}
