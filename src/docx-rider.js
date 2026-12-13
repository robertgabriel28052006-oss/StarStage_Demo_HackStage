import { unzipSync, strFromU8 } from 'fflate';

const namespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const section = /^(FOOD|BEVERAGES|BACKLINE|CANDY\/CHIPS|MISCELLANEOUS|HOSPITALITY|TECHNICAL|MAIN SHOW\/CLUB LIQUOR RIDER)\s*:?$/i;
const room = /^DR\s*(\d+)$/i;
const numberStart = /^(?:\d+[) .]|\(\d+\)|(?:One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Twelve|Twenty|Thirty|Forty|Fifty)\s*\()/i;
export function parseRiderParagraphs(paragraphs) {
  let sourceArtist = '', location = '', heading = '';
  const items = [];
  for (let index = 0; index < paragraphs.length; index++) {
    const paragraph = paragraphs[index];
    const text = paragraph.text.replace(/\u00a0/g, ' ').trim();
    if (!text || /^DAY\s+\d+$/i.test(text) || /Rider Purchaser Initial|^StarStage rider\b/i.test(text)) continue;
    if (room.test(text)) { location = `DR ${text.match(room)[1]}`; heading = ''; continue; }
    if (section.test(text)) { heading = text.replace(/:$/, ''); continue; }
    const next = paragraphs[index + 1]?.text.trim() || '';
    const artistHeading = text.length < 60 && /^[\p{Lu}][\p{Lu}\s.'&-]+$/u.test(text) && (paragraph.centered || section.test(next) || room.test(next));
    if (artistHeading) { sourceArtist = text; location = ''; heading = ''; continue; }
    const parts = text.split(/[•●]\s*|\s+(?=(?:One|Two|Three|Four|Five|Six|Twelve|Twenty)\s*\(\d+\))/).map((part) => part.trim()).filter(Boolean);
    for (const [partIndex, part] of parts.entries()) {
      if (section.test(part)) { heading = part.replace(/:$/, ''); continue; }
      const clean = part.replace(/^[-•●]\s*/, '').replace(/\*+$/g, '').trim();
      const last = items.at(-1);
      const continuation = parts.length === 1 && !/^[-•●]/.test(text) && !numberStart.test(text) && last && last.sourceArtist === sourceArtist && last.location === location && last.heading === heading && (text === text.toUpperCase() || (last.name.match(/\(/g)?.length || 0) > (last.name.match(/\)/g)?.length || 0));
      if (continuation) { last.name += ` ${clean}`; last.quote += `\n${part}`; continue; }
      const tech = /BACKLINE|TECHNICAL/i.test(heading);
      items.push({ name: clean, sourceArtist, location, heading, category: tech ? 'Technical & Stage' : 'Hospitality & Green Room', tech, notes: '', page: null, quote: part, sourceItem: `docx:${index}:${partIndex}` });
    }
  }
  return items;
}

export async function readDocxRider(file) {
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (entry) => entry.name === 'word/document.xml' && entry.originalSize <= 8 * 1024 * 1024 });
  if (!files['word/document.xml']) throw new Error('Document Word invalid sau prea mare pentru citire.');
  const xml = new DOMParser().parseFromString(strFromU8(files['word/document.xml']), 'application/xml');
  if (xml.querySelector('parsererror')) throw new Error('Documentul Word nu poate fi citit.');
  const paragraphs = [...xml.getElementsByTagNameNS(namespace, 'p')].map((p) => ({
    text: [...p.getElementsByTagNameNS(namespace, 't')].map((t) => t.textContent).join(''),
    centered: p.getElementsByTagNameNS(namespace, 'jc')[0]?.getAttributeNS(namespace, 'val') === 'center',
  })).filter((p) => p.text.trim());
  return parseRiderParagraphs(paragraphs);
}
