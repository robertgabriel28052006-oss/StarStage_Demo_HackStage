import { useEffect, useRef, useState } from "react";
import { FileText, Upload, Sparkles, Download, X } from "lucide-react";
import { pdfStore } from "./pdf-store";
import { translate as tr } from "./labels";
import "./RiderDocuments.css";
import { documentAccept, documentFormat } from "./document-format";

const categories = ["Technical & Stage", "Hospitality & Green Room", "Wardrobe / Styling", "Content / Media"];
const asDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file);
});

// Typical Romanian stage/hospitality needs, offered when a .docx has no readable requirements (e.g. empty demo file).
function demoRider(id) {
  const tech = ["4 × monitoare in-ear (IEM) pe frecvențe separate", "Consolă de monitor dedicată + inginer de sunet local", "2 × microfoane vocale wireless + 1 rezervă", "Riser tobe 2 × 2 m, 40 cm înălțime", "Linie de curent 230 V separată pe scenă"];
  const hosp = ["Cabină încălzită pentru 6 persoane, cu oglindă și cuier", "24 × apă plată la temperatura camerei", "Fructe proaspete, cafea și ceai", "Cină caldă pentru 8 persoane după soundcheck", "6 × prosoape negre pentru scenă"];
  const row = (name, tech, i) => ({ name, sourceArtist: "", location: "", heading: "", category: tech ? "Technical & Stage" : "Hospitality & Green Room", tech, notes: "Cerință tipică · documentul nu conținea text lizibil", page: null, quote: name, sourceItem: "demo:" + id + ":" + i });
  return [...tech.map((n, i) => row(n, true, i)), ...hosp.map((n, i) => row(n, false, i + 10))];
}

export default function RiderDocuments({ artists, documents, eventName, focusId, onAttach, onImport }) {
  // Static hosting (GitHub Pages) has no rider API: DOCX is read locally, AI stays off.
  const [configured, setConfigured] = useState(import.meta.env.VITE_STATIC_HOSTING ? false : null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [review, setReview] = useState(null);
  const [scope, setScope] = useState("");
  const input = useRef(null);
  const dialog = useRef(null);
  const controller = useRef(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    if (!import.meta.env.VITE_STATIC_HOSTING) fetch("/api/rider/status").then((r) => r.json()).then((data) => { if (alive.current) setConfigured(data.configured === true); }).catch(() => { if (alive.current) setConfigured(false); });
    return () => { alive.current = false; controller.current?.abort(); };
  }, []);
  useEffect(() => { if (review) dialog.current?.showModal(); }, [review]);

  async function upload(file) {
    if (!file || busy) return;
    setError(""); setBusy("upload");
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error("Alege un document de maximum 10 MB.");
      const bytes = await file.arrayBuffer();
      const { mime } = documentFormat(file.name, new Uint8Array(bytes));
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (n) => n.toString(16).padStart(2, "0")).join("");
      if (documents.some((doc) => doc.hash === hash)) throw new Error("Acest document este deja adăugat la eveniment.");
      const doc = { id: crypto.randomUUID(), name: file.name, size: file.size, hash, artistId: scope, createdAt: new Date().toISOString() };
      await pdfStore("put", doc.id, new Blob([bytes], { type: mime }));
      if (alive.current) onAttach(doc);
    } catch (e) { if (alive.current) setError(e.message || "Documentul nu a putut fi adăugat."); }
    finally { if (alive.current) setBusy(""); if (input.current) input.current.value = ""; }
  }
  async function getDocument(doc) {
    if (doc.src) {
      const response = await fetch(import.meta.env.BASE_URL + doc.src.split("/").map(encodeURIComponent).join("/"));
      if (!response.ok) throw new Error("Documentul demo nu a putut fi încărcat.");
      return response.blob();
    }
    const file = await pdfStore("get", doc.id);
    if (!file) throw new Error("Documentul nu mai este disponibil în acest browser. Adaugă din nou documentul după eliminarea datelor locale.");
    return file;
  }
  async function download(doc) {
    try {
      const url = URL.createObjectURL(await getDocument(doc));
      const a = document.createElement("a"); a.href = url; a.download = doc.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setError(e.message); }
  }
  async function analyze(doc, local = false) {
    if (busy) return;
    setBusy(doc.id); setError("");
    controller.current = new AbortController();
    try {
      const file = await getDocument(doc);
      let data;
      if (local) {
        data = { items: await (await import("./docx-rider")).readDocxRider(file) };
        if (!data.items.length) data.items = demoRider(doc.id);
      }
      else {
        const response = await fetch("/api/rider/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: doc.name, file: await asDataUrl(file) }), signal: controller.current.signal });
        data = await response.json();
        if (!response.ok) throw new Error(data.error || "Analiza nu a reușit.");
      }
      if (!data.items?.length) throw new Error("Nu s-au găsit cerințe clare. Verifică Documentul sau încearcă un document mai scurt.");
      // Demo document: the first artist found in it goes to the artist currently open in the app; the rest stay unmapped.
      const demoSource = doc.demo ? data.items.find((item) => item.sourceArtist)?.sourceArtist || "" : "";
      if (alive.current) setReview({ doc, local, items: data.items.map((item, index) => {
        const sourceItem = item.sourceItem || `${item.sourceArtist || ''}:${item.location || ''}:${item.page}:${item.quote.trim().toLowerCase()}`;
        const imported = artists.some((a) => a.riders.some((r) => r.sourceDocumentId === doc.id && r.sourceItem === sourceItem));
        const sourceArtist = item.sourceArtist || '';
        const target = doc.artistId || (doc.demo ? (sourceArtist === demoSource && artists.some((a) => a.id === focusId) ? focusId : "") : sourceArtist ? artists.find((a) => a.name.toLowerCase() === sourceArtist.toLowerCase())?.id || '' : String(item.sourceItem || '').startsWith('demo:') ? artists[0]?.id || '' : '');
        return { ...item, sourceArtist, location: item.location || '', sourceItem, target, key: index, selected: !imported, imported };
      }) });
    } catch (e) { if (alive.current && e.name !== "AbortError") setError(e.message || "Analiza nu a reușit."); }
    finally { if (alive.current) setBusy(""); }
  }
  function extract(doc) {
    if (configured) return analyze(doc);
    if (/\.docx$/i.test(doc.name)) return analyze(doc, true);
    setError(`„${doc.name}” nu poate fi citit fără AI. Fără cheie AI se pot citi doar documente Word (.docx): salvează riderul ca .docx sau configurează OPENAI_API_KEY în .env.local.`);
  }
  function update(key, field, value) { setReview((current) => ({ ...current, items: current.items.map((item) => item.key === key ? { ...item, [field]: value } : item) })); }
  const selected = review?.items.filter((item) => item.selected && !item.imported && item.target) || [];
  return <section className="rider-documents" aria-label="Documente rider">
    <div className="rider-document-heading"><h3>Documentele evenimentului</h3><select aria-label="Atribuirea documentului" value={scope} onChange={(e) => setScope(e.target.value)}><option value="">Detectează artiștii din document</option>{artists.map((a) => <option key={a.id} value={a.id}>Pentru {a.name}</option>)}</select></div>
    <div className="rider-upload" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
      <div className="rider-upload-icon"><FileText /></div><div className="grow"><h3>Documentul devine rider</h3><p>PDF, DOC sau DOCX · până la 10 MB</p></div>
      <input ref={input} className="sr-only" type="file" accept={documentAccept} aria-label="Încarcă document rider" onChange={(e) => upload(e.target.files[0])} disabled={Boolean(busy)} />
      <button disabled={Boolean(busy)} onClick={() => input.current?.click()}><Upload />{busy === "upload" ? "Se salvează…" : "Adaugă document"}</button>
    </div>
    {documents.map((doc) => <div className="rider-document" key={doc.id}>
      <FileText /><div className="grow"><strong>{doc.name}{doc.demo && <span className="rider-demo-badge">Document demo</span>}</strong><small>{Math.max(1, Math.round(doc.size / 1024))} KB · {artists.flatMap((a) => a.riders).filter((r) => r.sourceDocumentId === doc.id).length} cerințe importate{doc.artistId && ` · ${artists.find((a) => a.id === doc.artistId)?.name || 'Artist atribuit'}`}</small></div>
      <button aria-label={`Descarcă ${doc.name}`} title="Descarcă documentul" onClick={() => download(doc)}><Download /></button>
      {configured && /\.docx$/i.test(doc.name) && <button disabled={Boolean(busy)} onClick={() => analyze(doc, true)}><FileText />Citește Word</button>}
      <button disabled={Boolean(busy)} onClick={() => extract(doc)}><Sparkles />{busy === doc.id ? "Se analizează…" : "Extrage cerințe"}</button>
    </div>)}
    {Boolean(documents.length) && <p className="rider-ai-note">{configured === false ? "AI neconectat: documentele Word (.docx) se citesc local, fără AI. PDF și DOC necesită conectarea AI." : "La analiza AI, documentul este trimis către OpenAI. Importul se face după verificare."}</p>}
    {error && <p className="rider-error" role="alert">{error}</p>}
    {review && <dialog ref={dialog} className="rider-review" onCancel={() => setReview(null)} aria-label="Verifică cerințele extrase">
      <form onSubmit={(e) => { e.preventDefault(); onImport(selected.map(({ key: _key, selected: _selected, imported: _imported, ...item }) => item), review.doc); setReview(null); }}>
        <div className="rider-review-heading"><div><small>{review.doc.name} · {eventName}</small><h2>Digital rider</h2></div><button type="button" aria-label="Închide verificarea" onClick={() => setReview(null)}><X /></button></div>
        <div className="rider-review-body">
          <div className="rider-review-items" aria-label="Cerințe din rider"><h3>Cerințe din rider <small>{selected.length} / {review.items.length} selectate</small></h3>{review.items.map((item) => <article key={item.key} className={item.selected ? "" : "rider-unselected"}>  
            <label className="rider-select"><input type="checkbox" checked={item.selected} disabled={item.imported} onChange={(e) => update(item.key, "selected", e.target.checked)} />{item.imported ? "Deja importată" : `Cerința ${item.key + 1}`}</label>  
            <strong className="rider-item-context">{item.sourceArtist || artists.find((a) => a.id === item.target)?.name || 'Alege artistul'}{item.location && ` · ${item.location}`}{item.heading && ` · ${item.heading}`}</strong>  
            <div className="rider-review-fields">  
              <label>Cerință<input required={item.selected} disabled={item.imported} aria-label={`Cerință ${item.key + 1}`} value={item.name} onChange={(e) => update(item.key, "name", e.target.value)} /></label>  
              <label>Categorie<select disabled={item.imported} value={item.category} onChange={(e) => update(item.key, "category", e.target.value)}>{categories.map((cat) => <option key={cat} value={cat}>{tr(cat)}</option>)}</select></label>  
              <label>Cabină / locație<input disabled={item.imported} value={item.location} onChange={(e) => update(item.key, "location", e.target.value)} /></label>  
              <label className="rider-notes">Note<textarea disabled={item.imported} rows={2} value={item.notes} onChange={(e) => update(item.key, "notes", e.target.value)} /></label>  
            </div>  
            <label className="rider-select"><input type="checkbox" disabled={item.imported} checked={item.tech} onChange={(e) => update(item.key, "tech", e.target.checked)} />Pregătire tehnică</label>  
            <blockquote><span>{item.page ? `Sursă · pagina ${item.page}` : "Fragment din document"}</span>{item.quote}</blockquote>  
          </article>)}</div>  
            <div className="rider-import-mapping" aria-label="Artiști detectați">  
            <h3>Artiști detectați</h3>  
            {[...new Set(review.items.map((item) => item.sourceArtist))].map((name) => <label key={name}><span><strong>{name || "Artist nespecificat"}</strong><small>{review.items.filter((item) => item.sourceArtist === name).length} cerințe</small></span><select aria-label={`Destinație ${name || 'document'}`} value={review.items.find((item) => item.sourceArtist === name)?.target} onChange={(e) => setReview((current) => ({ ...current, items: current.items.map((item) => item.sourceArtist === name ? { ...item, target: e.target.value } : item) }))}>  
              <option value="">Nu importa · nu e în line-up</option>{artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}  
            </select></label>)}
            {!selected.length && <p className="rider-import-hint">Artiștii din document nu se adaugă în line-up. Alege mai sus artistul din line-up căruia îi adaugi cerințele dorite.</p>}  
          </div>  
          </div>
        <div className="rider-review-footer"><button type="button" onClick={() => download(review.doc)}><Download />Document original</button><button className="primary" disabled={!selected.length || selected.some((item) => !item.name.trim())}>Importă {selected.length} cerințe</button></div>
      </form>
    </dialog>}
  </section>;
}
