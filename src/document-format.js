export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const documentTypes = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
  txt: "text/plain",
};
export const documentAccept = Object.entries(documentTypes).flatMap(([ext, mime]) => [`.${ext}`, mime]).join(",");
export function documentFormat(name, bytes) {
  const extension = name?.split(".").pop().toLowerCase();
  const mime = documentTypes[extension];
  if (!mime || name.length > 255 || !bytes?.length || bytes.length > MAX_DOCUMENT_BYTES) throw new Error("Alege un rider .docx, .pdf sau .txt de maximum 10 MB.");
  const starts = (signature) => signature.every((byte, index) => bytes[index] === byte);
  const valid = extension === "pdf" ? starts([37, 80, 68, 70, 45])
    : extension === "docx" ? starts([80, 75, 3, 4])
    : !bytes.subarray(0, 4096).includes(0);
  if (!valid) throw new Error("Conținutul fișierului nu corespunde formatului. Alege documentul original.");
  return { extension, mime };
}
