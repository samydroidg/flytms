import React, { useState, useMemo } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getAllCities, MP_CITIES } from '@/data/indianCities';

interface CityComboboxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const allCities = getAllCities();
const mpCitySet = new Set<string>(MP_CITIES);

export function CityCombobox({ value, onChange, placeholder = 'Select city', className }: CityComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search) return allCities;
    const lower = search.toLowerCase();
    return allCities.filter(c => c.toLowerCase().includes(lower));
  }, [search]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn('w-full justify-between font-normal', !value && 'text-muted-foreground', className)}
        >
          {value || placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0 bg-background z-50" align="start">
        <div className="p-2 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm"
              autoFocus
            />
          </div>
        </div>
        <ScrollArea className="h-[200px]">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">No city found</div>
          ) : (
            <div className="p-1">
              {filtered.map((city) => (
                <button
                  key={city}
                  type="button"
                  className={cn(
                    'w-full text-left px-2 py-1.5 text-sm rounded-sm hover:bg-accent hover:text-accent-foreground flex items-center gap-2',
                    value === city && 'bg-accent'
                  )}
                  onClick={() => {
                    onChange(city);
                    setOpen(false);
                    setSearch('');
                  }}
                >
                  <Check className={cn('h-3.5 w-3.5', value === city ? 'opacity-100' : 'opacity-0')} />
                  <span>{city}</span>
                  {mpCitySet.has(city) && (
                    <span className="ml-auto text-[10px] text-muted-foreground">MP</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
