import React, { useState, useMemo } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface Vendor {
  id: string;
  vendor_code: string;
  vendor_name: string;
}

interface SearchableVendorSelectProps {
  vendors: Vendor[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function SearchableVendorSelect({
  vendors,
  value,
  onValueChange,
  placeholder = 'Select vendor...',
  disabled = false,
}: SearchableVendorSelectProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedVendor = useMemo(() => {
    return vendors.find((v) => v.id === value);
  }, [vendors, value]);

  const sortedVendors = useMemo(() => {
    return [...vendors].sort((a, b) => a.vendor_name.localeCompare(b.vendor_name, 'hi'));
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return sortedVendors;
    return sortedVendors.filter(
      (v) =>
        v.vendor_name.toLowerCase().includes(query) ||
        v.vendor_code.toLowerCase().includes(query)
    );
  }, [sortedVendors, searchQuery]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
          disabled={disabled}
        >
          {selectedVendor ? (
            <span className="truncate">
              {selectedVendor.vendor_name} ({selectedVendor.vendor_code})
            </span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[350px] p-0 bg-popover z-50" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search vendor..."
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
          <CommandList className="max-h-[300px]">
            {filteredVendors.length === 0 && (
              <div className="py-6 text-center text-sm text-muted-foreground">
                No vendor found
              </div>
            )}
            {filteredVendors.length > 0 && (
              <CommandGroup>
                {filteredVendors.map((vendor) => (
                  <CommandItem
                    key={vendor.id}
                    value={`vendor-${vendor.id}`}
                    onSelect={() => {
                      onValueChange(vendor.id);
                      setOpen(false);
                      setSearchQuery('');
                    }}
                    className="cursor-pointer"
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === vendor.id ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    <span className="font-medium text-primary mr-2">{vendor.vendor_code}</span>
                    <span className="truncate flex-1">{vendor.vendor_name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
