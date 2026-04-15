import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { format, isValid, parse } from 'date-fns';

interface DateInputProps {
  value: Date | null | undefined;
  onChange: (date: Date | null) => void;
  placeholder?: string;
  className?: string;
}

export function DateInput({ value, onChange, placeholder = "DD/MM/YYYY", className }: DateInputProps) {
  const [inputValue, setInputValue] = useState(() => {
    if (value && isValid(value)) {
      return format(value, 'dd/MM/yyyy');
    }
    return '';
  });

  // Sync external value changes
  useEffect(() => {
    if (value && isValid(value)) {
      setInputValue(format(value, 'dd/MM/yyyy'));
    } else if (!value) {
      setInputValue('');
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let rawValue = e.target.value.replace(/\D/g, '');
    
    // Auto-format with slashes
    let formatted = '';
    if (rawValue.length > 0) {
      formatted = rawValue.slice(0, 2);
    }
    if (rawValue.length > 2) {
      formatted += '/' + rawValue.slice(2, 4);
    }
    if (rawValue.length > 4) {
      formatted += '/' + rawValue.slice(4, 8);
    }
    
    setInputValue(formatted);
    
    // Parse date when complete (DD/MM/YYYY = 10 chars)
    if (formatted.length === 10) {
      const [day, month, year] = formatted.split('/').map(Number);
      const date = new Date(year, month - 1, day);
      if (isValid(date) && date.getDate() === day && date.getMonth() === month - 1 && year >= 1900 && year <= 2100) {
        onChange(date);
      }
    } else if (formatted.length === 0) {
      onChange(null);
    }
  };

  return (
    <Input
      type="text"
      placeholder={placeholder}
      value={inputValue}
      onChange={handleChange}
      maxLength={10}
      className={className}
    />
  );
}
