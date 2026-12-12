export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const documentTypes = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
export const documentAccept = Object.entries(documentTypes).flatMap(([ext, mime]) => [`.${ext}`, mime]).join(",");
export function documentFormat(name, bytes) {
  const extension = name?.split(".").pop().toLowerCase();
  const mime = documentTypes[extension];
  if (!mime || name.length > 255 || !bytes?.length || bytes.length > MAX_DOCUMENT_BYTES) throw new Error("Alege un document PDF, DOC sau DOCX de maximum 10 MB.");
  const starts = (signature) => signature.every((byte, index) => bytes[index] === byte);
  const text = new TextDecoder("latin1").decode(bytes);
  const valid = extension === "pdf" ? starts([37, 80, 68, 70, 45])
    : extension === "doc" ? starts([208, 207, 17, 224, 161, 177, 26, 225])
    : starts([80, 75, 3, 4]) && text.includes("[Content_Types].xml") && text.includes("word/document.xml");
  if (!valid) throw new Error("Conținutul fișierului nu corespunde formatului. Alege documentul original.");
  return { extension, mime };
}
