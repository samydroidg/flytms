import React, { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { CalendarIcon, Search, X } from 'lucide-react';
import { format, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const manifestFormSchema = z.object({
  manifest_number: z.string().min(1, 'Manifest Number is required'),
  manifest_date: z.date({ required_error: 'Manifest Date is required' }),
  vehicle_number: z.string().min(1, 'Vehicle Number is required'),
  driver_name: z.string().optional(),
  destination: z.string().optional(),
  vendor_id: z.string().optional(),
  total_distance: z.coerce.number().min(0).optional(),
  fuel_cost: z.coerce.number().min(0).optional(),
  driver_allowance: z.coerce.number().min(0).optional(),
  toll_charges: z.coerce.number().min(0).optional(),
  other_charges: z.coerce.number().min(0).optional(),
  selected_lrs: z.array(z.string()).min(1, 'Select at least one LR'),
});

export type ManifestFormValues = z.infer<typeof manifestFormSchema>;

interface LR {
  id: string;
  lr_number: string;
  lr_date: string;
  lr_type: string;
  total_packages: number;
  total_weight: number;
  total_amount: number;
  destination: string | null;
  consignors: { consignor_name: string } | null;
  consignees: { consignee_name: string; city: string | null } | null;
}

interface Vendor {
  id: string;
  vendor_name: string;
  vendor_code: string;
}

interface ManifestFormProps {
  availableLRs: LR[];
  vendors?: Vendor[];
  onSubmit: (data: ManifestFormValues) => void;
  isSubmitting: boolean;
  initialData?: Partial<ManifestFormValues>;
  isEdit?: boolean;
}


export function ManifestForm({
  availableLRs,
  vendors = [],
  onSubmit,
  isSubmitting,
  initialData,
  isEdit = false,
}: ManifestFormProps) {
  const form = useForm<ManifestFormValues>({
    resolver: zodResolver(manifestFormSchema),
    defaultValues: {
      manifest_number: initialData?.manifest_number || '',
      manifest_date: initialData?.manifest_date || new Date(),
      vehicle_number: initialData?.vehicle_number || '',
      driver_name: initialData?.driver_name || '',
      vendor_id: initialData?.vendor_id || '',
      destination: initialData?.destination || '',
      total_distance: initialData?.total_distance || 0,
      fuel_cost: initialData?.fuel_cost || 0,
      driver_allowance: initialData?.driver_allowance || 0,
      toll_charges: initialData?.toll_charges || 0,
      other_charges: initialData?.other_charges || 0,
      selected_lrs: initialData?.selected_lrs || [],
    },
  });

  const selectedLRs = form.watch('selected_lrs');
  const [lrSearchQuery, setLrSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [lrFromDate, setLrFromDate] = useState<Date | undefined>(undefined);
  const [lrToDate, setLrToDate] = useState<Date | undefined>(undefined);
  
  // Column filters for LR selection table
  const [lrColumnFilters, setLrColumnFilters] = useState<Record<string, string>>({
    lr_number: '',
    consignee: '',
    location: '',
  });
  
  const handleLrColumnFilterChange = (key: string, value: string) => {
    setLrColumnFilters(prev => ({ ...prev, [key]: value }));
  };

  // Get unique values for dropdown filters
  const uniqueLRNumbers = useMemo(() => {
    const lrNums = new Set<string>();
    availableLRs.forEach(lr => {
      if (lr.lr_number) lrNums.add(lr.lr_number);
    });
    return Array.from(lrNums).sort();
  }, [availableLRs]);

  const uniqueConsignees = useMemo(() => {
    const consignees = new Set<string>();
    availableLRs.forEach(lr => {
      if (lr.consignees?.consignee_name) consignees.add(lr.consignees.consignee_name);
    });
    return Array.from(consignees).sort();
  }, [availableLRs]);

  const uniqueLocations = useMemo(() => {
    const locations = new Set<string>();
    availableLRs.forEach(lr => {
      if (lr.destination) locations.add(lr.destination);
      if (lr.consignees?.city) locations.add(lr.consignees.city);
    });
    return Array.from(locations).sort();
  }, [availableLRs]);

  // Filter LRs based on search query, location, date range, and column filters
  const filteredLRs = useMemo(() => {
    let filtered = availableLRs;
    
    if (lrSearchQuery.trim()) {
      const query = lrSearchQuery.toLowerCase();
      filtered = filtered.filter(lr => 
        lr.lr_number.toLowerCase().includes(query) ||
        lr.consignors?.consignor_name?.toLowerCase().includes(query) ||
        lr.consignees?.consignee_name?.toLowerCase().includes(query)
      );
    }
    
    if (locationFilter.trim()) {
      const locQuery = locationFilter.toLowerCase();
      filtered = filtered.filter(lr => 
        lr.destination?.toLowerCase().includes(locQuery) ||
        lr.consignees?.city?.toLowerCase().includes(locQuery)
      );
    }
    
    // Date range filter
    if (lrFromDate) {
      filtered = filtered.filter(lr => {
        const lrDate = new Date(lr.lr_date);
        return !isBefore(lrDate, startOfDay(lrFromDate));
      });
    }
    
    if (lrToDate) {
      filtered = filtered.filter(lr => {
        const lrDate = new Date(lr.lr_date);
        return !isAfter(lrDate, endOfDay(lrToDate));
      });
    }
    
    // Column filters (exact match for dropdown filters)
    if (lrColumnFilters.lr_number) {
      filtered = filtered.filter(lr => lr.lr_number === lrColumnFilters.lr_number);
    }
    
    if (lrColumnFilters.consignee) {
      filtered = filtered.filter(lr => 
        lr.consignees?.consignee_name === lrColumnFilters.consignee
      );
    }
    
    if (lrColumnFilters.location) {
      filtered = filtered.filter(lr => 
        lr.destination === lrColumnFilters.location ||
        lr.consignees?.city === lrColumnFilters.location
      );
    }
    
    return filtered;
  }, [availableLRs, lrSearchQuery, locationFilter, lrFromDate, lrToDate, lrColumnFilters]);


  const handleLRToggle = (lrId: string, checked: boolean) => {
    const current = form.getValues('selected_lrs');
    if (checked) {
      form.setValue('selected_lrs', [...current, lrId]);
    } else {
      form.setValue('selected_lrs', current.filter(id => id !== lrId));
    }
  };

  const handleSelectAll = () => {
    if (selectedLRs.length === availableLRs.length) {
      form.setValue('selected_lrs', []);
    } else {
      form.setValue('selected_lrs', availableLRs.map(lr => lr.id));
    }
  };

  const getLRTypeBadge = (type: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
      to_pay: 'default',
      paid: 'secondary',
      tbb: 'outline',
    };
    const labels: Record<string, string> = {
      to_pay: 'To Pay',
      paid: 'Paid',
      tbb: 'TBB',
    };
    return <Badge variant={variants[type] || 'default'}>{labels[type] || type}</Badge>;
  };

  // Calculate totals
  const selectedLRData = availableLRs.filter(lr => selectedLRs.includes(lr.id));
  const totalPackages = selectedLRData.reduce((sum, lr) => sum + (lr.total_packages || 0), 0);
  const totalWeight = selectedLRData.reduce((sum, lr) => sum + (lr.total_weight || 0), 0);
  const totalAmount = selectedLRData.filter(lr => lr.lr_type === 'to_pay').reduce((sum, lr) => sum + (lr.total_amount || 0), 0);

  // Calculate trip cost
  const fuelCost = form.watch('fuel_cost') || 0;
  const driverAllowance = form.watch('driver_allowance') || 0;
  const tollCharges = form.watch('toll_charges') || 0;
  const otherCharges = form.watch('other_charges') || 0;
  const tripCost = fuelCost + driverAllowance + tollCharges + otherCharges;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(async (data) => { await onSubmit(data); if (!initialData) { form.reset(); } })} className="space-y-6">
        {/* Manifest Details Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="manifest_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Manifest Number *</FormLabel>
                <FormControl>
                  <Input {...field} readOnly className="bg-muted" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="manifest_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Manifest Date *</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className={cn(
                          'w-full pl-3 text-left font-normal',
                          !field.value && 'text-muted-foreground'
                        )}
                      >
                        {field.value ? format(field.value, 'dd/MM/yyyy') : 'Select date'}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="vehicle_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vehicle Number *</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="e.g. MH12AB1234" className="uppercase" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="driver_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Driver Name</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Enter driver name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="vendor_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vendor</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Input
                      list="vendor-suggestions"
                      placeholder="Select or type vendor..."
                      value={vendors.find(v => v.id === field.value)?.vendor_name || field.value || ''}
                      onChange={(e) => {
                        const match = vendors.find(v => v.vendor_name === e.target.value);
                        field.onChange(match ? match.id : '');
                      }}
                    />
                    <datalist id="vendor-suggestions">
                      {vendors.filter(v => (v as any).is_active !== false).map(v => (
                        <option key={v.id} value={v.vendor_name}>{v.vendor_code} - {v.vendor_name}</option>
                      ))}
                    </datalist>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="destination"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Destination</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Enter destination" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Trip Cost Section */}
        <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
          <h3 className="font-medium">Trip Cost Details</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <FormField
              control={form.control}
              name="total_distance"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Distance (km)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="0" 
                      step="0.1" 
                      placeholder="0"
                      value={field.value || ''}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="fuel_cost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fuel Cost (₹)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="0" 
                      step="0.01" 
                      placeholder="0"
                      value={field.value || ''}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="driver_allowance"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Driver Allow. (₹)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="0" 
                      step="0.01" 
                      placeholder="0"
                      value={field.value || ''}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="toll_charges"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Toll Charges (₹)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="0" 
                      step="0.01" 
                      placeholder="0"
                      value={field.value || ''}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="other_charges"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Other Charges (₹)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="0" 
                      step="0.01" 
                      placeholder="0"
                      value={field.value || ''}
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="flex items-center justify-end gap-2 text-sm">
            <span className="text-muted-foreground">Total Trip Cost:</span>
            <span className="font-bold text-lg">₹{tripCost.toLocaleString()}</span>
          </div>
        </div>

        {/* LR Selection Section */}
        <div className="space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <FormLabel className="text-base">Select LRs for Manifest *</FormLabel>
            <div className="flex flex-wrap items-center gap-2 md:gap-4">
              {/* Date Range Filters */}
              <div className="flex items-center gap-1">
                <span className="text-sm text-muted-foreground whitespace-nowrap">From:</span>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="w-[120px] justify-start text-left font-normal h-8">
                      <CalendarIcon className="mr-1 h-3 w-3" />
                      {lrFromDate ? format(lrFromDate, 'dd/MM/yy') : 'Select'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={lrFromDate}
                      onSelect={setLrFromDate}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
                {lrFromDate && (
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setLrFromDate(undefined)}>
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-1">
                <span className="text-sm text-muted-foreground whitespace-nowrap">To:</span>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="w-[120px] justify-start text-left font-normal h-8">
                      <CalendarIcon className="mr-1 h-3 w-3" />
                      {lrToDate ? format(lrToDate, 'dd/MM/yy') : 'Select'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={lrToDate}
                      onSelect={setLrToDate}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
                {lrToDate && (
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setLrToDate(undefined)}>
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleSelectAll}>
                {selectedLRs.length === availableLRs.length ? 'Deselect All' : 'Select All'}
              </Button>
              <span className="text-sm text-muted-foreground">
                {selectedLRs.length} of {filteredLRs.length} selected
              </span>
            </div>
          </div>

          {/* LR Search */}
          <div className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={lrSearchQuery}
                onChange={(e) => setLrSearchQuery(e.target.value)}
                placeholder="Search by LR number, consignor or consignee..."
                className="pl-9 pr-8"
              />
              {lrSearchQuery && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6"
                  onClick={() => setLrSearchQuery('')}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
            <div className="relative md:w-[200px]">
              <Input
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Filter by location..."
                className="pr-8"
                list="location-suggestions"
              />
              <datalist id="location-suggestions">
                {uniqueLocations.map(loc => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
              {locationFilter && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6"
                  onClick={() => setLocationFilter('')}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>

          <ScrollArea className="h-[300px] border rounded-md">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead className="min-w-[130px]">
                    <div className="space-y-1">
                      <span>LR No.</span>
                      <Select
                        value={lrColumnFilters.lr_number || ""}
                        onValueChange={(v) => handleLrColumnFilterChange('lr_number', v)}
                      >
                        <SelectTrigger className="h-7 text-xs font-normal">
                          <SelectValue placeholder="Select LR" />
                        </SelectTrigger>
                        <SelectContent>
                          {uniqueLRNumbers.map(lr => (
                            <SelectItem key={lr} value={lr}>{lr}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[150px]">
                    <div className="space-y-1">
                      <span>Consignee</span>
                      <Select
                        value={lrColumnFilters.consignee || ""}
                        onValueChange={(v) => handleLrColumnFilterChange('consignee', v)}
                      >
                        <SelectTrigger className="h-7 text-xs font-normal">
                          <SelectValue placeholder="Select Consignee" />
                        </SelectTrigger>
                        <SelectContent>
                          {uniqueConsignees.map(c => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[130px]">
                    <div className="space-y-1">
                      <span>Location</span>
                      <Select
                        value={lrColumnFilters.location || ""}
                        onValueChange={(v) => handleLrColumnFilterChange('location', v)}
                      >
                        <SelectTrigger className="h-7 text-xs font-normal">
                          <SelectValue placeholder="Select Location" />
                        </SelectTrigger>
                        <SelectContent>
                          {uniqueLocations.map(loc => (
                            <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[90px]">Date</TableHead>
                  <TableHead className="min-w-[70px]">Type</TableHead>
                  <TableHead className="text-right min-w-[60px]">Qty</TableHead>
                  <TableHead className="text-right min-w-[70px]">Weight</TableHead>
                  <TableHead className="text-right min-w-[80px]">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLRs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                      {lrSearchQuery || locationFilter || Object.values(lrColumnFilters).some(v => v) 
                        ? 'No LRs match your filters' 
                        : 'No pending LRs available for manifest'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLRs.map((lr) => (
                    <TableRow 
                      key={lr.id} 
                      className={cn(
                        "cursor-pointer",
                        selectedLRs.includes(lr.id) && "bg-primary/5"
                      )}
                      onClick={() => handleLRToggle(lr.id, !selectedLRs.includes(lr.id))}
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedLRs.includes(lr.id)}
                          onCheckedChange={(checked) => handleLRToggle(lr.id, !!checked)}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{lr.lr_number}</TableCell>
                      <TableCell className="truncate max-w-[120px]" title={lr.consignees?.consignee_name || '-'}>
                        {lr.consignees?.consignee_name || '-'}
                      </TableCell>
                      <TableCell className="truncate max-w-[100px]" title={lr.destination || lr.consignees?.city || '-'}>
                        {lr.destination || lr.consignees?.city || '-'}
                      </TableCell>
                      <TableCell>{format(new Date(lr.lr_date), 'dd/MM/yy')}</TableCell>
                      <TableCell>{getLRTypeBadge(lr.lr_type)}</TableCell>
                      <TableCell className="text-right">{lr.total_packages}</TableCell>
                      <TableCell className="text-right">{lr.total_weight} kg</TableCell>
                      <TableCell className="text-right">
                        {lr.lr_type === 'to_pay' ? `₹${(lr.total_amount || 0).toLocaleString()}` : '-'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
          
          {form.formState.errors.selected_lrs && (
            <p className="text-sm font-medium text-destructive">
              {form.formState.errors.selected_lrs.message}
            </p>
          )}

          {/* Summary */}
          {selectedLRs.length > 0 && (
            <div className="flex flex-wrap items-center gap-4 md:gap-6 p-3 bg-muted rounded-lg">
              <div>
                <span className="text-sm text-muted-foreground">Total LRs:</span>
                <span className="ml-2 font-semibold">{selectedLRs.length}</span>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Qty:</span>
                <span className="ml-2 font-semibold">{totalPackages}</span>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Weight:</span>
                <span className="ml-2 font-semibold">{totalWeight} kg</span>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Amount:</span>
                <span className="ml-2 font-semibold">₹{totalAmount.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => form.reset()}>
            Reset
          </Button>
          <Button type="submit" disabled={isSubmitting || selectedLRs.length === 0}>
            {isSubmitting ? 'Saving...' : isEdit ? 'Update Manifest' : 'Create Manifest'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
