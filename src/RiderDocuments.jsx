import { useRef, useState } from "react";
import { Download, FileText, RefreshCw, Sparkles, Upload } from "lucide-react";
import { pdfStore } from "./pdf-store";
import { documentAccept, documentFormat } from "./document-format";
import { detectRiderTargets, readRiderDocument, sectionCounts } from "./rider-synth";
import "./RiderDocuments.css";

const MAX_UPLOAD = 10 * 1024 * 1024; // matches the 10 MB promised in the upload hint

const size = (bytes) => (bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB");
const day = (iso) => (iso ? new Intl.DateTimeFormat("ro-RO", { dateStyle: "medium" }).format(new Date(iso)) : "");

// Upload an artist's rider document. In automatic mode (all artists) one pass detects every artist in the
// document, creates the missing ones and files each artist's requirements under Stage, Audio, Hospitality & Logistics.
export default function RiderDocuments({ artists, target, onTarget, onImport, onCreateArtist, onImportGroups, allowAuto = false }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [choice, setChoice] = useState(null);
  const input = useRef(null);

  const isAuto = allowAuto && (!target || target === "auto");
  const artist = isAuto ? null : (artists.find((x) => x.id === target) || artists[0]);
  // A multi-artist document is attached to each of its artists; list it once, with every owner.
  const docEntries = [];
  for (const owner of isAuto ? artists : artist ? [artist] : []) {
    for (const doc of owner.documents || []) {
      const entry = docEntries.find((x) => x.doc.id === doc.id) || docEntries[docEntries.push({ doc, owners: [] }) - 1];
      entry.owners.push({ owner, count: owner.riders.filter((r) => r.sourceDocumentId === doc.id).length });
    }
  }
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  // Summary of a single-pass import across artists.
  function summarize(doc, results) {
    const total = results.reduce((n, r) => n + r.total, 0);
    const created = results.filter((r) => r.created).length;
    const added = results.reduce((n, r) => n + r.added, 0);
    return `«${doc.name}»: ${plural(total, "cerință", "cerințe")} pentru ${plural(results.length, "artist", "artiști")}: ${results.map((r) => `${r.name} ${r.total}`).join(", ")}. `
      + `${plural(added, "cerință nouă importată", "cerințe noi importate")}${created ? ` · ${plural(created, "artist adăugat", "artiști adăugați")} în lineup` : ""}.`;
  }

  function formatSections(items) {
    const counts = sectionCounts(items).map(([s, n]) => `${s} ${n}`).join(" · ");
    return counts ? ` · ${counts}` : "";
  }

  function importForArtist(targetArtist, doc, items, prefix = "") {
    const added = onImport(targetArtist.id, doc, items);
    const summary = added
      ? `${added} ${added === 1 ? "cerință adăugată" : "cerințe adăugate"} în riderul lui ${targetArtist.name}${formatSections(items)}`
      : `Toate cerințele pentru ${targetArtist.name} sunt deja în rider`;
    return `${prefix}${summary}.`;
  }

  async function processDocument(doc, file, fixedArtist = null) {
    const lines = await readRiderDocument(new File([file], doc.name));
    const result = detectRiderTargets(lines, doc.name, artists);
    if (!result.items.length) throw new Error("Documentul nu conține cerințe recunoscute. Verifică dacă este riderul artistului.");

    if (fixedArtist) {
      if (result.mode === "multi") {
        const own = result.groups.find((g) => g.artist?.id === fixedArtist.id);
        if (own) {
          setNote(importForArtist(fixedArtist, doc, own.items));
          return;
        }
        setChoice({ kind: "sections", doc, targetArtist: fixedArtist, groups: result.groups, items: result.items });
        return;
      }
      setNote(importForArtist(fixedArtist, doc, result.items));
      return;
    }

    // Automatic mode: every detected artist in one pass, missing ones created.
    if (result.mode === "multi" && onImportGroups) {
      setNote(summarize(doc, onImportGroups(doc, result.groups)));
      return;
    }

    if (result.artist) {
      setNote(importForArtist(result.artist, doc, result.items, "Detectat automat: "));
      return;
    }

    if (result.detectedName && onImportGroups) {
      setNote(summarize(doc, onImportGroups(doc, [{ detectedName: result.detectedName, items: result.items }])));
      return;
    }

    setChoice({
      kind: "assign-artist",
      doc,
      detectedName: result.detectedName,
      items: result.items,
    });
  }

  async function upload(file) {
    if (!file || busy || (!isAuto && !artist)) return;
    setError("");
    setNote("");
    setChoice(null);
    setBusy("upload");
    try {
      if (file.size > MAX_UPLOAD) throw new Error("Fișierul depășește 10 MB. Încarcă un document mai mic.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { mime } = documentFormat(file.name, bytes);
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (n) => n.toString(16).padStart(2, "0")).join("");
      if (!isAuto && artist.documents?.some((doc) => doc.hash === hash)) {
        throw new Error("Acest document este deja încărcat pentru " + artist.name + ".");
      }
      if (isAuto && artists.some((a) => (a.documents || []).some((doc) => doc.hash === hash))) {
        throw new Error("Acest document a fost deja încărcat și procesat.");
      }
      const doc = { id: crypto.randomUUID(), name: file.name, size: file.size, hash, createdAt: new Date().toISOString() };
      const blob = new Blob([bytes], { type: mime });
      await pdfStore("put", doc.id, blob);
      await processDocument(doc, blob, isAuto ? null : artist);
    } catch (e) {
      setError(e.message || "Documentul nu a putut fi citit.");
    } finally {
      setBusy("");
      if (input.current) input.current.value = "";
    }
  }

  async function again(doc, owner) {
    if (busy) return;
    setError("");
    setNote("");
    setChoice(null);
    setBusy(doc.id);
    try {
      const file = await pdfStore("get", doc.id);
      if (!file) throw new Error("Documentul nu mai este disponibil în acest browser. Încarcă-l din nou.");
      await processDocument(doc, file, isAuto ? null : owner);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function download(doc) {
    try {
      const file = await pdfStore("get", doc.id);
      if (!file) throw new Error("Documentul nu mai este disponibil în acest browser.");
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e.message);
    }
  }

  function resolveAssign(targetArtist, items, doc) {
    setNote(importForArtist(targetArtist, doc, items));
    setChoice(null);
  }

  function resolveCreate(name, items, doc) {
    if (!onCreateArtist) return;
    const { added } = onCreateArtist(name, doc, items);
    setNote(`Artist adăugat în lineup: ${name} · ${added} ${added === 1 ? "cerință importată" : "cerințe importate"}${formatSections(items)}.`);
    setChoice(null);
  }

  return (
    <section className="rider-documents" aria-label="Documente rider">
      <div className="rider-document-heading">
        {(allowAuto || artists.length > 1) && (
          <select
            aria-label="Artistul pentru care încarci riderul"
            value={isAuto ? "auto" : artist?.id || ""}
            onChange={(e) => {
              setNote("");
              setError("");
              setChoice(null);
              onTarget(e.target.value);
            }}
          >
            {allowAuto && <option value="auto">Toți artiștii · detectare automată</option>}
            {artists.map((x) => (
              <option key={x.id} value={x.id}>
                Pentru {x.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div
        className="rider-upload"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files[0]);
        }}
      >
        <div className="rider-upload-icon">
          {isAuto ? <Sparkles /> : <FileText />}
        </div>
        <div className="grow">
          <h3>{isAuto ? "Încarcă document rider" : "Încarcă riderul artistului"}</h3>
          <p>
            {isAuto
              ? ".docx, .pdf sau .txt · până la 10 MB · citește automat numele artistului din document și convertește cerințele în Stage, Audio, Hospitality și Logistics"
              : ".docx, .pdf sau .txt · până la 10 MB · cerințele se citesc și se sortează automat în Stage, Audio, Hospitality și Logistics"}
          </p>
        </div>
        <input
          ref={input}
          className="sr-only"
          type="file"
          accept={documentAccept}
          aria-label="Încarcă document rider"
          onChange={(e) => upload(e.target.files[0])}
          disabled={Boolean(busy)}
        />
        <button type="button" className="primary" disabled={Boolean(busy)} onClick={() => input.current?.click()}>
          <Upload />
          {busy === "upload" ? "Se analizează…" : "Încarcă document"}
        </button>
      </div>

      {error && <p className="rider-error" role="alert">{error}</p>}
      {note && <p className="rider-synth-note" role="status">{note}</p>}

      {choice?.kind === "sections" && (
        <div className="rider-choice" role="group" aria-label="Alege secțiunea artistului">
          <p>Documentul conține riderele mai multor artiști. Ce secțiune aparține lui {choice.targetArtist.name}?</p>
          <div>
            {choice.groups.map((g) => (
              <button type="button" key={g.detectedName} onClick={() => resolveAssign(choice.targetArtist, g.items, choice.doc)}>
                {g.detectedName} · {g.items.length}
              </button>
            ))}
            <button type="button" onClick={() => resolveAssign(choice.targetArtist, choice.items, choice.doc)}>
              Tot documentul · {choice.items.length}
            </button>
          </div>
        </div>
      )}

      {choice?.kind === "assign-artist" && (
        <div className="rider-choice" role="group" aria-label="Asociază documentul unui artist">
          <p>
            {choice.detectedName
              ? `Artistul «${choice.detectedName}» (${choice.items.length} cerințe) nu este încă în lineup.`
              : `Am extras ${choice.items.length} cerințe din «${choice.doc.name}», dar documentul nu conține numele artistului. Alege destinatarul:`}
          </p>
          <div>
            {choice.detectedName && onCreateArtist && (
              <button type="button" className="primary" onClick={() => resolveCreate(choice.detectedName, choice.items, choice.doc)}>
                Adaugă «{choice.detectedName}» și importă
              </button>
            )}
            {artists.map((x) => (
              <button type="button" key={x.id} onClick={() => resolveAssign(x, choice.items, choice.doc)}>
                {x.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {docEntries.length ? (
        docEntries.map(({ doc, owners }) => (
          <div className="rider-document" key={doc.id}>
            <FileText />
            <div className="grow">
              <strong>{doc.name}</strong>
              <small>
                {size(doc.size)} · {day(doc.createdAt)} · {owners.length > 1 ? `${owners.length} artiști · ` : isAuto ? `${owners[0].owner.name} · ` : ""}
                {owners.reduce((n, o) => n + o.count, 0)} cerințe în rider
              </small>
              {owners.length > 1 && <small className="rider-document-owners">{owners.map((o) => `${o.owner.name} ${o.count}`).join(" · ")}</small>}
            </div>
            <button type="button" aria-label={`Descarcă ${doc.name}`} title="Descarcă documentul original" onClick={() => download(doc)}>
              <Download />
            </button>
            <button type="button" disabled={Boolean(busy)} onClick={() => again(doc, owners[0].owner)}>
              <RefreshCw className={busy === doc.id ? "is-spinning" : ""} />
              {busy === doc.id ? "Se citește…" : "Sintetizează din nou"}
            </button>
          </div>
        ))
      ) : (
        <p className="rider-documents-empty">Niciun document încărcat încă.</p>
      )}
    </section>
  );
}

