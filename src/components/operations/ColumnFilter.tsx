import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { X } from 'lucide-react';

interface ColumnFilterProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  suggestions?: string[];
}

export function ColumnFilter({ value, onChange, placeholder = 'Filter...', suggestions = [] }: ColumnFilterProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Filter and sort suggestions alphabetically based on typed value
  const filteredSuggestions = useMemo(() => {
    if (suggestions.length === 0) return [];
    if (!value) {
      return [...suggestions]
        .sort((a, b) => a.localeCompare(b, 'hi', { sensitivity: 'base' }))
        .slice(0, 20);
    }
    const lower = value.toLowerCase();
    return suggestions
      .filter(s => s && s.toLowerCase().includes(lower))
      .sort((a, b) => a.localeCompare(b, 'hi', { sensitivity: 'base' }))
      .slice(0, 20);
  }, [value, suggestions]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative mt-1" ref={wrapperRef}>
      <Input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setShowSuggestions(true);
        }}
        onFocus={() => setShowSuggestions(true)}
        placeholder={placeholder}
        className="h-7 text-xs font-normal pr-6"
        autoComplete="off"
      />
      {value && (
        <button
          onClick={() => { onChange(''); setShowSuggestions(false); }}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3 w-3" />
        </button>
      )}
      {showSuggestions && filteredSuggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-0.5 bg-popover border border-border rounded-md shadow-lg max-h-36 overflow-y-auto">
          {filteredSuggestions.map((suggestion, idx) => (
            <button
              key={idx}
              type="button"
              className="w-full text-left px-2 py-1 text-xs hover:bg-accent hover:text-accent-foreground truncate"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(suggestion);
                setShowSuggestions(false);
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
