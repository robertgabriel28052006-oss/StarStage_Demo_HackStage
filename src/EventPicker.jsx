import { useState, useEffect, useId, useRef } from 'react';
import { CalendarDays, Check, ChevronDown } from 'lucide-react';
import './EventPicker.css';

const fold = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const eventTitle = (ev) => ev?.short || ev?.name || 'Eveniment';

function EventPicker({ events = [], selectedIndex = 0, onChange, artistName, visibleIndices }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activePos, setActivePos] = useState(0);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listboxRef = useRef(null);
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const valueId = `${baseId}-value`;
  const listboxId = `${baseId}-listbox`;

  const indices =
    Array.isArray(visibleIndices) && visibleIndices.length
      ? visibleIndices.filter((i) => i >= 0 && i < events.length)
      : events.map((_, i) => i);

  const safeSelectedIndex = events[selectedIndex] ? selectedIndex : (indices[0] ?? 0);
  const selectedEvent = events[safeSelectedIndex];
  const selectedPos = Math.max(0, indices.indexOf(safeSelectedIndex));

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    listboxRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const activeOptionId = indices[activePos] !== undefined ? `${baseId}-opt-${indices[activePos]}` : null;
    if (!activeOptionId) return;
    const el = document.getElementById(activeOptionId);
    el?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, activePos, baseId, indices]);

  function openDropdown(initialPos = selectedPos) {
    if (!indices.length) return;
    setActivePos(Math.max(0, Math.min(initialPos, indices.length - 1)));
    setIsOpen(true);
  }

  function closeDropdown(refocusTrigger = false) {
    setIsOpen(false);
    if (refocusTrigger) {
      triggerRef.current?.focus();
    }
  }

  function handleSelect(eventIndex, refocusTrigger = false) {
    onChange(eventIndex);
    closeDropdown(refocusTrigger);
  }

  function handleTriggerKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      openDropdown(selectedPos);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      openDropdown(selectedPos);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isOpen) {
        closeDropdown(false);
      } else {
        openDropdown(selectedPos);
      }
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      closeDropdown(true);
    }
  }

  function handleListboxKeyDown(e) {
    if (!indices.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActivePos((pos) => (pos + 1) % indices.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActivePos((pos) => (pos - 1 + indices.length) % indices.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActivePos(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActivePos(indices.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const targetIndex = indices[activePos];
      if (targetIndex !== undefined) {
        handleSelect(targetIndex, true);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeDropdown(true);
    } else if (e.key === 'Tab') {
      closeDropdown(false);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const char = fold(e.key);
      for (let offset = 1; offset <= indices.length; offset++) {
        const candidatePos = (activePos + offset) % indices.length;
        const candidateTitle = fold(eventTitle(events[indices[candidatePos]]));
        if (candidateTitle.startsWith(char)) {
          setActivePos(candidatePos);
          break;
        }
      }
    }
  }

  const label = artistName ? 'MY EVENTS' : 'EVENIMENT';
  const selectedTitle = eventTitle(selectedEvent);
  const selectedText = artistName && selectedEvent?.date ? `${selectedTitle} · ${selectedEvent.date}` : selectedTitle;
  const activeEventIndex = indices[activePos];
  const activeDescendantId = isOpen && activeEventIndex !== undefined ? `${baseId}-opt-${activeEventIndex}` : undefined;

  return (
    <div className={`event-picker${isOpen ? ' is-open' : ''}`} ref={rootRef}>
      <CalendarDays className="event-picker-icon" aria-hidden="true" />
      <div className="event-picker-content">
        <span id={labelId} className="event-picker-label">
          {label}
        </span>
        <button
          ref={triggerRef}
          type="button"
          className="event-picker-button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-labelledby={`${labelId} ${valueId}`}
          aria-controls={listboxId}
          title={selectedEvent?.name || selectedText}
          onClick={() => (isOpen ? closeDropdown(false) : openDropdown(selectedPos))}
          onKeyDown={handleTriggerKeyDown}
        >
          <span id={valueId} className="event-picker-selected">{selectedText}</span>
          <ChevronDown className="event-picker-arrow" aria-hidden="true" />
        </button>
        {isOpen && (
          <ul
            id={listboxId}
            ref={listboxRef}
            className="event-picker-listbox"
            role="listbox"
            tabIndex={-1}
            aria-labelledby={labelId}
            aria-activedescendant={activeDescendantId}
            onKeyDown={handleListboxKeyDown}
          >
            {indices.map((eventIndex, pos) => {
              const ev = events[eventIndex];
              const title = eventTitle(ev);
              const isSelected = eventIndex === safeSelectedIndex;
              const isActive = pos === activePos;
              const meta = [ev?.venue, ev?.date].filter(Boolean).join(' · ');

              return (
                <li
                  key={ev?.name || eventIndex}
                  id={`${baseId}-opt-${eventIndex}`}
                  role="option"
                  aria-selected={isSelected}
                  className={`event-picker-option${isActive ? ' is-active' : ''}`}
                  onPointerEnter={() => setActivePos(pos)}
                  onClick={() => handleSelect(eventIndex, true)}
                >
                  <span className="event-picker-option-text">
                    <span className="event-picker-option-title">{title}</span>
                    {meta && <span className="event-picker-option-meta">{meta}</span>}
                  </span>
                  {isSelected && <Check className="event-picker-option-check" aria-hidden="true" />}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default EventPicker;
