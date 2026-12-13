import { useState } from "react";
import { Pencil, Plus, Receipt, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { amounts, artistBooks, cents, costCategories, costTotal, docTypes, emptySettlement, euros, invoiceStates, nextReimburse, paymentStates, reimburseStates, share, tourCategories, validAmount } from "./money";
import MondaySync from "./MondaySync";
import { budgetOf } from "./lineup";
import "./Finance.css";

const tones = ["#d6b768", "#7d8087", "#a39a8a", "#b49172", "#5a5d63", "#c4c6cb"];
const stamp = (value) => (value ? new Intl.DateTimeFormat("ro-RO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "");
const direct = "Plătit direct";

function Stat({ label, value, tone, hint }) {
  return (
    <div className="finance-stat">
      <small>{label}</small>
      <strong className={tone || ""}>{euros(value)}</strong>
      {hint && <span className="finance-hint">{hint}</span>}
    </div>
  );
}

export function Earnings({ act, event, bill, preview = false }) {
  const b = artistBooks(act, bill || act.settlement || emptySettlement());
  return (
    <article className="earnings-card">
      <div className="earnings-head">
        <h3>{preview ? "Previzualizare" : "Câștiguri"}</h3>
        <span className={"pay-state pay-" + paymentStates.indexOf(b.payment)}>{b.payment}</span>
      </div>
      <div className="earnings-show">
        <strong>{act.name} · {event.name.split(" — ")[0]}</strong>
        <small>{event.venue} · {event.date}</small>
      </div>
      <dl>
        <div><dt>Onorariu brut</dt><dd>{euros(b.gross)}</dd></div>
        {[...b.byCategory].map(([category, n]) => <div key={category}><dt>{category}</dt><dd>{euros(-n)}</dd></div>)}
        <div className="is-subtotal"><dt>După cheltuieli</dt><dd>{euros(b.remaining)}</dd></div>
        {b.split < 10000 && <div><dt>Comision management / label · {share(10000 - b.split)}</dt><dd>{euros(-b.commission)}</dd></div>}
      </dl>
      <div className="earnings-net" aria-live="polite">
        <small>Câștig net artist · {share(b.split)}</small>
        <strong className={b.net < 0 ? "is-negative" : ""}>{euros(b.net)}</strong>
      </div>
      <div className="earnings-pay">
        <span>{b.invoice}{b.invoiceRef ? " · " + b.invoiceRef : ""}</span>
        <span>Încasat {euros(b.received)} din {euros(b.gross)}{b.balance > 0 ? " · rest " + euros(b.balance) : ""}</span>
      </div>
      {b.updated && !preview && <small className="finance-muted">Actualizat · {stamp(b.updated)}</small>}
    </article>
  );
}

function Income({ act, event, commit }) {
  const saved = { ...emptySettlement(), ...act.settlement };
  const [draft, setDraft] = useState(null);
  const current = draft || saved;
  const data = { ...current };
  for (const [key] of amounts) data[key] = Number(current[key] ?? (key === "split" ? 100 : 0));
  const valid = amounts.every(([key]) => validAmount(data[key])) && data.split <= 100 && data.received <= data.gross;
  const b = artistBooks(act, data);
  function submit(e) {
    e.preventDefault();
    if (!valid || !draft) return;
    commit("Încasări actualizate", (target) => {
      target.settlement = { ...data, crew: 0, logistics: 0, status: b.payment, updated: new Date().toISOString() };
    }, act);
    setDraft(null);
  }
  return (
    <div className="settlement">
      <form className="finance-card settlement-form" onSubmit={submit}>
        <h3>Încasări & facturare</h3>
        <small className="finance-muted">{act.name} · {event.name} · {event.date}</small>
        <div className="money-fields">
          {amounts.map(([key, label]) => (
            <label key={key}>
              {label} ({key === "split" ? "%" : "€"})
              <input name={key} type="number" inputMode="decimal" step="0.01" min="0" max={key === "split" ? 100 : undefined} required
                value={current[key] ?? (key === "split" ? 100 : "")} onChange={(e) => setDraft({ ...current, [key]: e.target.value })} />
            </label>
          ))}
          <label>
            Document
            <select name="invoice" value={current.invoice} onChange={(e) => setDraft({ ...current, invoice: e.target.value })}>
              {invoiceStates.map((state) => <option key={state}>{state}</option>)}
            </select>
          </label>
          <label>
            Nr. factură / contract
            <input name="invoiceRef" value={current.invoiceRef || ""} placeholder="ex. SS-2027-041" onChange={(e) => setDraft({ ...current, invoiceRef: e.target.value })} />
          </label>
        </div>
        <div className="income-state">
          <span className={"pay-state pay-" + paymentStates.indexOf(b.payment)}>{b.payment}</span>
          <span>Rest de încasat <strong>{euros(Math.max(0, b.balance))}</strong></span>
        </div>
        <p className="finance-muted">Starea încasării rezultă din sume. Cheltuielile se scad o singură dată, din „Cheltuieli & decontări”; comisionul se aplică după ele.</p>
        {valid ? (
          <output className="quick-net">Câștig net artist <strong>{euros(b.net)}</strong></output>
        ) : (
          <p className="finance-alert" role="alert">Verifică sumele: încasatul nu poate depăși onorariul, iar cota artistului e între 0 și 100%.</p>
        )}
        <div className="finance-actions">
          <button className="primary" disabled={!draft || !valid}>Salvează</button>
          {draft && <button type="button" onClick={() => setDraft(null)}>Anulează</button>}
        </div>
      </form>
      {valid && <Earnings act={act} event={event} bill={draft ? data : undefined} preview={!!draft} />}
    </div>
  );
}

function Expenses({ act, open, close, commit }) {
  const items = act.ledger?.items || [];
  const b = artistBooks(act);
  const write = (message, change) => commit(message, (target) => { target.ledger ??= { initial: 0, items: [] }; change(target.ledger); }, act);
  function expense(row) {
    open({
      title: row ? "Editează cheltuiala" : "Cheltuială nouă · " + act.name,
      data: row ? { ...row, doc: row.doc || "Cheltuială", reimburse: row.reimburse || direct } : { category: tourCategories[0], doc: "Bon", reimburse: "De decontat" },
      fields: [
        ["name", "Descriere *"],
        ["category", "Categorie *", "select", tourCategories],
        ["amount", "Sumă (€) *", "number"],
        ["doc", "Tip document", "select", docTypes],
        ["note", "Nr. / notă document"],
        ["reimburse", "Decontare", "select", [direct, ...reimburseStates]],
      ],
      save(data) {
        if (!(data.amount > 0) || !validAmount(data.amount)) return "Introdu o sumă pozitivă.";
        if (!data.name?.trim()) return "Completează descrierea.";
        const entry = { id: row?.id || crypto.randomUUID(), name: data.name.trim(), category: data.category, amount: data.amount, doc: data.doc || "Cheltuială", note: (data.note || "").trim(), reimburse: data.reimburse === direct ? "" : data.reimburse, updated: new Date().toISOString() };
        write((row ? "Cheltuială actualizată: " : "Cheltuială adăugată: ") + entry.name, (book) => {
          book.items = row ? book.items.map((x) => (x.id === row.id ? entry : x)) : [entry, ...book.items];
        });
        close();
      },
      remove: row ? () => { write("Cheltuială ștearsă: " + row.name, (book) => { book.items = book.items.filter((x) => x.id !== row.id); }); close(); } : null,
    });
  }
  // One click settles or reopens a reimbursement: De decontat ⇄ Decontat.
  function toggle(row) {
    const next = nextReimburse(row.reimburse);
    write(row.name + " · " + next, (book) => { book.items = book.items.map((x) => (x.id === row.id ? { ...x, reimburse: next, updated: new Date().toISOString() } : x)); });
  }
  return (
    <div className="budget">
      <div className="finance-top">
        <div>
          <small className="finance-kicker">Cheltuieli & decontări</small>
          <h3>{act.name}</h3>
        </div>
        <div className="finance-actions"><button type="button" className="primary" onClick={() => expense()}><Plus aria-hidden="true" />Cheltuială</button></div>
      </div>
      <div className="finance-stats">
        <Stat label="Total cheltuieli" value={b.costs} hint="Se scad din onorariu" />
        <Stat label="De decontat" value={b.toSettle} tone={b.toSettle ? "is-warn" : ""} hint="De plătit înapoi" />
        <Stat label="Decontat" value={b.settled} tone="is-positive" hint="Plătit înapoi" />
        <Stat label="Plătit direct" value={b.direct} hint="Fără decontare" />
      </div>
      <section className="finance-card" aria-label="Lista cheltuielilor">
        {!items.length && <p className="finance-muted">Nicio cheltuială înregistrată.</p>}
        {items.length > 0 && <div className="ledger-table" role="table" aria-label="Cheltuieli">
          <div className="ledger-row ledger-head" role="row"><span role="columnheader">Cheltuială</span><span role="columnheader">Document</span><span role="columnheader">Sumă</span><span role="columnheader">Decontare</span><span role="columnheader" aria-label="Acțiuni" /></div>
          {items.map((row) => (
            <div className="ledger-row" role="row" key={row.id}>
              <span role="cell"><strong>{row.name}</strong><small>{row.category}</small></span>
              <span role="cell" className="ledger-note">{row.doc && <b className="ledger-doc">{row.doc}</b>}{row.note || (row.doc ? "" : "—")}</span>
              <b role="cell">{euros(cents(row.amount))}</b>
              <span role="cell">{row.reimburse
                ? <button type="button" className={"settle-state " + (row.reimburse === "Decontat" ? "settle-2" : "settle-0")} aria-pressed={row.reimburse === "Decontat"} title={row.reimburse === "Decontat" ? "Redeschide decontarea" : "Marchează ca decontat"} onClick={() => toggle(row)}>{row.reimburse}</button>
                : <span className="settle-state settle-direct">{direct}</span>}</span>
              <button type="button" className="icon-only" aria-label={"Editează " + row.name} onClick={() => expense(row)}><Pencil aria-hidden="true" /></button>
            </div>
          ))}
        </div>}
      </section>
    </div>
  );
}

function Budget({ ops, events, event, act, open, close, commit }) {
  const [all, setAll] = useState(false);
  const books = (all ? events : [event]).flatMap((ev) => {
    const artist = ops ? null : ev.acts.find((x) => x.name === act.name);
    if (!ops && !artist) return [];
    const book = (ops ? ev.ledger : artist.ledger) || { initial: 0, items: [] };
    const bill = ops ? null : { ...emptySettlement(), ...artist.settlement };
    return [{ initial: cents(book.initial), income: cents(ops ? book.income : bill.gross), split: ops ? 10000 : cents(bill.split ?? 100), rows: book.items.map((row) => ({ ...row, source: ev.date })) }];
  });
  const revenue = books.reduce((sum, b) => sum + b.income, 0);
  const rows = books.flatMap((b) => b.rows);
  const totals = new Map();
  for (const row of rows) totals.set(row.category, (totals.get(row.category) || 0) + cents(row.amount));
  const spent = costTotal({ items: rows }),
    initial = books.reduce((sum, b) => sum + b.initial, 0),
    left = initial - spent,
    profit = revenue - spent,
    artistNet = books.reduce((sum, b) => { const p = b.income - costTotal({ items: b.rows }); return sum + Math.sign(p) * Math.round((Math.abs(p) * b.split) / 10000); }, 0);
  const envelope = ops && event.talent ? budgetOf(event) : null;
  const ledgerOf = (ev, target) => (ops ? (ev.ledger ??= { initial: 0, income: 0, items: [] }) : (target.ledger ??= { initial: 0, items: [] }));

  function editBudget() {
    const book = ops ? event.ledger || {} : act.ledger || {};
    open({
      title: ops ? "Buget și venituri" : "Buget inițial",
      data: { initial: book.initial || 0, income: ops ? book.income || 0 : 0, artistBudget: ops ? book.artistBudget || 0 : 0 },
      fields: [["initial", "Buget inițial (€) *", "number"], ...(ops ? [["income", "Venituri totale (€) *", "number"], ["artistBudget", "Buget alocat artiști (€) *", "number"]] : [])],
      save(data) {
        if (!validAmount(data.initial) || (ops && (!validAmount(data.income) || !validAmount(data.artistBudget)))) return "Introdu sume pozitive sau zero.";
        commit("Buget actualizat", (target, ev) => {
          ledgerOf(ev, target).initial = data.initial;
          if (ops) Object.assign(ev.ledger, { income: data.income, artistBudget: data.artistBudget });
        }, ops ? null : act);
        close();
      },
    });
  }
  function expense(row) {
    open({
      title: row ? "Editează cheltuiala" : "Adaugă cheltuială",
      data: row ? { ...row, doc: row.doc || "Cheltuială" } : { doc: "Factură" },
      fields: [
        ["name", "Descriere *"],
        ["category", "Categorie *", "text", [...new Set([...costCategories, ...totals.keys()])]],
        ["amount", "Sumă (€) *", "number"],
        ["doc", "Tip document", "select", docTypes],
      ],
      save(data) {
        if (!(data.amount > 0) || !validAmount(data.amount)) return "Introdu o sumă pozitivă.";
        if (!data.name?.trim() || !data.category?.trim()) return "Completează descrierea și categoria.";
        commit((row ? "Cheltuială actualizată: " : "Cheltuială adăugată: ") + data.name, (target, ev) => {
          const book = ledgerOf(ev, target);
          const entry = { id: row?.id || crypto.randomUUID(), name: data.name.trim(), category: data.category.trim(), amount: data.amount, doc: data.doc || "Cheltuială", updated: new Date().toISOString() };
          book.items = row ? book.items.map((x) => (x.id === row.id ? entry : x)) : [entry, ...book.items];
        }, null);
        close();
      },
      remove: row
        ? () => {
            commit("Cheltuială ștearsă: " + row.name, (target, ev) => { const book = ledgerOf(ev, target); book.items = book.items.filter((x) => x.id !== row.id); }, null);
            close();
          }
        : null,
    });
  }

  return (
    <div className="budget">
      <div className="finance-top">
        <div>
          <small className="finance-kicker">{ops ? "Operațiuni eveniment" : "Management artist"} · {all ? books.length + " evenimente" : event.date}</small>
          <h3>{all ? (ops ? "Toate evenimentele" : act.name + " · Turneu") : ops ? event.name : act.name + " · " + event.venue}</h3>
        </div>
        <div className="finance-actions">
          <button type="button" aria-pressed={all} onClick={() => setAll(!all)}>{all ? "Eveniment curent" : "P&L total"}</button>
          {!all && <button type="button" onClick={editBudget}><Pencil aria-hidden="true" />Editează buget</button>}
          {!all && ops && <button type="button" className="primary" onClick={() => expense()}><Plus aria-hidden="true" />Cheltuială</button>}
        </div>
      </div>
      <div className="finance-stats">
        <Stat label="Buget inițial" value={initial} />
        <Stat label="Cheltuieli" value={spent} />
        <Stat label="Buget rămas" value={left} tone={left < 0 ? "is-negative" : "is-positive"} />
        <Stat label={ops ? "Venituri" : "Onorariu brut"} value={revenue} />
      </div>
      {left < 0 && <p className="finance-alert" role="status">Buget depășit cu {euros(-left)}.</p>}
      {ops && !all && envelope && <section className="finance-envelope" aria-label="Buget alocat artiști">
        <div><small>Buget alocat artiști</small><strong>{euros(cents(envelope.budget))}</strong><span>Sursa pentru Lineup & Buget</span></div>
        <div><small>Onorarii contractate</small><strong>{euros(cents(envelope.total))}</strong><span>Internațional {euros(cents(envelope.international))} · Local {euros(cents(envelope.local))}</span></div>
        <div className={envelope.remaining < 0 ? "is-over" : ""}><small>Rămas pentru artiști</small><strong>{euros(cents(envelope.remaining))}</strong><span>{envelope.remaining < 0 ? "Onorariile depășesc bugetul" : "Disponibil pentru contracte noi"}</span></div>
      </section>}
      <div className={ops ? "finance-split" : "finance-single"}>
        {ops && <section className="finance-card" aria-label="Cheltuieli">
          <h3>Cheltuieli</h3>
          {!rows.length && <p className="finance-muted">Nicio cheltuială înregistrată.</p>}
          <ul className="expense-list">
            {rows.map((row) => (
              <li key={row.source + row.id}>
                <span><strong>{all ? row.source + " · " : ""}{row.name}</strong><small>{row.category}{row.doc ? " · " + row.doc : ""}</small></span>
                <b>{euros(cents(row.amount))}</b>
                {!all ? <button type="button" className="icon-only" aria-label={"Editează " + row.name} onClick={() => expense(row)}><Pencil aria-hidden="true" /></button> : <span className="icon-spacer" />}
              </li>
            ))}
          </ul>
        </section>}
        <section className="finance-card" aria-label="Profit și pierdere">
          <h3>Profit & Loss</h3>
          <div className="pl-row"><span>{ops ? "Venituri totale" : "Onorariu brut"}</span><strong>{euros(revenue)}</strong></div>
          {[...totals].sort((x, y) => y[1] - x[1]).map(([category, n], i) => (
            <div key={category} className="cost-bar">
              <div className="pl-row"><span>{category}</span><span>{euros(-n)}</span></div>
              <div className="cost-track"><i style={{ width: (spent ? (n / spent) * 100 : 0) + "%", background: tones[i % tones.length] }} /></div>
            </div>
          ))}
          <div className="pl-row pl-total"><span>Total cheltuieli</span><strong>{euros(spent)}</strong></div>
          <div className={"pl-balance " + (profit < 0 ? "loss" : "gain")} role="status">
            {profit < 0 ? <TrendingDown aria-hidden="true" /> : <TrendingUp aria-hidden="true" />}
            <span>{profit < 0 ? "Pierdere netă" : "Profit net"}</span>
            <strong>{euros(profit)}</strong>
          </div>
          {!ops && <>
            {artistNet !== profit && <div className="pl-row"><span>Comision management / label</span><span>{euros(artistNet - profit)}</span></div>}
            <div className="pl-row pl-total"><span>Câștig net artist</span><strong className={artistNet < 0 ? "is-negative" : ""}>{euros(artistNet)}</strong></div>
          </>}
        </section>
      </div>
    </div>
  );
}

export default function Finance({ mode, events, event, act, open, close, commit }) {
  const [view, setView] = useState("income");
  if (mode === "artist") return <div className="finance"><Earnings act={act} event={event} /></div>;
  if (mode === "ops") return <div className="finance"><MondaySync event={event} commit={commit} /><Budget ops events={events} event={event} act={act} open={open} close={close} commit={commit} /></div>;
  const views = [["income", "Încasări & net", Wallet], ["expenses", "Cheltuieli & decontări", Receipt], ["budget", "Buget & P&L", TrendingUp]];
  return (
    <div className="finance">
      <MondaySync event={event} commit={commit} />
      <div className="finance-tabs" role="group" aria-label="Vedere finanțe">
        {views.map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}><Icon aria-hidden="true" />{label}</button>)}
      </div>
      {view === "income" ? <Income key={act.id + event.name} act={act} event={event} commit={commit} />
        : view === "expenses" ? <Expenses act={act} open={open} close={close} commit={commit} />
        : <Budget events={events} event={event} act={act} open={open} close={close} commit={commit} />}
    </div>
  );
}
