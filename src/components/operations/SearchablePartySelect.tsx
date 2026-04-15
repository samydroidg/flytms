import React, { useState, useMemo } from 'react';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { displayName } from '@/utils/displayName';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { matchesHindiName } from '@/utils/hindiPhoneticMapping';

interface Party {
  id: string;
  code: string;
  name: string;       // English name (used for search)
  name_hi?: string;   // Hindi display name (optional)
  type?: 'consignor' | 'consignee';
}

interface SearchablePartySelectProps {
  parties: Party[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  emptyMessage: string;
  partyType: 'consignor' | 'consignee';
  onAddNew: (name: string) => void;
  disabled?: boolean;
}

export function SearchablePartySelect({
  parties,
  value,
  onValueChange,
  placeholder,
  emptyMessage,
  partyType,
  onAddNew,
  disabled = false,
}: SearchablePartySelectProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [pendingName, setPendingName] = useState('');

  const selectedParty = useMemo(() => {
    return parties.find((party) => party.id === value);
  }, [parties, value]);

  // Sort parties alphabetically by name (Hindi names)
  const sortedParties = useMemo(() => {
    return [...parties].sort((a, b) => a.name.localeCompare(b.name, 'hi'));
  }, [parties]);

  const filteredParties = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return sortedParties;
    
    return sortedParties.filter((party) => {
      // Match Hindi name using phonetic mapping
      if (matchesHindiName(party.name, query)) {
        return true;
      }
      
      // Case-insensitive name matching
      if (party.name.toLowerCase().includes(query)) {
        return true;
      }
      
      // Also allow direct Hindi character matching
      if (party.name.includes(searchQuery)) {
        return true;
      }
      
      return false;
    });
  }, [sortedParties, searchQuery]);

  const hasExactMatch = useMemo(() => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return parties.some(
      (party) =>
        party.name.toLowerCase() === query ||
        party.code.toLowerCase() === query
    );
  }, [parties, searchQuery]);

  const handleSelect = (partyId: string) => {
    onValueChange(partyId);
    setOpen(false);
    setSearchQuery('');
  };

  const handleAddNewClick = () => {
    setPendingName(searchQuery.trim());
    setShowAddDialog(true);
  };

  const handleConfirmAdd = () => {
    onAddNew(pendingName);
    setShowAddDialog(false);
    setOpen(false);
    setSearchQuery('');
  };

  const partyLabel = partyType === 'consignor' ? 'Consignor' : 'Consignee';

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
            disabled={disabled}
          >
{selectedParty ? (
              <>
                <span className="truncate">{selectedParty.code} - </span>
                <span className="truncate font-hindi">
                  {displayName(selectedParty.name, selectedParty.name_hi)}
                </span>
              </>
            
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[350px] p-0 bg-popover z-50" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder={`Search ${partyLabel.toLowerCase()}...`}
              value={searchQuery}
              onValueChange={setSearchQuery}
            />
            <CommandList className="max-h-[300px]">
              {filteredParties.length === 0 && !searchQuery.trim() && (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  {emptyMessage}
                </div>
              )}
              
              {filteredParties.length === 0 && searchQuery.trim() && (
                <div className="p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-3">
                    {partyLabel} "{searchQuery}" not found
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddNewClick}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add New {partyLabel}
                  </Button>
                </div>
              )}

              {filteredParties.length > 0 && (
                <CommandGroup>
                  {filteredParties.map((party) => (
                    <CommandItem
                      key={`${party.type || 'party'}-${party.id}`}
                      value={`${party.type || 'party'}-${party.id}`}
                      onSelect={() => handleSelect(party.id)}
                      className="cursor-pointer"
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          value === party.id ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      <span className="font-medium text-primary mr-2">{party.code}</span>
                      <span className="truncate flex-1 font-hindi">{displayName(party.name, party.name_hi)}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {filteredParties.length > 0 && searchQuery.trim() && !hasExactMatch && (
                <div className="p-2 border-t">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleAddNewClick}
                    className="w-full gap-2 justify-start"
                  >
                    <Plus className="h-4 w-4" />
                    Add "{searchQuery}" as new {partyLabel.toLowerCase()}
                  </Button>
                </div>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <AlertDialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add New {partyLabel}?</AlertDialogTitle>
            <AlertDialogDescription>
              {partyLabel} "{pendingName}" was not found in the master data.
              Do you want to add it as a new {partyLabel.toLowerCase()}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmAdd}>
              Yes, Add {partyLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
