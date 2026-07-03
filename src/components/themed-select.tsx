"use client";

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = { value: string; label: string };

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  ariaLabel?: string;
  variant?: "field" | "pill";
  leading?: ReactNode;
};

// A fully themed dropdown (native <select> option lists can't be styled).
export function ThemedSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  searchable,
  ariaLabel,
  variant = "field",
  leading,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter((option) => option.label.toLowerCase().includes(q));
  }, [options, query, searchable]);

  function choose(next: string) {
    onChange(next);
    setOpen(false);
    setQuery("");
  }

  return (
    <div className={`tselect ${variant} ${open ? "open" : ""}`} ref={rootRef}>
      <button
        type="button"
        className="tselect-trigger"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((current) => !current)}
      >
        {leading}
        <span className="tselect-value">{selected ? selected.label : placeholder ?? ""}</span>
        <ChevronDown size={15} className="tselect-caret" />
      </button>

      {open ? (
        <div className="tselect-menu" role="listbox">
          {searchable ? (
            <div className="tselect-search">
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="بحث..."
                aria-label="بحث"
              />
            </div>
          ) : null}
          <div className="tselect-options">
            {filtered.length === 0 ? (
              <div className="tselect-empty">لا نتائج</div>
            ) : (
              filtered.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                  className={`tselect-option ${option.value === value ? "active" : ""}`}
                  onClick={() => choose(option.value)}
                >
                  <span>{option.label}</span>
                  {option.value === value ? <Check size={14} /> : null}
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
