import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Mic2, Search, Users } from "lucide-react";
import "./ArtistPicker.css";

const fold = (text) => String(text || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const crewCount = (act) => act.crew.filter((p) => !["Rejected", "Revoked"].includes(p.status)).length;

export default function ArtistPicker({ acts, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef(null);
  const trigger = useRef(null);
  const search = useRef(null);
  const id = useId();
  const current = acts.find((act) => act.id === value) || acts[0];
  const term = fold(query.trim());
  const results = acts.filter((act) => !term || fold(act.name + " " + act.format).includes(term));

  useEffect(() => {
    if (!open) return;
    if (window.matchMedia("(pointer: fine)").matches) search.current?.focus();
    const outside = (e) => {
      if (!root.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function show() {
    setQuery("");
    setActive(Math.max(0, acts.findIndex((act) => act.id === current?.id)));
    setOpen(true);
  }
  function hide(refocus) {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  }
  function choose(act) {
    onChange(act.id);
    hide(true);
  }
  function keys(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      hide(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!results.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + results.length) % results.length);
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      choose(results[active]);
    }
  }

  return (
    <div className="artist-picker" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="artist-picker-card"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Artist coordonat: ${current?.name || "niciunul"}. Schimbă artistul`}
        title={current ? `${crewCount(current)} din ${current.crewLimit} membri în echipă` : undefined}
        onClick={() => (open ? hide(false) : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            show();
          }
        }}
      >
        <span className="artist-picker-icon"><Mic2 aria-hidden="true" /></span>
        <span className="artist-picker-text">
          <strong>{current?.name || "Alege artistul"}</strong>
          {current?.format && <small>{current.format}</small>}
        </span>
        {current && <span className="artist-picker-count" aria-hidden="true"><Users />{crewCount(current)}/{current.crewLimit}</span>}
        <ChevronDown aria-hidden="true" className="artist-picker-chevron" />
      </button>
      {open && (
        <div className="artist-picker-panel" role="dialog" aria-label="Alege artistul">
          <label className="artist-picker-search">
            <Search aria-hidden="true" />
            <input
              ref={search}
              type="search"
              name="artist-search"
              role="combobox"
              aria-label="Caută artist"
              aria-expanded="true"
              aria-controls={id}
              aria-activedescendant={results[active] ? `${id}-${results[active].id}` : undefined}
              placeholder="Caută artist…"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={keys}
            />
          </label>
          <ul id={id} role="listbox" aria-label="Artiști">
            {results.map((act, i) => (
              <li
                key={act.id}
                id={`${id}-${act.id}`}
                role="option"
                aria-selected={act.id === current?.id}
                className={i === active ? "is-active" : ""}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(act)}
              >
                <span>
                  <strong>{act.name}</strong>
                  <small>{[act.format, `${crewCount(act)}/${act.crewLimit} în echipă`].filter(Boolean).join(" · ")}</small>
                </span>
                {act.id === current?.id && <Check aria-hidden="true" />}
              </li>
            ))}
            {!results.length && <li className="artist-picker-empty" role="presentation">Niciun artist găsit.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
