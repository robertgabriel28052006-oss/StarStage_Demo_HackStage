// monday.com finance board, simulated offline for the demo: no credentials, no network.
// The board keeps a queue of remote updates; syncing applies them to the event and pushes local changes.
import { artistBooks, emptySettlement, euros, nextReimburse, normalizeReimburse, paymentLabel, reimburseStates, invoiceStates, cents } from "./money";

export const boardName = "Finanțe Festival · Buget & Decontări";
export const mappings = [
  ["Buget Artiști", "Onorarii line-up și bugetul de talent"],
  ["Decontări / Cheltuieli", "Cheltuieli artist și cheltuieli eveniment"],
  ["Status plată", "Încasat, factură, cota artistului"],
  ["Câștig net artist", "Calculat în StarStage, trimis pe board"],
];
const direct = "Plătit direct";

// A stable fingerprint of everything the board mirrors; a mismatch means local changes not yet pushed.
export function financeHash(ev) {
  return JSON.stringify([
    ev.ledger?.artistBudget, (ev.talent?.lineup || []).map((r) => [r.id, r.fee]),
    ev.ledger?.initial, ev.ledger?.income, (ev.ledger?.items || []).map((r) => [r.id, r.amount]),
    ev.acts.map((a) => [a.id, a.settlement?.gross, a.settlement?.received, a.settlement?.split, a.settlement?.invoice, a.settlement?.invoiceRef, (a.ledger?.items || []).map((r) => [r.id, r.amount, r.reimburse || ""])]),
  ]);
}

export function seedMonday(ev, index) {
  const coast = index === 1;
  const pending = coast
    ? [{ kind: "received" }, { kind: "reimburse" }]
    : [
        { kind: "gross", value: 3500, note: "act adițional semnat" },
        { kind: "received" },
        { kind: "reimburse" },
        { kind: "expense", row: { name: "Transfer aeroport OTP · echipament", category: "Transport / combustibil", amount: 120, note: "Board monday · item #2048", reimburse: "De decontat" } },
        { kind: "eventCost", id: "finance-v1-4", amount: 1850 },
      ];
  return { board: boardName, group: ev.name.split(" — ")[0], lastSync: coast ? "2027-07-10T08:15:00.000Z" : "2027-06-05T09:30:00.000Z", syncedHash: financeHash(ev), pending, history: [] };
}

const mira = (ev) => ev.acts[0];
const eur = (n) => euros(cents(n));
// Human-readable line for a queued board update, computed against the current event state.
export function describe(change, ev) {
  const a = mira(ev), bill = { ...emptySettlement(), ...a?.settlement };
  if (change.kind === "gross") return { column: "Buget Artiști", text: `${a.name} · onorariu ${eur(bill.gross)} → ${eur(change.value)}${change.note ? " (" + change.note + ")" : ""}` };
  if (change.kind === "received") return { column: "Status plată", text: `${a.name} · încasat integral (acum ${eur(bill.received)} din onorariu)` };
  if (change.kind === "reimburse") {
    const row = (a.ledger?.items || []).find((r) => r.reimburse && r.reimburse !== "Decontat");
    return { column: "Decontări / Cheltuieli", text: row ? `${row.name} · ${row.reimburse} → ${nextReimburse(row.reimburse)}` : "Nicio decontare de avansat" };
  }
  if (change.kind === "expense") return { column: "Decontări / Cheltuieli", text: `Cheltuială nouă · ${change.row.name} · ${eur(change.row.amount)}` };
  if (change.kind === "eventCost") {
    const row = (ev.ledger?.items || []).find((r) => r.id === change.id);
    return { column: "Decontări / Cheltuieli", text: row ? `${row.name} · ${eur(row.amount)} → ${eur(change.amount)}` : "Cheltuială eveniment eliminată local" };
  }
  return { column: "", text: "" };
}

function applyChange(change, ev) {
  const a = mira(ev);
  if (!a) return false;
  a.settlement = { ...emptySettlement(), ...a.settlement };
  const touch = () => { a.settlement.updated = new Date().toISOString(); a.settlement.status = paymentLabel(cents(a.settlement.gross), cents(a.settlement.received)); };
  if (change.kind === "gross") { a.settlement.gross = change.value; touch(); return true; }
  if (change.kind === "received") { a.settlement.received = change.value ?? a.settlement.gross; touch(); return true; }
  if (change.kind === "reimburse") {
    const row = (a.ledger?.items || []).find((r) => r.reimburse && r.reimburse !== "Decontat");
    if (!row) return false;
    row.reimburse = nextReimburse(row.reimburse);
    row.updated = new Date().toISOString();
    return true;
  }
  if (change.kind === "expense") {
    a.ledger ??= { initial: 0, items: [] };
    if (a.ledger.items.some((r) => r.note === change.row.note && r.name === change.row.name)) return false;
    a.ledger.items.unshift({ id: crypto.randomUUID(), ...change.row, updated: new Date().toISOString() });
    return true;
  }
  if (change.kind === "eventCost") {
    const row = (ev.ledger?.items || []).find((r) => r.id === change.id);
    if (!row) return false;
    row.amount = change.amount;
    return true;
  }
  return false;
}

// Pull queued board updates, then push the result. Returns what happened for the activity log.
export function syncBoard(ev) {
  ev.monday ??= seedMonday(ev, 0);
  const pushed = financeHash(ev) !== ev.monday.syncedHash;
  const pulled = ev.monday.pending.filter((change) => applyChange(change, ev)).length;
  ev.monday.pending = [];
  ev.monday.lastSync = new Date().toISOString();
  ev.monday.syncedHash = financeHash(ev);
  ev.monday.history = [{ at: ev.monday.lastSync, pulled, pushed }, ...(ev.monday.history || [])].slice(0, 5);
  return { pulled, pushed };
}

// CSV in the column layout of the monday.com board (Name, Group, Type, Category, Amount, Status, Note, ID).
const header = ["Name", "Grup", "Tip", "Categorie", "Sumă EUR", "Status", "Notă", "ID StarStage"];
// Spreadsheet apps run cells starting with = + - @ (or tab/CR) as formulas: prefix them with ' so they stay text.
const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function toCsv(ev) {
  const rows = [];
  rows.push(["Buget alocat artiști", "Buget Artiști", "Buget alocat", "Eveniment", ev.ledger?.artistBudget ?? 0, "Setat în Finanțe", "", "budget:artists"]);
  for (const r of ev.talent?.lineup || []) {
    const act = r.actId && ev.acts.find((x) => x.id === r.actId);
    rows.push([act?.name || r.name, "Buget Artiști", "Onorariu", r.tier, act ? act.settlement?.gross ?? r.fee : r.fee, "Contractat", r.actId ? "Portofoliu StarStage" : "", "talent:" + r.id]);
  }
  for (const a of ev.acts) {
    const bill = { ...emptySettlement(), ...a.settlement }, b = artistBooks(a, bill);
    rows.push([a.name + " · încasat", "Status plată", "Plată", "Încasări", bill.received, b.payment, "", `settlement:${a.id}:received`]);
    rows.push([a.name + " · factură", "Status plată", "Document", "Facturare", "", bill.invoice, bill.invoiceRef || "", `settlement:${a.id}:invoice`]);
    rows.push([a.name + " · cota artistului (%)", "Status plată", "Cotă", "Management", bill.split ?? 100, "", "", `settlement:${a.id}:split`]);
    for (const r of a.ledger?.items || []) rows.push([r.name, "Decontări / Cheltuieli", "Decont artist", r.category, r.amount, r.reimburse || direct, r.note || "", `ledger:${a.id}:${r.id}`]);
    rows.push([a.name + " · câștig net", "Câștig net artist", "Calculat", "Net", b.net / 100, "Doar citire", "", `net:${a.id}`]);
  }
  for (const r of ev.ledger?.items || []) rows.push([r.name, "Decontări / Cheltuieli", "Cheltuială eveniment", r.category, r.amount, "", "", "event-ledger:" + r.id]);
  return "﻿" + [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

export function parseCsv(text) {
  const src = text.replace(/^﻿/, "");
  const first = src.split(/\r?\n/, 1)[0] || "";
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = [];
  let row = [], value = "", quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { value += '"'; i++; }
      else if (c === '"') quoted = false;
      else value += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(value); value = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && src[i + 1] === "\n") i++; row.push(value); rows.push(row); row = []; value = ""; }
    else value += c;
  }
  if (value || row.length) { row.push(value); rows.push(row); }
  const [head = [], ...body] = rows.filter((r) => r.some((v) => v.trim()));
  const index = (name) => head.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
  const col = Object.fromEntries(header.map((h) => [h, index(h)]));
  if (col["ID StarStage"] < 0 || col["Sumă EUR"] < 0) throw new Error("Fișierul nu are coloanele board-ului monday.com (ID StarStage, Sumă EUR).");
  // Undo the export's formula guard ('=…, '+…) so values round-trip unchanged.
  return body.map((r) => Object.fromEntries(header.map((h) => [h, (r[col[h]] ?? "").trim().replace(/^'(?=[=+\-@\t\r])/, "")])));
}

// "1.234,50" (ro-RO) and "1234.5" both read as 1234.5.
const amount = (text) => {
  const s = String(text).replace(/\s|€/g, "");
  if (!s) return null;
  const n = Number(/,\d{1,2}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};

// Timestamps aside, did a row really change anything?
const fingerprint = (ev) => JSON.stringify([ev.talent, ev.acts, ev.ledger], (key, value) => (key === "updated" ? undefined : value));

export function applyCsv(ev, rows) {
  let updated = 0, added = 0, skipped = 0;
  for (const r of rows) {
    const id = r["ID StarStage"], n = amount(r["Sumă EUR"]), status = normalizeReimburse(r.Status);
    const [kind, a1, a2] = id.split(":");
    const snapshot = fingerprint(ev);
    const act = ev.acts.find((x) => x.id === a1);
    if (kind === "budget" && a1 === "artists") {
      if (n == null) { skipped++; continue; }
      ev.ledger ??= { initial: 0, income: 0, items: [] };
      ev.ledger.artistBudget = n;
      if (snapshot !== fingerprint(ev)) updated++;
    } else if (kind === "talent") {
      const row = ev.talent?.lineup.find((x) => x.id === a1);
      if (!row || n == null) { skipped++; continue; }
      const linked = row.actId && ev.acts.find((x) => x.id === row.actId);
      if (linked) linked.settlement = { ...emptySettlement(), ...linked.settlement, gross: n, updated: new Date().toISOString() };
      else row.fee = n;
      if (snapshot !== fingerprint(ev)) updated++;
    } else if (kind === "settlement" && act) {
      act.settlement = { ...emptySettlement(), ...act.settlement };
      if (a2 === "received" && n != null && n <= act.settlement.gross) act.settlement.received = n;
      else if (a2 === "split" && n != null && n <= 100) act.settlement.split = n;
      else if (a2 === "invoice" && invoiceStates.includes(status)) Object.assign(act.settlement, { invoice: status, invoiceRef: r["Notă"] });
      else { skipped++; continue; }
      act.settlement.updated = new Date().toISOString();
      act.settlement.status = paymentLabel(cents(act.settlement.gross), cents(act.settlement.received));
      if (snapshot !== fingerprint(ev)) updated++;
    } else if (kind === "ledger" && act) {
      const row = act.ledger?.items.find((x) => x.id === a2);
      const reimburse = status === direct ? "" : reimburseStates.includes(status) ? status : row?.reimburse;
      if (!row || n == null || !(n > 0)) { skipped++; continue; }
      Object.assign(row, { amount: n, reimburse: reimburse ?? "", note: r["Notă"] || row.note, updated: new Date().toISOString() });
      if (snapshot !== fingerprint(ev)) updated++;
    } else if (kind === "event-ledger") {
      const row = ev.ledger?.items.find((x) => x.id === a1);
      if (!row || n == null || !(n > 0)) { skipped++; continue; }
      row.amount = n;
      if (snapshot !== fingerprint(ev)) updated++;
    } else if (!id && r.Grup === "Decontări / Cheltuieli" && r.Name && n > 0) {
      if (r.Tip === "Cheltuială eveniment") {
        ev.ledger ??= { initial: 0, income: 0, items: [] };
        ev.ledger.items.unshift({ id: crypto.randomUUID(), name: r.Name, category: r.Categorie || "Diverse", amount: n });
      } else {
        const target = ev.acts[0];
        target.ledger ??= { initial: 0, items: [] };
        target.ledger.items.unshift({ id: crypto.randomUUID(), name: r.Name, category: r.Categorie || "Styling / alte cheltuieli", amount: n, note: r["Notă"] || "Import CSV monday.com", reimburse: reimburseStates.includes(status) ? status : "", updated: new Date().toISOString() });
      }
      added++;
    } else skipped++;
  }
  return { updated, added, skipped };
}
