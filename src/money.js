// Organizer (event) budget categories.
export const costCategories = ["Transport", "Cazare", "Echipă", "Producție & tehnic", "Catering", "Diverse"];
// Artist / tour categories used by the manager.
export const tourCategories = ["Diurnă / per-diem", "Transport / combustibil", "Cazare", "Tehnic / echipament", "Echipă", "Styling / alte cheltuieli"];
// Reimbursement flow for expenses someone advanced out of pocket. "" = paid directly, nothing to settle.
export const reimburseStates = ["De decontat", "Aprobat", "Decontat"];
export const invoiceStates = ["Neemisă", "Înscris (contract)", "Factură emisă"];
export const paymentStates = ["Neîncasat", "Încasat parțial", "Încasat"];
export const amounts = [
  ["gross", "Onorariu brut"],
  ["received", "Încasat până acum"],
  ["split", "Cota artistului"],
];

const plain = new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 2 });
const exact = new Intl.NumberFormat("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 2 });

export const cents = (n) => Math.round(Number(n) * 100);
export const euros = (value) => (value % 100 ? exact : plain).format(value / 100 + 0) + " €";
export const share = (value) => percent.format(value / 100) + "%";
export const costTotal = (ledger) => (ledger?.items || []).reduce((sum, row) => sum + cents(row.amount), 0);
export const validAmount = (n) => Number.isFinite(n) && n >= 0 && Number.isSafeInteger(Math.round(n * 100));

export function calculateSettlement(bill) {
  const gross = cents(bill.gross),
    crew = cents(bill.crew),
    logistics = cents(bill.logistics),
    extras = bill.extraCosts || 0;
  const remaining = gross - crew - logistics - extras;
  const split = cents(bill.split ?? 100);
  const net = Math.sign(remaining) * Math.round((Math.abs(remaining) * split) / 10000);
  return { gross, crew, logistics, extras, remaining, split, net };
}

export function emptySettlement() {
  return { gross: 0, received: 0, crew: 0, logistics: 0, split: 100, invoice: "Neemisă", status: "Neîncasat" };
}

export function paymentLabel(gross, received) {
  if (received <= 0) return "Neîncasat";
  return received < gross ? "Încasat parțial" : "Încasat";
}

// Single source of truth for an artist's show money: every cost is a ledger row (never a separate fixed field).
export function artistBooks(act, bill = act.settlement || emptySettlement()) {
  const items = act.ledger?.items || [];
  const gross = cents(bill.gross || 0);
  const received = cents(bill.received || 0);
  const costs = costTotal({ items });
  const byCategory = new Map();
  for (const row of items) byCategory.set(row.category, (byCategory.get(row.category) || 0) + cents(row.amount));
  const remaining = gross - costs;
  const split = cents(bill.split ?? 100);
  const net = Math.sign(remaining) * Math.round((Math.abs(remaining) * split) / 10000);
  const owed = (state) => items.filter((row) => row.reimburse === state).reduce((sum, row) => sum + cents(row.amount), 0);
  return {
    gross, received, balance: gross - received, costs, byCategory, remaining, split, net, commission: remaining - net,
    invoice: bill.invoice || "Neemisă", invoiceRef: bill.invoiceRef || "", payment: paymentLabel(gross, received), updated: bill.updated,
    toSettle: owed("De decontat"), approved: owed("Aprobat"), settled: owed("Decontat"),
  };
}

// v2: fold the old fixed crew/logistics fields into ledger rows, add invoice + received tracking. Idempotent.
export function upgradeFinance(event) {
  if ((event.financeVersion || 0) >= 2) return;
  for (const [i, act] of event.acts.entries()) {
    act.ledger ??= { initial: 0, items: [] };
    const bill = (act.settlement ??= emptySettlement());
    const moved = [
      ["Echipă", "Onorarii echipă (din decont)", bill.crew],
      ["Transport / combustibil", "Logistică transport (din decont)", bill.logistics],
    ].filter(([, , n]) => Number(n) > 0);
    for (const [k, [category, name, amount]] of moved.entries()) act.ledger.items.push({ id: `finance-v2-${act.id}-${k}`, category, name, amount, note: "", reimburse: "" });
    const demo = act.name === "MIRA" || act.name === "Matei Radu";
    if (demo && !act.ledger.items.some((row) => row.reimburse)) {
      const mira = act.name === "MIRA";
      [
        ["Diurnă / per-diem", mira ? "Diurnă dansatori · 6 × 40 €" : "Diurnă trio · 3 × 40 €", mira ? 240 : 120, "Stat de plată diurnă", "De decontat"],
        ["Transport / combustibil", mira ? "Combustibil van echipament" : "Combustibil autoturism", mira ? 180 : 95, "Bon fiscal OMV nr. 4471", "Aprobat"],
        ["Styling / alte cheltuieli", mira ? "Ajustare costume scenă" : "Corzi de rezervă violoncel", mira ? 150 : 60, mira ? "Factură atelier croitorie" : "Bon magazin muzical", "Decontat"],
      ].forEach(([category, name, amount, note, reimburse], k) => act.ledger.items.push({ id: `finance-v2-demo-${act.id}-${k}`, category, name, amount, note, reimburse }));
    }
    const legacy = bill.status;
    bill.invoice ??= legacy === "Facturat" || legacy === "Încasat" ? "Factură emisă" : legacy === "Confirmat" ? "Înscris (contract)" : "Neemisă";
    bill.invoiceRef ??= bill.invoice === "Factură emisă" ? "SS-2027-0" + (41 + i) : "";
    bill.received ??= legacy === "Încasat" ? bill.gross : demo && i === 0 ? Math.round(bill.gross / 2) : 0;
    bill.crew = 0;
    bill.logistics = 0;
    bill.status = paymentLabel(cents(bill.gross || 0), cents(bill.received || 0));
  }
  event.financeVersion = 2;
}

export function seedFinance(event) {
  const coast = event.venue.includes("Tomis");
  event.ledger ??= {
    initial: coast ? 36000 : 52000,
    income: coast ? 45000 : 68000,
    items: [
      ["Producție & tehnic", coast ? "Scenă și sunet · Portul Tomis" : "Scenă și ecrane LED · Arena Națională", coast ? 13600 : 18500],
      ["Echipă", "Echipa tehnică și acreditări", coast ? 3800 : 5800],
      ["Transport", "Transferuri artiști", coast ? 1200 : 1600],
      ["Cazare", coast ? "Hotel Iaki · echipă" : "Hotel Caro · echipă", coast ? 2400 : 3100],
      ["Catering", "Catering backstage", coast ? 950 : 1600],
    ].map(([category, name, amount], i) => ({ id: `finance-v1-${i}`, category, name, amount })),
  };
  for (const [i, act] of event.acts.entries()) {
    const headliner = i === 0;
    const demo = headliner || act.name === "Matei Radu";
    act.ledger ??= { initial: headliner ? 1800 : act.name === "Matei Radu" ? 1100 : 0, items: [] };
    act.settlement ??= demo
      ? {
          gross: headliner ? (coast ? 3600 : 3200) : 1800,
          crew: headliner ? 550 : 250,
          logistics: coast ? 400 : 250,
          split: headliner ? 85 : 90,
          status: headliner ? "Facturat" : "Confirmat",
        }
      : emptySettlement();
  }
  upgradeFinance(event);
}
