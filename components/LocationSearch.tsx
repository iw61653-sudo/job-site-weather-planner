'use client';

import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { searchPlaces } from '@/lib/api';
import { PlaceSuggestion } from '@/lib/types';

export function LocationSearch({
  value,
  onSelect,
  error,
}: {
  value: PlaceSuggestion | null;
  onSelect: (place: PlaceSuggestion | null) => void;
  error?: string;
}) {
  const listId = useId();
  const inputId = useId();
  const [query, setQuery] = useState(value?.label ?? '');
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState('');
  const sequence = useRef(0);

  useEffect(() => {
    if (value) {
      setQuery(value.label);
    }
  }, [value]);

  useEffect(() => {
    const trimmed = query.trim();
    if (value && trimmed === value.label) {
      return;
    }
    if (trimmed.length < 2) {
      setResults([]);
      setOpen(false);
      setStatus(trimmed.length === 0 ? '' : 'Type at least 2 characters.');
      return;
    }

    const controller = new AbortController();
    const handle = window.setTimeout(() => {
      const requestId = sequence.current + 1;
      sequence.current = requestId;
      setStatus('Searching places…');

      searchPlaces(trimmed, controller.signal)
        .then((places) => {
          if (requestId !== sequence.current) {
            return;
          }
          setResults(places);
          setActive(0);
          setOpen(true);
          setStatus(places.length === 0 ? 'No places matched that search.' : `${places.length} places found.`);
        })
        .catch((searchError: unknown) => {
          if (requestId !== sequence.current) {
            return;
          }
          if (searchError instanceof DOMException && searchError.name === 'AbortError') {
            return;
          }
          setResults([]);
          setOpen(false);
          setStatus('Location search failed. Try again.');
        });
    }, 250);

    return () => {
      window.clearTimeout(handle);
      controller.abort();
    };
  }, [query, value]);

  function choose(place: PlaceSuggestion) {
    onSelect(place);
    setQuery(place.label);
    setOpen(false);
    setStatus(`Selected ${place.label}.`);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open && results.length > 0) {
        setOpen(true);
        return;
      }
      setActive((current) => Math.min(current + 1, Math.max(results.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter') {
      if (open && results[active]) {
        event.preventDefault();
        choose(results[active]);
      }
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="combo">
      <label htmlFor={inputId}>Location</label>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : `${inputId}-status`}
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          onSelect(null);
        }}
        onKeyDown={onKeyDown}
      />
      <p id={`${inputId}-status`} className="site-meta" aria-live="polite">
        {status}
      </p>
      {error ? (
        <p className="field-error" id={`${inputId}-error`}>
          {error}
        </p>
      ) : null}
      {open ? (
        <ul className="combo-list" id={listId} role="listbox" aria-label="Place suggestions">
          {results.map((place, index) => (
            <li
              key={place.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? 'active' : undefined}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(place);
              }}
            >
              <strong>{place.name}</strong>
              <span className="place-detail">
                {[place.admin1, place.country].filter(Boolean).join(', ')} · {place.timezone}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {value ? (
        <p className="selected-place">
          Selected: {value.label} ({value.timezone})
        </p>
      ) : null}
    </div>
  );
}
