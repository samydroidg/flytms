import React, { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DateInput } from '@/components/ui/date-input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { SearchablePartySelect } from './SearchablePartySelect';
import { SearchableVendorSelect } from './SearchableVendorSelect';
import { QuickAddPartyDialog } from './QuickAddPartyDialog';
import { ConsignorFormData } from '@/components/masters/ConsignorForm';
import { ConsigneeFormData } from '@/components/masters/ConsigneeForm';

const packageTypes = ['Box', 'Bag', 'Bucket', 'Drum', 'Other'] as const;

const otherChargesTypes = ['Hammali', 'LR Charges'] as const;

const lrFormSchema = z.object({
  lr_number: z.string().min(1, 'LR Number is required'),
  lr_date: z.date({ required_error: 'LR Date is required' }),
  lr_type: z.enum(['to_pay', 'paid', 'tbb'], { required_error: 'Rate Type is required' }),
  rate_basis: z.enum(['per_kg', 'per_box', 'fixed']).optional(),
  consignor_id: z.string().min(1, 'Consignor is required'),
  consignee_id: z.string().min(1, 'Consignee is required'),
  destination: z.string().optional(),
  product_id: z.string().optional(),
  material_description: z.string().optional(),
  rate: z.coerce.number().min(0).optional(),
  quantity: z.coerce.number().min(0, 'Quantity must be positive').default(0),
  package_type: z.string().default('Box'),
  custom_package_type: z.string().optional(),
  weight: z.coerce.number().min(0, 'Weight must be positive').default(0),
  amount: z.coerce.number().min(0).optional(),
  other_charges_type: z.string().optional(),
  other_charges: z.coerce.number().min(0).optional(),
  invoice_no: z.string().optional(),
  private_marka: z.string().optional(),
  invoice_amount: z.coerce.number().min(0).optional(),
  eway_bill_no: z.string().optional(),
  remarks: z.string().optional(),
  load_type: z.string().optional(),
  vendor_id: z.string().optional(),
  local_carting_agent_id: z.string().optional(),
  vehicle_number: z.string().optional(),
});

export type LRFormValues = z.infer<typeof lrFormSchema>;

interface Consignor {
  id: string;
  consignor_name: string;
  consignor_code: string;
  city?: string | null;
  address?: string | null;
  gst_no?: string | null;
  mobile?: string | null;
  name_hi?: string | null;
}

interface Consignee {
  id: string;
  consignee_name: string;
  consignee_code: string;
  city?: string | null;
  address?: string | null;
  gst_no?: string | null;
  mobile?: string | null;
  name_hi?: string | null;
}

interface Product {
  id: string;
  product_name: string;
}

interface Rate {
  id: string;
  product_id: string;
  rate_per_kg: number | null;
  rate_per_box: number | null;
  rate_per_package: number | null;
}

interface Vendor {
  id: string;
  vendor_name: string;
  vendor_code: string;
  vendor_type: string | null;
}

interface LREntryFormProps {
  consignors: Consignor[];
  consignees: Consignee[];
  products: Product[];
  rates: Rate[];
  vendors?: Vendor[];
  isSkyTransport?: boolean;
  onSubmit: (data: LRFormValues) => void;
  isSubmitting: boolean;
  initialData?: Partial<LRFormValues>;
  onAddConsignor?: (data: ConsignorFormData) => Promise<string | null>;
  onAddConsignee?: (data: ConsigneeFormData) => Promise<string | null>;
  generatedLRNumber?: string;
  onRegenerateLRNumber?: () => void;
}

// LR number is now generated from database, not randomly

export function LREntryForm({
  consignors,
  consignees,
  products,
  rates,
  vendors = [],
  isSkyTransport = false,
  onSubmit,
  isSubmitting,
  initialData,
  onAddConsignor,
  onAddConsignee,
  generatedLRNumber,
  onRegenerateLRNumber,
}: LREntryFormProps) {
  const [selectedProduct, setSelectedProduct] = useState<string | undefined>(initialData?.product_id);
  
  // Quick add dialog states
  const [showAddConsignorDialog, setShowAddConsignorDialog] = useState(false);
  const [showAddConsigneeDialog, setShowAddConsigneeDialog] = useState(false);
  const [pendingConsignorName, setPendingConsignorName] = useState('');
  const [pendingConsigneeName, setPendingConsigneeName] = useState('');
  const [isAddingConsignor, setIsAddingConsignor] = useState(false);
  const [isAddingConsignee, setIsAddingConsignee] = useState(false);
  
  const form = useForm<LRFormValues>({
    resolver: zodResolver(lrFormSchema),
    defaultValues: {
      lr_number: initialData?.lr_number || generatedLRNumber || '',
      lr_date: initialData?.lr_date || new Date(),
      lr_type: initialData?.lr_type || 'to_pay',
      rate_basis: initialData?.rate_basis || 'per_kg',
      consignor_id: initialData?.consignor_id || '',
      consignee_id: initialData?.consignee_id || '',
      destination: initialData?.destination || '',
      product_id: initialData?.product_id || '',
      material_description: initialData?.material_description || '',
      rate: initialData?.rate || 0,
      quantity: initialData?.quantity || 0,
      package_type: initialData?.package_type || 'Box',
      custom_package_type: initialData?.custom_package_type || '',
      weight: initialData?.weight || 0,
      amount: initialData?.amount || 0,
      other_charges_type: initialData?.other_charges_type || '',
      other_charges: initialData?.other_charges || 0,
      invoice_no: initialData?.invoice_no || '',
      private_marka: initialData?.private_marka || '',
      invoice_amount: initialData?.invoice_amount || 0,
      eway_bill_no: initialData?.eway_bill_no || '',
      remarks: initialData?.remarks || '',
      load_type: initialData?.load_type || '',
      vendor_id: initialData?.vendor_id || '',
      local_carting_agent_id: initialData?.local_carting_agent_id || '',
      vehicle_number: initialData?.vehicle_number || '',
    },
  });

  // Update LR number when generatedLRNumber changes (for new LRs)
  useEffect(() => {
    if (generatedLRNumber && !initialData?.lr_number) {
      form.setValue('lr_number', generatedLRNumber);
    }
  }, [generatedLRNumber, initialData?.lr_number, form]);

  const lrType = form.watch('lr_type');
  const rateBasis = form.watch('rate_basis');
  const quantity = form.watch('quantity');
  const weight = form.watch('weight');
  const rate = form.watch('rate');
  const consignorId = form.watch('consignor_id');
  const consigneeId = form.watch('consignee_id');
  const packageType = form.watch('package_type');
  const loadType = form.watch('load_type');

  // Filter vendors based on load type for Sky Transport
  const filteredVendors = useMemo(() => {
    if (!isSkyTransport || !loadType) return vendors;
    return vendors.filter(v => v.vendor_type === loadType || v.vendor_type === 'Both');
  }, [vendors, isSkyTransport, loadType]);

  // Get Local Carting vendors for Local Carting Agent dropdown
  const cartingAgentVendors = useMemo(() => {
    return vendors.filter(v => v.vendor_type === 'Local Carting');
  }, [vendors]);

  // Get selected consignor for From display
  const selectedConsignor = useMemo(() => {
    return consignors.find(c => c.id === consignorId);
  }, [consignors, consignorId]);

  // Get selected consignee for To display
  const selectedConsignee = useMemo(() => {
    return consignees.find(c => c.id === consigneeId);
  }, [consignees, consigneeId]);

  // Auto-fill destination when consignee is selected
  useEffect(() => {
    if (selectedConsignee?.city && !form.getValues('destination')) {
      form.setValue('destination', selectedConsignee.city);
    }
  }, [selectedConsignee, form]);

  // Auto-fill rate from Rate Master when TBB is selected
  useEffect(() => {
    if (lrType === 'tbb' && selectedProduct) {
      const productRate = rates.find(r => r.product_id === selectedProduct);
      if (productRate) {
        let rateValue = 0;
        if (rateBasis === 'per_kg' && productRate.rate_per_kg) {
          rateValue = productRate.rate_per_kg;
        } else if (rateBasis === 'per_box' && productRate.rate_per_box) {
          rateValue = productRate.rate_per_box;
        } else if (rateBasis === 'fixed' && productRate.rate_per_package) {
          rateValue = productRate.rate_per_package;
        }
        form.setValue('rate', rateValue);
      }
    }
  }, [selectedProduct, lrType, rateBasis, rates, form]);

  // Calculate amount based on rate basis
  useEffect(() => {
    if (rateBasis === 'fixed') {
      // For fixed, user enters amount manually - don't auto-calculate
      return;
    }
    
    let calculatedAmount = 0;
    if (rateBasis === 'per_kg') {
      calculatedAmount = (rate || 0) * (weight || 0);
    } else if (rateBasis === 'per_box') {
      calculatedAmount = (rate || 0) * (quantity || 0);
    }
    
    form.setValue('amount', calculatedAmount);
  }, [rateBasis, rate, quantity, weight, form]);


  const handleProductChange = (productId: string) => {
    setSelectedProduct(productId);
    form.setValue('product_id', productId);
    
    const product = products.find(p => p.id === productId);
    if (product) {
      form.setValue('material_description', product.product_name);
    }
  };

  // Handle adding new consignor
  const handleAddConsignorRequest = (name: string) => {
    setPendingConsignorName(name);
    setShowAddConsignorDialog(true);
  };

  const handleAddConsignorSubmit = async (data: ConsignorFormData) => {
    if (!onAddConsignor) return;
    
    setIsAddingConsignor(true);
    try {
      const newId = await onAddConsignor(data);
      if (newId) {
        form.setValue('consignor_id', newId);
      }
    } finally {
      setIsAddingConsignor(false);
      setShowAddConsignorDialog(false);
    }
  };

  // Handle adding new consignee
  const handleAddConsigneeRequest = (name: string) => {
    setPendingConsigneeName(name);
    setShowAddConsigneeDialog(true);
  };

  const handleAddConsigneeSubmit = async (data: ConsigneeFormData) => {
    if (!onAddConsignee) return;
    
    setIsAddingConsignee(true);
    try {
      const newId = await onAddConsignee(data);
      if (newId) {
        form.setValue('consignee_id', newId);
      }
    } finally {
      setIsAddingConsignee(false);
      setShowAddConsigneeDialog(false);
    }
  };

  // Map consignors and consignees for searchable select
  const consignorParties = consignors.map(c => ({
    id: c.id,
    code: c.consignor_code,
    name: c.consignor_name,
    name_hi: c.name_hi,
    type: 'consignor' as const,
  }));

  const consigneeParties = consignees.map(c => ({
    id: c.id,
    code: c.consignee_code,
    name: c.consignee_name,
    name_hi: c.name_hi,
    type: 'consignee' as const,
  }));

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(async (data) => {
          // Sky Transport validation
          if (isSkyTransport) {
            if (!data.load_type) {
              form.setError('load_type', { message: 'Load Type is required for Sky Transport' });
              return;
            }
            if (data.load_type === 'PTL' && !data.local_carting_agent_id) {
              form.setError('local_carting_agent_id', { message: 'Local Carting Agent is required for PTL' });
              return;
            }
          }
          await onSubmit(data);
          if (!initialData) {
            form.reset({
              lr_number: '',
              lr_date: new Date(),
              lr_type: 'to_pay',
              rate_basis: 'per_kg',
              consignor_id: '',
              consignee_id: '',
              destination: '',
              product_id: '',
              material_description: '',
              rate: 0,
              quantity: 0,
              package_type: 'Box',
              custom_package_type: '',
              weight: 0,
              amount: 0,
              other_charges_type: '',
              other_charges: 0,
              invoice_no: '',
              private_marka: '',
              invoice_amount: 0,
              eway_bill_no: '',
              remarks: '',
              load_type: '',
              vendor_id: '',
              local_carting_agent_id: '',
            });
            setSelectedProduct(undefined);
            onRegenerateLRNumber?.();
          }
        })} className="space-y-6">
          {/* LR Details Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="lr_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LR Number *</FormLabel>
                  <FormControl>
                    <Input {...field} readOnly className="bg-muted" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="lr_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LR Date *</FormLabel>
                  <FormControl>
                    <DateInput
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="DD/MM/YYYY"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="lr_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LR Type *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="to_pay">To Pay</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="tbb">TBB (To Be Billed)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Sky Transport: Load Type, Vendor, Local Carting Agent */}
          {isSkyTransport && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg bg-blue-50/50 dark:bg-blue-950/20">
              <FormField
                control={form.control}
                name="load_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Load Type *</FormLabel>
                    <Select onValueChange={(val) => {
                      field.onChange(val);
                      // Reset vendor and carting agent when load type changes
                      form.setValue('vendor_id', '');
                      form.setValue('local_carting_agent_id', '');
                    }} value={field.value || ''}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select load type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="FTL">FTL (Full Truck Load)</SelectItem>
                        <SelectItem value="PTL">PTL (Part Truck Load)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {loadType === 'PTL' && (
                <FormField
                  control={form.control}
                  name="local_carting_agent_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Local Carting Agent *</FormLabel>
                      <FormControl>
                        <SearchableVendorSelect
                          vendors={cartingAgentVendors}
                          value={field.value || ''}
                          onValueChange={field.onChange}
                          placeholder="Search carting agent..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="vendor_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vendor {loadType ? `(${loadType} only)` : ''}</FormLabel>
                    <FormControl>
                      <SearchableVendorSelect
                        vendors={filteredVendors}
                        value={field.value || ''}
                        onValueChange={field.onChange}
                        placeholder={loadType ? `Search ${loadType} vendor...` : 'Select load type first'}
                        disabled={!loadType}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vehicle_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vehicle Number</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. MH12AB1234" className="uppercase" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {loadType === 'FTL' && (
                <div className="flex items-end">
                  <p className="text-xs text-muted-foreground p-2 bg-muted rounded">
                    Local Carting Agent not required for FTL
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Consignor / Consignee Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="consignor_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Consignor * <span className="text-xs text-muted-foreground">(From)</span></FormLabel>
                  <FormControl>
                    <SearchablePartySelect
                      parties={consignorParties}
                      value={field.value}
                      onValueChange={field.onChange}
                      placeholder="Type to search consignor..."
                      emptyMessage="No consignors found"
                      partyType="consignor"
                      onAddNew={handleAddConsignorRequest}
                    />
                  </FormControl>
                  <FormMessage />
                  {/* Show From city after selection */}
                  {selectedConsignor && (
                    <div className="text-xs mt-1 p-2 bg-muted/50 rounded border">
                      <div className="font-semibold text-primary">From: {selectedConsignor.city || '-'}</div>
                      {selectedConsignor.address && <div className="text-muted-foreground">{selectedConsignor.address}</div>}
                    </div>
                  )}
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="consignee_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Consignee * <span className="text-xs text-muted-foreground">(To)</span></FormLabel>
                  <FormControl>
                    <SearchablePartySelect
                      parties={consigneeParties}
                      value={field.value}
                      onValueChange={field.onChange}
                      placeholder="Type to search consignee..."
                      emptyMessage="No consignees found"
                      partyType="consignee"
                      onAddNew={handleAddConsigneeRequest}
                    />
                  </FormControl>
                  <FormMessage />
                  {/* Show To city after selection */}
                  {selectedConsignee && (
                    <div className="text-xs mt-1 p-2 bg-muted/50 rounded border">
                      <div className="font-semibold text-primary">To: {selectedConsignee.city || '-'}</div>
                      {selectedConsignee.address && <div className="text-muted-foreground">{selectedConsignee.address}</div>}
                      <div className="text-muted-foreground font-hindi">{selectedConsignee.consignee_name}</div>
                    </div>
                  )}
                </FormItem>
              )}
            />
          </div>

          {/* From-To Display and Destination Field */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 bg-muted/30 rounded-lg border">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">Route:</span>
              <span className="text-sm">
                {selectedConsignor?.city || '___'} → {selectedConsignee?.city || '___'}
              </span>
            </div>
            <FormField
              control={form.control}
              name="destination"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <div className="flex items-center gap-2">
                    <FormLabel className="whitespace-nowrap">Destination</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="Enter destination (auto-filled from consignee city)"
                        list="destination-suggestions"
                      />
                    </FormControl>
                    <datalist id="destination-suggestions">
                      {consignees
                        .map(c => c.city)
                        .filter((city, index, self) => city && self.indexOf(city) === index)
                        .map(city => (
                          <option key={city} value={city || ''} />
                        ))
                      }
                    </datalist>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Rate Basis Selection - hidden for TBB as rates come from Rate Master */}
          {lrType !== 'tbb' && (
          <div className="p-4 border rounded-lg bg-muted/30">
            <FormField
              control={form.control}
              name="rate_basis"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">Rate Basis *</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="flex flex-wrap gap-6 mt-2"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="per_kg" id="per_kg" />
                        <Label htmlFor="per_kg" className="cursor-pointer">Per Kg</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="per_box" id="per_box" />
                        <Label htmlFor="per_box" className="cursor-pointer">Per Qty</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="fixed" id="fixed" />
                        <Label htmlFor="fixed" className="cursor-pointer">Fixed</Label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          )}

          {/* Product & Rate Section */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {lrType === 'tbb' && (
              <FormField
                control={form.control}
                name="product_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product</FormLabel>
                    <Select onValueChange={handleProductChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.product_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="material_description"
              render={({ field }) => (
                <FormItem className={lrType === 'tbb' ? '' : 'md:col-span-2'}>
                  <FormLabel>Product Description</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Enter description" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="rate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Rate {lrType === 'tbb' ? '(from Master)' : `(${rateBasis === 'per_kg' ? '/Kg' : rateBasis === 'per_box' ? '/Qty' : 'Fixed'})`}
                  </FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="number" 
                      step="0.01"
                      readOnly={lrType === 'tbb'} 
                      tabIndex={lrType === 'tbb' ? -1 : undefined}
                      className={cn(
                        lrType === 'tbb' ? 'bg-muted' : '', 
                        '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
                      )}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <FormLabel>Quantity</FormLabel>
              <div className="flex gap-2">
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0"
                          placeholder="0"
                          value={field.value === 0 ? '' : field.value}
                          onChange={(e) => {
                            const val = e.target.value;
                            field.onChange(val === '' ? 0 : Number(val));
                          }}
                          onBlur={field.onBlur}
                          name={field.name}
                          ref={field.ref}
                          className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="package_type"
                  render={({ field: pkgField }) => (
                    <FormItem>
                      <Select onValueChange={pkgField.onChange} value={pkgField.value}>
                        <FormControl>
                          <SelectTrigger className="w-28">
                            <SelectValue placeholder="Type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {packageTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>
              {packageType === 'Other' && (
                <FormField
                  control={form.control}
                  name="custom_package_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="Enter package type..." 
                          className="text-sm"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <FormField
              control={form.control}
              name="weight"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Weight (Kg)</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="number" 
                      step="0.01" 
                      min="0" 
                      className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Freight Amount (₹)</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="number" 
                      step="0.01"
                      min="0"
                      readOnly={rateBasis !== 'fixed' || lrType === 'tbb'}
                      tabIndex={lrType === 'tbb' ? -1 : undefined}
                      className={cn(
                        (rateBasis !== 'fixed' || lrType === 'tbb') ? 'bg-muted' : '',
                        '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
                      )}
                    />
                  </FormControl>
                  <FormMessage />
                  {rateBasis !== 'fixed' && (
                    <p className="text-xs text-muted-foreground">
                      Auto-calculated: Rate × {rateBasis === 'per_kg' ? 'Weight' : 'Quantity'}
                    </p>
                  )}
                </FormItem>
              )}
            />
          </div>

          {/* Other Charges Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 bg-muted/30 rounded-lg border">
            <FormField
              control={form.control}
              name="other_charges_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Other Charges Type</FormLabel>
                  <Select 
                    onValueChange={(val) => field.onChange(val === '_none' ? '' : val)} 
                    value={field.value || '_none'}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="_none">None</SelectItem>
                      {otherChargesTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                      {...field} 
                      type="number" 
                      step="0.01"
                      min="0"
                      placeholder="0"
                      value={field.value === 0 ? '' : field.value}
                      onChange={(e) => {
                        const val = e.target.value;
                        field.onChange(val === '' ? 0 : Number(val));
                      }}
                      className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-end">
              <div className="p-2 bg-primary/10 rounded border w-full">
                <p className="text-xs text-muted-foreground">Grand Total</p>
                <p className="text-lg font-bold text-primary">
                  ₹{(parseFloat(String(form.watch('amount') || 0)) + parseFloat(String(form.watch('other_charges') || 0))).toFixed(2)}
                </p>
              </div>
            </div>
          </div>

          {/* Invoice Details Section */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <FormField
              control={form.control}
              name="private_marka"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Private Marka</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Enter private marka" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="invoice_no"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Invoice No.</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Enter invoice no." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="invoice_amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Invoice Amount</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" min="0" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="eway_bill_no"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>E-Way Bill No.</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Enter e-way bill no." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Remarks Section */}
          <FormField
            control={form.control}
            name="remarks"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Remarks (Special Handling)</FormLabel>
                <FormControl>
                  <Textarea 
                    {...field} 
                    placeholder="Enter any special handling instructions or remarks..."
                    rows={3}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Submit Button */}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => form.reset()}>
              Reset
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save LR'}
            </Button>
          </div>
        </form>
      </Form>

      {/* Quick Add Consignor Dialog */}
      <QuickAddPartyDialog
        open={showAddConsignorDialog}
        onOpenChange={setShowAddConsignorDialog}
        partyType="consignor"
        initialName={pendingConsignorName}
        onSubmit={handleAddConsignorSubmit}
        isLoading={isAddingConsignor}
      />

      {/* Quick Add Consignee Dialog */}
      <QuickAddPartyDialog
        open={showAddConsigneeDialog}
        onOpenChange={setShowAddConsigneeDialog}
        partyType="consignee"
        initialName={pendingConsigneeName}
        onSubmit={handleAddConsigneeSubmit}
        isLoading={isAddingConsignee}
      />
    </>
  );
}
