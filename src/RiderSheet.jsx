import { useState } from 'react';
import { Plus, ChevronDown, Pencil, FileText, Download } from 'lucide-react';
import "./RiderSheet.css";

const ready = (row) => ['Ready in Green Room', 'Ready on Stage'].includes(row.status);

// author (Manager): writes the rider, no delivery checkboxes. Without onEdit (Organizer): read and check off only.
export default function RiderSheet({ artist, event, onEdit, onStatus, onDownload, author = false, subtitle }) {
  const [expanded, setExpanded] = useState([]);
  const completed = artist.riders.filter(ready).length;
  const locations = [...new Set(artist.riders.map((row) => row.location || ''))];
  const toggleDetails = (id) => setExpanded((ids) => ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  return <section className={"rider-sheet-workspace" + (author ? " is-author" : "")} aria-label={`Rider digital ${artist.name}`}>
    <div className="sheet-toolbar"><span><FileText />Rider digital</span><span className="sheet-toolbar-actions">{onDownload && <button onClick={onDownload} disabled={!artist.riders.length}><Download />Descarcă .docx</button>}{onEdit && <button className={author ? "primary" : undefined} onClick={() => onEdit()}><Plus />Adaugă cerință</button>}</span></div>
    <article className="rider-paper">
      <div className="sheet-masthead"><span>STARSTAGE PLATFORM</span><span className="sheet-venue">{event.venue} · {event.date}</span></div>
      <div className="sheet-title"><div><h2>{artist.name}</h2><p>{subtitle || event.name}</p></div></div>
      <div className="sheet-progress-track" aria-hidden="true"><i style={{ width: `${artist.riders.length ? completed / artist.riders.length * 100 : 0}%` }} /></div>
      {artist.riders.length > 0 ? <>
        {locations.map((location) => {
          const roomRows = artist.riders.filter((row) => (row.location || '') === location);
          const groups = [...new Set(roomRows.map((row) => `${row.category}\u0000${row.heading || ''}`))];
          return <section className="sheet-room" key={location} aria-label={location || 'Cerințe generale'}>
            {location && <div className="sheet-room-heading"><h3>{location}</h3></div>}
            {groups.map((group) => {
              const [category, heading] = group.split('\u0000');
              const rows = roomRows.filter((row) => row.category === category && (row.heading || '') === heading);
              const delivered = rows.filter(ready).length;
              // Delivery count sits on the category line, so the organizer reads progress per category.
              return <div className="sheet-category" key={group}><h4><span>{heading || category}</span>{!author && <span className={`sheet-category-count${delivered === rows.length ? ' is-complete' : ''}`} aria-label={`${delivered} din ${rows.length} livrate`}>{delivered} din {rows.length}</span>}</h4>
                {rows.map((row) => <div className={`sheet-entry${ready(row) ? ' is-ready' : ''}`} key={row.id}>
                  <div className="sheet-row">
                    {!author && <input type="checkbox" aria-label={`Livrat: ${row.name}`} title="Bifează când e livrat" checked={ready(row)} onChange={() => onStatus([row.id], ready(row) ? "Confirmed" : "Ready on Stage")} />}
                    <button className="sheet-item-title" aria-expanded={expanded.includes(row.id)} aria-controls={`rider-detail-${row.id}`} onClick={() => toggleDetails(row.id)}><span>{row.name}</span><ChevronDown /></button>
                    
                  </div>
                  {expanded.includes(row.id) && <div className="sheet-row-details" id={`rider-detail-${row.id}`}>
                    <div><small>NOTE / ALTERNATIVE</small><p>{row.notes || 'Fără notițe.'}</p>{row.quote && <><small>FRAGMENT ORIGINAL{row.page ? ` · PAGINA ${row.page}` : ''}</small><blockquote>{row.quote}</blockquote></>}{row.sourceName && <span className="sheet-source-name">{row.sourceName}</span>}</div>
                    {onEdit && <button onClick={() => onEdit(row)}><Pencil />Editează</button>}
                  </div>}
                </div>)}
              </div>;
            })}
          </section>;
        })}
      </> : onEdit
        ? <div className="sheet-empty"><FileText /><h3>Riderul este încă gol</h3><p>Încarcă documentul artistului sau adaugă cerințele manual.</p><button onClick={() => onEdit()}><Plus />Adaugă cerință</button></div>
        : <div className="sheet-empty"><FileText /><h3>Riderul nu a fost trimis încă</h3><p>Cerințele apar aici imediat ce managerul artistului le încarcă.</p></div>}
    </article>
  </section>;
}

