import { ChevronDown, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  required?: boolean;
  allowCustom?: boolean;
}

function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Sélectionner...',
  emptyText = 'Aucun résultat',
  disabled = false,
  required = false,
  allowCustom = false,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const displayValue = selectedOption ? selectedOption.label : allowCustom ? value : '';

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return options;
    return options.filter((opt) => normalizeText(opt.label).includes(q));
  }, [options, query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (val: string) => {
    onChange(val);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          type="text"
          disabled={disabled}
          required={required && !value}
          value={open ? query : displayValue}
          placeholder={open && displayValue ? displayValue : placeholder}
          onFocus={() => {
            if (!disabled) {
              setOpen(true);
              setQuery('');
            }
          }}
          onClick={() => {
            if (!disabled && !open) {
              setOpen(true);
              setQuery('');
            }
          }}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            if (!open) setOpen(true);
            if (allowCustom) {
              onChange(next);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              setQuery('');
            } else if (e.key === 'Enter' && open) {
              e.preventDefault();
              if (filtered.length > 0) {
                handleSelect(filtered[0].value);
              } else if (allowCustom && query.trim()) {
                handleSelect(query.trim());
              }
            }
          }}
          className="w-full rounded-md border border-[#2B2D35] bg-[#141519] py-2 pr-14 pl-3 text-sm text-white placeholder:text-gray-500 focus:border-[#FA3C00] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#181920] disabled:text-gray-500"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setQuery('');
              }}
              className="rounded p-0.5 text-gray-400 hover:bg-[#25262E] hover:text-white"
              aria-label="Effacer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onClick={() => {
              if (!disabled) {
                setOpen((prev) => !prev);
                setQuery('');
              }
            }}
            className="rounded p-0.5 text-gray-400 hover:text-white disabled:opacity-40"
            aria-label="Ouvrir la liste"
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {open && !disabled && (
        <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-[#2B2D35] bg-[#1C1D22] py-1 text-sm text-gray-100 shadow-xl">
          {filtered.length === 0 ? (
            allowCustom && query.trim() ? (
              <li>
                <button
                  type="button"
                  onClick={() => handleSelect(query.trim())}
                  className="w-full px-3 py-2 text-left text-sm font-medium text-[#FA3C00] hover:bg-[#25262E]"
                >
                  Utiliser « {query.trim()} »
                </button>
              </li>
            ) : (
              <li className="px-3 py-2 text-xs text-gray-400">{emptyText}</li>
            )
          ) : (
            filtered.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value}>
                  <button
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full px-3 py-2 text-left text-sm transition hover:bg-[#25262E] ${
                      isSelected ? 'bg-[#25262E] font-bold text-[#FA3C00]' : 'text-gray-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
