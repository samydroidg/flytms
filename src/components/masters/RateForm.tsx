import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Search } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CityCombobox } from '@/components/masters/CityCombobox';

export const RATE_TYPES = [
  { value: 'per_qty_town', label: 'Per Qty Town-wise' },
  { value: 'per_kms', label: 'Fixed Vehicle' },
  { value: 'fixed_state', label: 'State Wise Rate' },
  { value: 'region_wise', label: 'Region-wise' },
] as const;

export const VEHICLE_TYPES = [
  { sr: 1, vehicle: 'Tata Ace / Chhota Hathi', category: 'LCV', weight: '0.75' },
  { sr: 2, vehicle: 'Bolero Pickup', category: 'LCV', weight: '1.5' },
  { sr: 3, vehicle: 'Tata 407', category: 'LCV', weight: '2.5' },
  { sr: 4, vehicle: '14 ft Eicher', category: 'MCV', weight: '4.5' },
  { sr: 5, vehicle: '17 ft Eicher', category: 'MCV', weight: '7' },
  { sr: 6, vehicle: '19 ft Eicher', category: 'MCV', weight: '9' },
  { sr: 7, vehicle: '20 ft Open Body', category: 'HCV', weight: '10' },
  { sr: 8, vehicle: '20 ft Close Body', category: 'HCV', weight: '7.5' },
  { sr: 9, vehicle: '22 ft Open Body', category: 'HCV', weight: '14' },
  { sr: 10, vehicle: '22 ft Close Body', category: 'HCV', weight: '15' },
  { sr: 11, vehicle: '24 ft Open Body', category: 'HCV', weight: '16' },
  { sr: 12, vehicle: '24 ft Close Body', category: 'HCV', weight: '18' },
  { sr: 13, vehicle: '28 ft Open Body', category: 'HCV', weight: '21' },
  { sr: 14, vehicle: '28 ft Close Body', category: 'HCV', weight: '23' },
  { sr: 15, vehicle: '32 ft SXL Container', category: 'Trailer', weight: '7.5' },
  { sr: 16, vehicle: '32 ft MXL Container', category: 'Trailer', weight: '14' },
  { sr: 17, vehicle: '32 ft HQ Container', category: 'Trailer', weight: '18' },
  { sr: 18, vehicle: '40 ft Trailer', category: 'Trailer', weight: '25' },
] as const;

export const INDIAN_STATES = [
  'Andaman Nicobar',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra Nagar Haveli',
  'Daman Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

const REGIONS = [
  'Bhopal Region',
  'Gwalior Region',
  'Indore Region',
  'Jabalpur Region',
] as const;

function getFiscalYearStart(): Date {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return new Date(year, 3, 1);
}

function getFiscalYearEnd(): Date {
  const now = new Date();
  const year = now.getMonth() >= 3 ? now.getFullYear() + 1 : now.getFullYear();
  return new Date(year, 2, 31);
}

const singleRateSchema = z.object({
  consignor_id: z.string().min(1, 'Consignor is required'),
  rate_type: z.string().min(1, 'Rate type is required'),
  from_location: z.string().optional(),
  to_location: z.string().optional(),
  region: z.string().optional(),
  rate_per_kg: z.coerce.number().min(0).optional(),
  rate_per_box: z.coerce.number().min(0).optional(),
  rate_per_package: z.coerce.number().min(0).optional(),
  effective_date: z.date({ required_error: 'Effective date is required' }),
  end_date: z.date({ required_error: 'End date is required' }),
});

export type RateFormValues = z.infer<typeof singleRateSchema>;

export interface TownRateEntry {
  town_name: string;
  rate_per_box: number;
  rate_per_bag: number;
}

export interface VehicleRateEntry {
  vehicle_type: string;
  vehicle_category: string;
  weight_guarantee: string;
  amount: number;
  from_city: string;
  to_cities: string[];
}

interface Consignor {
  id: string;
  consignor_code: string;
  consignor_name: string;
}

interface Town {
  id: string;
  town_name: string;
  pincode?: string | null;
  district?: string | null;
  region?: string | null;
}

interface RateFormProps {
  onSubmit: (data: RateFormValues) => void;
  onSubmitTownRates?: (baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>, townRates: TownRateEntry[]) => void;
  onSubmitRegionRate?: (baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>, regionRate: number) => void;
  onSubmitVehicleRates?: (baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>, vehicleRates: VehicleRateEntry[]) => void;
  onCancel?: () => void;
  initialData?: Partial<RateFormValues>;
  isSubmitting?: boolean;
  consignors: Consignor[];
  towns?: Town[];
}

export function RateForm({ onSubmit, onSubmitTownRates, onSubmitRegionRate, onSubmitVehicleRates, onCancel, initialData, isSubmitting, consignors, towns = [] }: RateFormProps) {
  const form = useForm<RateFormValues>({
    resolver: zodResolver(singleRateSchema),
    defaultValues: {
      consignor_id: initialData?.consignor_id || '',
      rate_type: initialData?.rate_type || '',
      from_location: initialData?.from_location || '',
      to_location: initialData?.to_location || '',
      region: initialData?.region || '',
      rate_per_kg: initialData?.rate_per_kg || 0,
      rate_per_box: initialData?.rate_per_box || 0,
      rate_per_package: initialData?.rate_per_package || 0,
      effective_date: initialData?.effective_date || getFiscalYearStart(),
      end_date: initialData?.end_date || getFiscalYearEnd(),
    },
  });

  const rateType = form.watch('rate_type');
  const selectedRegion = form.watch('region');

  const isTownWise = rateType === 'per_qty_town';
  const isRegionWise = rateType === 'region_wise';
  const isEditing = !!initialData?.from_location || !!initialData?.to_location;
  const showTownList = isTownWise && !isEditing && towns.length > 0;
  const showRegionTownList = isRegionWise && !isEditing && towns.length > 0;
  const showSingleTownFields = isTownWise && (isEditing || towns.length === 0);
  const showPerKmsFields = rateType === 'per_kms';
  const showVehicleTable = rateType === 'per_kms' && !isEditing;
  const showFixedFields = rateType === 'fixed_state';

  // Town rates state for bulk entry
  const [townRateBoxes, setTownRateBoxes] = useState<Record<string, string>>({});
  const [townRateBags, setTownRateBags] = useState<Record<string, string>>({});
  const [townSearch, setTownSearch] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [regionRate, setRegionRate] = useState('');
  const [vehicleAmounts, setVehicleAmounts] = useState<Record<string, string>>({});
  const [vehicleFromCity, setVehicleFromCity] = useState('');
  const [vehicleToCities, setVehicleToCities] = useState<string[]>(['', '', '', '', '']);

  useEffect(() => {
    setTownRateBoxes({});
    setTownRateBags({});
    setTownSearch('');
    setDistrictFilter('');
    setRegionRate('');
    setVehicleAmounts({});
    setVehicleFromCity('');
    setVehicleToCities(['', '', '', '', '']);
  }, [rateType, selectedRegion]);

  useEffect(() => {
    if (districtFilter === 'all') setDistrictFilter('');
  }, [districtFilter]);

  // Get unique districts for filter
  const availableDistricts = useMemo(() => {
    const sourceTowns = isRegionWise && selectedRegion
      ? towns.filter((t) => t.region === selectedRegion)
      : towns;
    const districts = [...new Set(sourceTowns.map((t) => t.district).filter(Boolean))] as string[];
    return districts.sort();
  }, [towns, isRegionWise, selectedRegion]);

  const regionTowns = isRegionWise && selectedRegion
    ? towns.filter((t) => t.region === selectedRegion)
    : [];

  const filteredTowns = (isTownWise ? towns : regionTowns).filter((t) => {
    const matchesSearch = !townSearch || 
      t.town_name.toLowerCase().includes(townSearch.toLowerCase()) ||
      (t.pincode && t.pincode.includes(townSearch)) ||
      (t.district && t.district.toLowerCase().includes(townSearch.toLowerCase()));
    const matchesDistrict = !districtFilter || t.district === districtFilter;
    return matchesSearch && matchesDistrict;
  });

  const handleFormSubmit = async (data: RateFormValues) => {
    if (showVehicleTable && onSubmitVehicleRates) {
      const toCities = vehicleToCities.filter(c => c.trim() !== '');
      const entries: VehicleRateEntry[] = [];
      VEHICLE_TYPES.forEach((v) => {
        const amt = vehicleAmounts[v.vehicle] ? parseFloat(vehicleAmounts[v.vehicle]) : 0;
        if (amt > 0) {
          entries.push({ vehicle_type: v.vehicle, vehicle_category: v.category, weight_guarantee: v.weight, amount: amt, from_city: vehicleFromCity, to_cities: toCities });
        }
      });
      if (entries.length === 0) return;
      await onSubmitVehicleRates(data, entries);
    } else if (showRegionTownList && selectedRegion && onSubmitRegionRate) {
      const rate = parseFloat(regionRate);
      if (!rate || rate <= 0) return;
      await onSubmitRegionRate(data, rate);
    } else if (showTownList && onSubmitTownRates) {
      const entries: TownRateEntry[] = [];
      const allTownNames = new Set([...Object.keys(townRateBoxes), ...Object.keys(townRateBags)]);
      allTownNames.forEach((town_name) => {
        const rateBox = townRateBoxes[town_name] ? parseFloat(townRateBoxes[town_name]) : 0;
        const rateBag = townRateBags[town_name] ? parseFloat(townRateBags[town_name]) : 0;
        if (rateBox > 0 || rateBag > 0) {
          entries.push({ town_name, rate_per_box: rateBox, rate_per_bag: rateBag });
        }
      });
      if (entries.length === 0) return;
      await onSubmitTownRates(data, entries);
    } else {
      await onSubmit(data);
    }
    if (!initialData) {
      form.reset();
    }
  };

  const ratesEnteredCount = useMemo(() => {
    const allTownNames = new Set([...Object.keys(townRateBoxes), ...Object.keys(townRateBags)]);
    let count = 0;
    allTownNames.forEach((name) => {
      const box = townRateBoxes[name] ? parseFloat(townRateBoxes[name]) : 0;
      const bag = townRateBags[name] ? parseFloat(townRateBags[name]) : 0;
      if (box > 0 || bag > 0) count++;
    });
    return count;
  }, [townRateBoxes, townRateBags]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Consignor */}
          <FormField
            control={form.control}
            name="consignor_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Consignor *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select consignor" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-background z-50 max-h-60">
                    {consignors.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.consignor_code} - {c.consignor_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Rate Type */}
          <FormField
            control={form.control}
            name="rate_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Rate Type *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select rate type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-background z-50">
                    {RATE_TYPES.map((rt) => (
                      <SelectItem key={rt.value} value={rt.value}>
                        {rt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="effective_date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Effective Date *</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className={cn('w-full pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}
                      >
                        {field.value ? format(field.value, 'dd/MM/yyyy') : 'Select date'}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="end_date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>End Date *</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className={cn('w-full pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}
                      >
                        {field.value ? format(field.value, 'dd/MM/yyyy') : 'Select date'}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* FIXED VEHICLE: From / To route selection */}
        {showVehicleTable && (
          <div className="space-y-3">
            <FormLabel>Route</FormLabel>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
              <div className="md:col-span-1 space-y-1">
                <label className="text-xs font-medium text-muted-foreground">From</label>
                <CityCombobox
                  value={vehicleFromCity}
                  onChange={setVehicleFromCity}
                  placeholder="Select city"
                />
              </div>
              <div className="md:col-span-5 space-y-1">
                <label className="text-xs font-medium text-muted-foreground">To (up to 5 stops)</label>
                <div className="grid grid-cols-5 gap-2">
                  {vehicleToCities.map((city, idx) => (
                    <CityCombobox
                      key={idx}
                      value={city}
                      onChange={(val) => {
                        const updated = [...vehicleToCities];
                        updated[idx] = val;
                        setVehicleToCities(updated);
                      }}
                      placeholder={`Stop ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FIXED VEHICLE: Vehicle rates table */}
        {showVehicleTable && (
          <div className="space-y-2">
            <FormLabel>Vehicle Rates</FormLabel>
            <ScrollArea className="h-[400px] border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-[50px] sticky top-0 bg-muted/50">Sr No</TableHead>
                    <TableHead className="sticky top-0 bg-muted/50">Vehicle Type</TableHead>
                    <TableHead className="w-[100px] sticky top-0 bg-muted/50">Category</TableHead>
                    <TableHead className="w-[120px] sticky top-0 bg-muted/50">Weight (MT)</TableHead>
                    <TableHead className="w-[150px] sticky top-0 bg-muted/50">Amount (₹)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {VEHICLE_TYPES.map((v) => (
                    <TableRow key={v.sr}>
                      <TableCell className="py-1.5 text-muted-foreground text-xs">{v.sr}</TableCell>
                      <TableCell className="py-1.5 font-medium">{v.vehicle}</TableCell>
                      <TableCell className="py-1.5 text-muted-foreground text-xs">{v.category}</TableCell>
                      <TableCell className="py-1.5 text-muted-foreground text-xs">{v.weight}</TableCell>
                      <TableCell className="py-1.5">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="h-8"
                          value={vehicleAmounts[v.vehicle] || ''}
                          onChange={(e) => setVehicleAmounts((prev) => ({ ...prev, [v.vehicle]: e.target.value }))}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        )}

        {/* Region dropdown for region-wise */}
        {isRegionWise && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="region"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Region *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || ''}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select region" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-background z-50">
                      {REGIONS.map((r) => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {selectedRegion && (
              <FormItem>
                <FormLabel>Rate for Entire Region (₹) *</FormLabel>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={regionRate}
                  onChange={(e) => setRegionRate(e.target.value)}
                />
              </FormItem>
            )}
          </div>
        )}

        {/* TOWN-WISE: Excel-like table with Rate/Box & Rate/Bag */}
        {showTownList && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <FormLabel>Destination Towns & Rates</FormLabel>
              <span className="text-xs text-muted-foreground">
                {ratesEnteredCount} rates entered
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by town, pincode..."
                  value={townSearch}
                  onChange={(e) => setTownSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={districtFilter} onValueChange={setDistrictFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by District" />
                </SelectTrigger>
                <SelectContent className="bg-background z-50 max-h-60">
                  <SelectItem value="all">All Districts</SelectItem>
                  {availableDistricts.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ScrollArea className="h-[400px] border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-[50px] sticky top-0 bg-muted/50">Sr.</TableHead>
                    <TableHead className="w-[25%] sticky top-0 bg-muted/50">City / Town</TableHead>
                    <TableHead className="w-[12%] sticky top-0 bg-muted/50">Pincode</TableHead>
                    <TableHead className="w-[15%] sticky top-0 bg-muted/50">District</TableHead>
                    <TableHead className="w-[12%] sticky top-0 bg-muted/50">Zone</TableHead>
                    <TableHead className="w-[18%] sticky top-0 bg-muted/50">Rate/Box (₹)</TableHead>
                    <TableHead className="w-[18%] sticky top-0 bg-muted/50">Rate/Bag (₹)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTowns.map((town, index) => (
                    <TableRow key={town.id}>
                      <TableCell className="py-1.5 text-muted-foreground text-xs">{index + 1}</TableCell>
                      <TableCell className="py-1.5 font-medium font-hindi">{town.town_name}</TableCell>
                      <TableCell className="py-1.5 text-muted-foreground text-xs">{town.pincode || '-'}</TableCell>
                      <TableCell className="py-1.5 text-muted-foreground text-xs">{town.district || '-'}</TableCell>
                      <TableCell className="py-1.5 text-muted-foreground text-xs">{town.region || '-'}</TableCell>
                      <TableCell className="py-1.5">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="h-8"
                          value={townRateBoxes[town.town_name] || ''}
                          onChange={(e) => setTownRateBoxes((prev) => ({ ...prev, [town.town_name]: e.target.value }))}
                        />
                      </TableCell>
                      <TableCell className="py-1.5">
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="h-8"
                          value={townRateBags[town.town_name] || ''}
                          onChange={(e) => setTownRateBags((prev) => ({ ...prev, [town.town_name]: e.target.value }))}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredTowns.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-4">
                        {townSearch || districtFilter ? 'No towns found' : 'No towns available. Please add towns first.'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        )}

        {/* REGION-WISE: Show towns list (read-only reference) */}
        {showRegionTownList && selectedRegion && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <FormLabel>Towns in {selectedRegion}</FormLabel>
              <span className="text-xs text-muted-foreground">{regionTowns.length} towns</span>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by town, pincode..."
                value={townSearch}
                onChange={(e) => setTownSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            {filteredTowns.length === 0 ? (
              <div className="border rounded-lg p-4 text-center text-sm text-muted-foreground">
                {townSearch ? 'No towns found' : `No towns assigned to ${selectedRegion}. Please assign towns to this region first.`}
              </div>
            ) : (
              <ScrollArea className="h-[300px] border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="w-[50px] sticky top-0 bg-muted/50">Sr.</TableHead>
                      <TableHead className="sticky top-0 bg-muted/50">City / Town</TableHead>
                      <TableHead className="sticky top-0 bg-muted/50">Pincode</TableHead>
                      <TableHead className="sticky top-0 bg-muted/50">Zone</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTowns.map((town, index) => (
                      <TableRow key={town.id}>
                        <TableCell className="py-1.5 text-muted-foreground text-xs">{index + 1}</TableCell>
                        <TableCell className="py-1.5 font-medium font-hindi">{town.town_name}</TableCell>
                        <TableCell className="py-1.5 text-muted-foreground text-xs">{town.pincode || '-'}</TableCell>
                        <TableCell className="py-1.5 text-muted-foreground text-xs">{town.region || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </div>
        )}

        {/* Single rate fields for non-town/region modes */}
        {!showTownList && !isRegionWise && !showVehicleTable && (
          <div className="space-y-4">
            {/* Town selection dropdowns for editing per_qty_town rates */}
            {showSingleTownFields && rateType === 'per_qty_town' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="from_location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>From Town</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select from town" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-background z-50 max-h-60">
                          {towns.map((t) => (
                            <SelectItem key={t.id} value={t.town_name}>{t.town_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="to_location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>To Town *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select to town" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-background z-50 max-h-60">
                          {towns.map((t) => (
                            <SelectItem key={t.id} value={t.town_name}>{t.town_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {showFixedFields && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="to_location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ''}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select state" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-background z-50 max-h-60">
                          {INDIAN_STATES.map((state) => (
                            <SelectItem key={state} value={state}>{state}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {showFixedFields ? (
                <FormField
                  control={form.control}
                  name="rate_per_kg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rate per Kg (₹)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          value={field.value === 0 ? '' : field.value}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              {showFixedFields ? (
                <FormField
                  control={form.control}
                  name="rate_per_box"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rate per Box (₹)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          value={field.value === 0 ? '' : field.value}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              {showFixedFields ? (
                <FormField
                  control={form.control}
                  name="rate_per_package"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rate per Bag (₹)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          value={field.value === 0 ? '' : field.value}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              {(showSingleTownFields && rateType === 'per_qty_town') ? (
                <>
                  <FormField
                    control={form.control}
                    name="rate_per_box"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rate per Box (₹)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            {...field}
                            value={field.value === 0 ? '' : field.value}
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="rate_per_kg"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rate per Bag (₹)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="0.00"
                            {...field}
                            value={field.value === 0 ? '' : field.value}
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              ) : null}
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-4">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? 'Saving...'
              : initialData
              ? 'Update Rate'
              : showVehicleTable
              ? 'Save Vehicle Rates'
              : showTownList
              ? 'Save Town Rates'
              : showRegionTownList
              ? 'Save Region Rate'
              : 'Add Rate'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
