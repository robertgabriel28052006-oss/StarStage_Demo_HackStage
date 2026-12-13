// Rider documents → structured requirements, entirely in the browser.
// .docx is read straight from word/document.xml with a small ZIP reader and DecompressionStream,
// .txt as text, .pdf from its (Flate) content streams. No network, no external libraries.

// International rider sections, one word each.
export const riderSections = ["Stage", "Audio", "Hospitality", "Logistics"];
const techSections = new Set(["Stage", "Audio"]);
const MAX_XML = 8 * 1024 * 1024;

const fold = (text) => String(text || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const keywords = {
  "Audio": ["microfon", "microphone", " mic ", " mics", "sm58", "sm57", "beta 58", "shure", "sennheiser", "wireless", "iem", "in-ear", "in ear", "monitor", "wedge", "sidefill", "consola", "console", "mixer", "foh", "di box", "pa system", "subwoofer", "speaker", "boxe", "audio", "sunet", "sound", "xlr", "djm", "cdj", "turntable", "technics", "headphone", "casti", "frecvent", "rf ", "mixaj", "soundcheck"],
  "Stage": ["riser", "scena", "stage", "backline", "drum", "tobe", "amp", "amplificator", "keyboard", "clape", "stand", "lumini", "light", "led", "ecran", "screen", "video", "proiector", "hazer", "fog", "fum", "truss", "power", "curent", "230v", "220v", "priza", "prelungitor", "dj booth", "laptop", "generator", "tehnic", "technical"],
  "Hospitality": ["apa", "water", "prosop", "towel", "fruct", "fruit", "catering", "mancare", "food", "meal", "cina", "dinner", "lunch", "pranz", "sandwich", "sandvis", "snack", "cafea", "coffee", "ceai", "tea", "bere", "beer", "vin ", "wine", "vodka", "whisk", "tequila", "champagne", "sampanie", "suc", "juice", "red bull", "gheata", "ice", "cabina", "dressing", "green room", "oglinda", "mirror", "canapea", "sofa", "steamer", "iron", "fier de calcat", "pahar", "cup", "glass", "servet", "napkin", "chips", "candy", "ciocolat", "miere", "honey", "lamaie", "lemon", "frigider", "fridge", "cuier", "hospitality", "beverage", "bauturi"],
  "Logistics": ["transport", "transfer", "hotel", "cazare", "room night", "flight", "zbor", "aeroport", "airport", "pickup", "pick-up", "sofer", "driver", "masina", " car ", "van", "sprinter", "parcare", "parking", "viza", "visa", "guest list", "guestlist", "invitat", "acreditar", "accreditation", "laminate", "wristband", "bratar", "security", "securitate", "paza", "runner", "per diem", "diurna", "wifi", "internet", "merch", "logistic"],
};
// Section headings in English and Romanian riders.
const headingHints = [
  [/^(technical|tehnic|backline|stage|scena|lighting|lumini|video)\b/, "Stage"],
  [/^(audio|sound|sunet|monitor|foh|input list|lista de canale)/, "Audio"],
  [/^(hospitality|food|beverages|catering|candy|dressing|cabin|ospitalitate|bauturi|main show|liquor)/, "Hospitality"],
  [/^(travel|transport|logistic|accommodation|hotel|cazare|security|guest)/, "Logistics"],
];

export function classify(text, hint = "") {
  const padded = " " + fold(text) + " ";
  let best = "", score = 0;
  for (const [section, words] of Object.entries(keywords)) {
    const n = words.filter((w) => padded.includes(w)).length + (section === hint ? 1.5 : 0);
    if (n > score) { best = section; score = n; }
  }
  return best || hint || "Hospitality";
}
const hintFor = (heading) => headingHints.find(([re]) => re.test(fold(heading)))?.[1] || "";

// Older riders used English categories; map them onto the four sections once.
const legacy = { "Technical & Stage": "Stage", "Hospitality & Green Room": "Hospitality", "Wardrobe / Styling": "Hospitality", "Content / Media": "Logistics" };
// Saved riders from before the one-word names keep their section exactly, without reclassifying.
const renamed = { "Tehnic & Scenă": "Stage", "Sunet & Monitoare": "Audio", "Ospitalitate & Cabină": "Hospitality", "Logistică": "Logistics" };
export function upgradeRiderRow(row) {
  if (renamed[row.category]) row.category = renamed[row.category];
  if (riderSections.includes(row.category)) return;
  row.category = classify(row.name, legacy[row.category] || "");
  row.tech = techSections.has(row.category);
}

// ---------- readers ----------
// Decompresses incrementally and stops once the output passes `limit`: the size a ZIP/PDF header
// declares is not trusted, so a small crafted file cannot expand into gigabytes (decompression bomb).
async function inflate(bytes, format, limit = MAX_XML) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader();
  const parts = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) { await reader.cancel(); throw new Error("Documentul este prea mare pentru citire."); }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

async function zipEntry(buffer, name) {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  let end = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error("Fișierul .docx este deteriorat.");
  let at = view.getUint32(end + 16, true);
  for (let n = view.getUint16(end + 10, true); n > 0 && view.getUint32(at, true) === 0x02014b50; n--) {
    const method = view.getUint16(at + 10, true), size = view.getUint32(at + 20, true), full = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true), extra = view.getUint16(at + 30, true), comment = view.getUint16(at + 32, true), local = view.getUint32(at + 42, true);
    if (new TextDecoder().decode(buffer.subarray(at + 46, at + 46 + nameLength)) === name) {
      if (full > MAX_XML) throw new Error("Documentul Word este prea mare pentru citire.");
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = buffer.subarray(start, start + size);
      if (method === 0) return data;
      if (method === 8) return inflate(data, "deflate-raw");
      throw new Error("Compresie .docx necunoscută.");
    }
    at += 46 + nameLength + extra + comment;
  }
  return null;
}

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
async function docxLines(bytes) {
  const xmlBytes = await zipEntry(bytes, "word/document.xml");
  if (!xmlBytes) throw new Error("Fișierul nu este un document Word (.docx) valid.");
  const xml = new DOMParser().parseFromString(new TextDecoder().decode(xmlBytes), "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("Documentul Word nu poate fi citit.");
  return [...xml.getElementsByTagNameNS(W, "p")].map((p) => ({
    text: [...p.getElementsByTagNameNS(W, "*")].map((el) => (el.localName === "t" ? el.textContent : el.localName === "tab" ? " " : "")).join(""),
    centered: p.getElementsByTagNameNS(W, "jc")[0]?.getAttributeNS(W, "val") === "center",
    listed: p.getElementsByTagNameNS(W, "numPr").length > 0,
  }));
}

function textLines(bytes) {
  let text = new TextDecoder("utf-8").decode(bytes);
  if (text.includes("�")) text = new TextDecoder("windows-1250").decode(bytes);
  return text.replace(/^﻿/, "").split(/\r?\n/).map((line) => ({ text: line }));
}

// Text-based PDFs: decode content streams and read Tj / TJ / ' / " strings; Td, T* and ET end a line.
function pdfString(raw) {
  return raw.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_, c) => ({ n: "\n", r: "", t: " ", b: "", f: "", "(": "(", ")": ")", "\\": "\\" }[c] ?? String.fromCharCode(parseInt(c, 8))));
}
async function pdfLines(bytes) {
  const latin = new TextDecoder("latin1").decode(bytes);
  const chunks = [];
  let budget = MAX_XML * 2; // all PDF text streams together
  for (const m of latin.matchAll(/<<([^]*?)>>\s*stream\r?\n/g)) {
    const start = m.index + m[0].length, stop = latin.indexOf("endstream", start);
    if (stop < 0) continue;
    const data = bytes.subarray(start, stop);
    if (/\/Subtype\s*\/Image|\/Type\s*\/XObject/.test(m[1])) continue;
    if (budget <= 0) throw new Error("Documentul PDF este prea mare pentru citire.");
    let text;
    try { text = /FlateDecode/.test(m[1]) ? await inflate(data, "deflate", budget) : data; } catch (e) { if (/prea mare/.test(e.message)) throw e; continue; /* not a text stream */ }
    budget -= text.length;
    chunks.push(new TextDecoder("latin1").decode(text));
  }
  const lines = [];
  let line = "";
  const flush = () => { if (line.trim()) lines.push({ text: line }); line = ""; };
  for (const chunk of chunks) {
    for (const block of chunk.match(/BT[^]*?ET/g) || []) {
      for (const op of block.matchAll(/\[((?:\((?:\\.|[^\\)])*\)|[^\]])*)\]\s*TJ|\(((?:\\.|[^\\)])*)\)\s*(Tj|'|")|(T\*|Td|TD|Tm)\b/g)) {
        if (op[4]) { if (op[4] !== "Tm" || line) flush(); continue; }
        if (op[3] === "'" || op[3] === '"') flush();
        if (op[1] != null) line += [...op[1].matchAll(/\(((?:\\.|[^\\)])*)\)|(-?\d+(?:\.\d+)?)/g)].map((p) => (p[1] != null ? pdfString(p[1]) : Number(p[2]) < -200 ? " " : "")).join("");
        else line += pdfString(op[2]);
      }
      flush();
    }
  }
  if (!lines.length) throw new Error("PDF-ul nu conține text selectabil (pare scanat). Încarcă versiunea .docx sau .txt a riderului.");
  return lines;
}

export async function readRiderDocument(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ext === "docx") return docxLines(bytes);
  if (ext === "txt") return textLines(bytes);
  if (ext === "pdf") return pdfLines(bytes);
  throw new Error("Încarcă un rider .docx, .pdf sau .txt.");
}

// ---------- synthesis ----------
const noise = /^(page|pagina|pag\.)\s*\d+|^\d+\s*(\/|of|din)\s*\d+$|signature|semn[aă]tur|initial(s)?\b|rider purchaser|^day\s+\d+$|^starstage rider\b|^(c|©)\s*\d{4}/i;
const room = /^(dr|dressing room|cabina|cabin[aă])\s*#?\s*(\d+)$/i;
const bullet = /^(?:[-–—•●▪◦*·>]+|\(?\d{1,3}[).]|[a-z][).])\s+/i;
const artistField = /^(?:artist|act|trup[aă]|band|performer|headliner)\s*[:\-–—]\s*(.+)$/i;
const riderAfter = /^(?:(?:technical|hospitality|stage|audio|sound|official|oficial)\s+)*rider(?:\s+(?:tehnic|ospitalitate|oficial|de\s+scen[aă]))?\s*[:\-–—]\s*(.+)$/i;
const riderBefore = /^(.{2,45}?)\s*[:\-–—]\s*(?:technical|hospitality|stage|audio|sound)?\s*rider\b/i;

function explicitArtist(text) {
  const m = text.match(artistField) || text.match(riderAfter) || text.match(riderBefore);
  if (!m) return "";
  const candidate = m[1].replace(/\s*[-–—|•].*$/, "").trim();
  if (candidate.length < 2 || candidate.length > 60 || !/\p{L}/u.test(candidate) || hintFor(candidate) || noise.test(candidate)) return "";
  return candidate;
}

export function synthesizeRider(lines) {
  let heading = "", hint = "", location = "", sourceArtist = "";
  const items = [], seen = new Set();
  for (const [index, line] of lines.entries()) {
    const text = line.text.replace(/ /g, " ").replace(/\s+/g, " ").trim();
    if (!text || text.length < 3 || !/\p{L}/u.test(text) || noise.test(text)) continue;
    const namedArtist = explicitArtist(text);
    if (namedArtist) { sourceArtist = namedArtist; heading = ""; hint = ""; location = ""; continue; }
    if (room.test(text)) { location = "Cabina " + text.match(room)[2]; continue; }
    const caps = text === text.toUpperCase() && /\p{Lu}/u.test(text);
    // Headings: short "Section:" lines, or all-caps titles that are not list items and do not start with a quantity.
    const titled = !bullet.test(text) && !line.listed && !/^\d/.test(text);
    if (titled && ((text.length <= 48 && /:$/.test(text)) || (caps && text.length <= 90))) {
      const title = text.replace(/:$/, "").trim();
      const sectionHint = hintFor(title);
      // A centered all-caps line that is not a section name is an artist heading in multi-artist riders.
      if (!sectionHint && caps && line.centered) { sourceArtist = title; heading = ""; hint = ""; location = ""; continue; }
      heading = title; hint = sectionHint;
      continue;
    }
    for (const [part, piece] of text.split(/\s*[•●▪]\s*|;\s+/).entries()) {
      const name = piece.replace(bullet, "").replace(/\*+$/, "").replace(/\s+([,.])/g, "$1").trim();
      if (name.length < 3 || !/\p{L}/u.test(name)) continue;
      const key = fold(sourceArtist + "|" + location + "|" + name);
      if (seen.has(key)) continue;
      seen.add(key);
      const category = classify(name, hint);
      // Grouped by the four sections only; the document's own heading stays visible in the quoted fragment.
      items.push({ name: name.charAt(0).toUpperCase() + name.slice(1), category, tech: techSections.has(category), location, heading: "", sourceArtist, notes: "", quote: heading ? `${heading} · ${piece}` : piece, sourceItem: `${index}:${part}:${key}` });
    }
  }
  return items;
}

const normName = (text) => fold(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function matchKnownArtist(text, knownArtists = []) {
  const hay = normName(text);
  if (!hay) return null;
  const sorted = [...knownArtists].toSorted((a, b) => normName(b.name).length - normName(a.name).length);
  const exact = sorted.find((a) => normName(a.name) === hay);
  if (exact) return exact;
  return sorted.find((a) => {
    const needle = normName(a.name);
    return needle.length >= 2 && (` ${hay} `).includes(` ${needle} `);
  }) || null;
}

export function detectRiderTargets(lines, fileName = "", knownArtists = []) {
  const items = synthesizeRider(lines);
  const named = [...new Set(items.map((i) => i.sourceArtist).filter(Boolean))];
  if (named.length > 1) {
    const groups = named.map((name) => ({
      detectedName: name,
      artist: matchKnownArtist(name, knownArtists),
      items: items.filter((i) => i.sourceArtist === name),
    }));
    const untagged = items.filter((i) => !i.sourceArtist);
    if (untagged.length && groups.length) groups[0].items = [...untagged, ...groups[0].items];
    return { mode: "multi", items, groups };
  }
  if (named.length === 1) {
    const detectedName = named[0];
    return { mode: "single", items, detectedName, artist: matchKnownArtist(detectedName, knownArtists) };
  }
  const topLines = lines
    .map((l) => l.text.replace(/ /g, " ").replace(/\s+/g, " ").trim())
    .filter((t) => t.length >= 2 && /\p{L}/u.test(t) && !noise.test(t))
    .slice(0, 12);
  let matched = null;
  for (const line of topLines) {
    matched = matchKnownArtist(line, knownArtists);
    if (matched) break;
  }
  if (!matched && fileName) {
    const cleanFile = fileName.replace(/\.[^.]+$/, "");
    matched = matchKnownArtist(cleanFile, knownArtists);
  }
  return { mode: "single", items, detectedName: matched?.name || "", artist: matched };
}

export const sectionCounts = (items) => riderSections.map((s) => [s, items.filter((i) => i.category === s).length]).filter(([, n]) => n);
