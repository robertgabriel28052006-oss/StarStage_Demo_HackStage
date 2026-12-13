export async function pdfStore(method, id, file) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("starstage-documents", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("pdfs");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Stocarea documentelor nu este disponibilă în acest browser."));
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("pdfs", method === "get" ? "readonly" : "readwrite");
      const store = tx.objectStore("pdfs");
      const request = method === "get" ? store.get(id) : store.put(file, id);
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(new Error("Documentul nu a putut fi salvat. Verifică spațiul disponibil."));
      tx.onabort = () => reject(new Error("Salvarea Documentului a fost întreruptă."));
    });
  } finally { db.close(); }
}
