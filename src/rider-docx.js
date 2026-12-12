import { strToU8, zipSync } from "fflate";

const xml = (text) => String(text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const run = (text, { bold, size, color } = {}) =>
  `<w:r><w:rPr>${bold ? "<w:b/>" : ""}${color ? `<w:color w:val="${color}"/>` : ""}${size ? `<w:sz w:val="${size}"/>` : ""}</w:rPr><w:t xml:space="preserve">${xml(text)}</w:t></w:r>`;
const para = (text, { center, before = 0, after = 80, ...style } = {}) =>
  `<w:p><w:pPr>${center ? '<w:jc w:val="center"/>' : ""}<w:spacing w:before="${before}" w:after="${after}"/></w:pPr>${run(text, style)}</w:p>`;

// Same headings the Word importer understands, so the organizer can re-import this file.
const sections = [
  ["Technical & Stage", "TECHNICAL:"],
  ["Hospitality & Green Room", "HOSPITALITY:"],
  ["Wardrobe / Styling", "MISCELLANEOUS:"],
  ["Content / Media", "MISCELLANEOUS:"],
];

export function riderDocx(artist, event, manager) {
  const body = [
    para(artist.name.toUpperCase(), { center: true, bold: true, size: 36, after: 60 }),
    para(`StarStage rider · ${event.name} · ${event.venue} · ${event.date}`, { center: true, size: 20, color: "5D7189", after: 60 }),
    manager ? para(`StarStage rider · Contact: ${manager.name}, ${manager.role}, ${manager.phone}`, { center: true, size: 20, color: "5D7189", after: 240 }) : "",
  ];
  const heads = [...new Set(sections.map(([, head]) => head))];
  for (const head of heads) {
    const rows = artist.riders.filter((row) => (sections.find(([cat]) => cat === row.category)?.[1] || "MISCELLANEOUS:") === head);
    if (!rows.length) continue;
    body.push(para(head, { bold: true, size: 24, before: 240, after: 120 }));
    rows.forEach((row) => {
      const extra = [row.location && !/^DR\s*\d+$/i.test(row.location) ? row.location : "", row.notes].filter(Boolean).join(" · ");
      body.push(para(`• ${row.name}${extra ? ` (${extra})` : ""}`, { size: 22 }));
    });
  }
  if (!artist.riders.length) body.push(para("Nicio cerință adăugată.", { size: 22 }));
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const files = {
    "[Content_Types].xml": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    "_rels/.rels": strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    "word/document.xml": strToU8(document),
  };
  return new Blob([zipSync(files)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
