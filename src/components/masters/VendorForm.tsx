import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { validateGSTFormat } from '@/hooks/useGSTLookup';

const vendorFormSchema = z.object({
  vendor_name: z.string().min(1, 'Vendor name is required').max(200),
  vendor_type: z.string().optional().or(z.literal('')),
  address_line_1: z.string().max(200).optional().or(z.literal('')),
  address_line_2: z.string().max(200).optional().or(z.literal('')),
  address_line_3: z.string().max(200).optional().or(z.literal('')),
  city: z.string().max(100).optional().or(z.literal('')),
  pincode: z.string().max(10).optional().or(z.literal('')),
  state: z.string().max(100).optional().or(z.literal('')),
  contact_name: z.string().max(100).optional().or(z.literal('')),
  mobile: z.string().max(15).optional().or(z.literal('')),
  contact_name_2: z.string().max(100).optional().or(z.literal('')),
  mobile_2: z.string().max(15).optional().or(z.literal('')),
  pan_no: z.string().max(10).optional().or(z.literal('')),
  gst_no: z.string().max(15).optional().or(z.literal('')),
  bank_name: z.string().max(100).optional().or(z.literal('')),
  bank_account_no: z.string().max(30).optional().or(z.literal('')),
  bank_ifsc: z.string().max(11).optional().or(z.literal('')),
  bank_branch: z.string().max(100).optional().or(z.literal('')),
  vehicle_number: z.string().max(20).optional().or(z.literal('')),
  vehicle_type: z.string().max(50).optional().or(z.literal('')),
  is_active: z.boolean().optional(),
}).refine((data) => {
  if (data.vendor_type === 'Local Carting') {
    return !!data.vehicle_number && data.vehicle_number.trim().length > 0;
  }
  return true;
}, {
  message: 'Vehicle number is required for Local Carting vendors',
  path: ['vehicle_number'],
});

export type VendorFormValues = z.infer<typeof vendorFormSchema>;

interface VendorFormProps {
  onSubmit: (values: VendorFormValues) => void;
  isSubmitting: boolean;
  initialData?: any;
}

export function VendorForm({ onSubmit, isSubmitting, initialData }: VendorFormProps) {
  const form = useForm<VendorFormValues>({
    resolver: zodResolver(vendorFormSchema),
    defaultValues: {
      vendor_name: initialData?.vendor_name || '',
      vendor_type: initialData?.vendor_type || '',
      address_line_1: initialData?.address_line_1 || '',
      address_line_2: initialData?.address_line_2 || '',
      address_line_3: initialData?.address_line_3 || '',
      city: initialData?.city || '',
      pincode: initialData?.pincode || '',
      state: initialData?.state || '',
      contact_name: initialData?.contact_name || '',
      mobile: initialData?.mobile || '',
      contact_name_2: initialData?.contact_name_2 || '',
      mobile_2: initialData?.mobile_2 || '',
      pan_no: initialData?.pan_no || '',
      gst_no: initialData?.gst_no || '',
      bank_name: initialData?.bank_name || '',
      bank_account_no: initialData?.bank_account_no || '',
      bank_ifsc: initialData?.bank_ifsc || '',
      bank_branch: initialData?.bank_branch || '',
      vehicle_number: initialData?.vehicle_number || '',
      vehicle_type: initialData?.vehicle_type || '',
      is_active: initialData?.is_active ?? true,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(async (data) => { await onSubmit(data); if (!initialData) { form.reset({ vendor_name: '', vendor_type: '', address_line_1: '', address_line_2: '', address_line_3: '', city: '', pincode: '', state: '', contact_name: '', mobile: '', contact_name_2: '', mobile_2: '', pan_no: '', gst_no: '', bank_name: '', bank_account_no: '', bank_ifsc: '', bank_branch: '', vehicle_number: '', vehicle_type: '', is_active: true }); } })} className="space-y-6">
        {/* Basic Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="vendor_name" render={({ field }) => (
            <FormItem>
              <FormLabel>Vendor Name *</FormLabel>
              <FormControl><Input {...field} placeholder="Enter vendor name" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="vendor_type" render={({ field }) => (
            <FormItem>
              <FormLabel>Vendor Type</FormLabel>
              <Select onValueChange={field.onChange} value={field.value || ''}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vendor type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="FTL">FTL (Full Truck Load)</SelectItem>
                  <SelectItem value="PTL">PTL (Part Truck Load)</SelectItem>
                  <SelectItem value="Both">Both (FTL & PTL)</SelectItem>
                  <SelectItem value="Local Carting">Local Carting</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* Vehicle Number & Type - shown only for Local Carting */}
        {form.watch('vendor_type') === 'Local Carting' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={form.control} name="vehicle_number" render={({ field }) => (
              <FormItem>
                <FormLabel>Vehicle Number *</FormLabel>
                <FormControl><Input {...field} placeholder="e.g. MH12AB1234" className="uppercase" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="vehicle_type" render={({ field }) => (
              <FormItem>
                <FormLabel>Vehicle Type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value || ''}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select vehicle type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Tata Ace">Tata Ace</SelectItem>
                    <SelectItem value="Pickup">Pickup</SelectItem>
                    <SelectItem value="Tempo">Tempo</SelectItem>
                    <SelectItem value="Mini Truck">Mini Truck</SelectItem>
                    <SelectItem value="14ft">14ft</SelectItem>
                    <SelectItem value="17ft">17ft</SelectItem>
                    <SelectItem value="19ft">19ft</SelectItem>
                    <SelectItem value="22ft">22ft</SelectItem>
                    <SelectItem value="32ft SXL">32ft SXL</SelectItem>
                    <SelectItem value="32ft MXL">32ft MXL</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        )}

        {/* Address */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Address</h3>
          <div className="grid grid-cols-1 gap-3">
            <FormField control={form.control} name="address_line_1" render={({ field }) => (
              <FormItem>
                <FormControl><Input {...field} placeholder="Address Line 1" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="address_line_2" render={({ field }) => (
              <FormItem>
                <FormControl><Input {...field} placeholder="Address Line 2" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="address_line_3" render={({ field }) => (
              <FormItem>
                <FormControl><Input {...field} placeholder="Address Line 3" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField control={form.control} name="city" render={({ field }) => (
              <FormItem>
                <FormLabel>City</FormLabel>
                <FormControl><Input {...field} placeholder="City" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="pincode" render={({ field }) => (
              <FormItem>
                <FormLabel>Pincode</FormLabel>
                <FormControl><Input {...field} placeholder="Pincode" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="state" render={({ field }) => (
              <FormItem>
                <FormLabel>State</FormLabel>
                <FormControl><Input {...field} placeholder="State" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        {/* Contact 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="contact_name" render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Name</FormLabel>
              <FormControl><Input {...field} placeholder="Contact person" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="mobile" render={({ field }) => (
            <FormItem>
              <FormLabel>Mobile No.</FormLabel>
              <FormControl><Input {...field} placeholder="Mobile number" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* Contact 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="contact_name_2" render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Name 2</FormLabel>
              <FormControl><Input {...field} placeholder="Second contact" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="mobile_2" render={({ field }) => (
            <FormItem>
              <FormLabel>Mobile No. 2</FormLabel>
              <FormControl><Input {...field} placeholder="Second mobile" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* Tax Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="pan_no" render={({ field }) => (
            <FormItem>
              <FormLabel>PAN Card No.</FormLabel>
              <FormControl><Input {...field} placeholder="ABCDE1234F" className="uppercase" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="gst_no" render={({ field }) => (
            <FormItem>
              <FormLabel>GSTN No.</FormLabel>
              <FormControl><Input {...field} placeholder="22AAAAA0000A1Z5" className="uppercase" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* Bank Details */}
        <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
          <h3 className="font-medium">Bank Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={form.control} name="bank_name" render={({ field }) => (
              <FormItem>
                <FormLabel>Bank Name</FormLabel>
                <FormControl><Input {...field} placeholder="Bank name" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="bank_account_no" render={({ field }) => (
              <FormItem>
                <FormLabel>Account No.</FormLabel>
                <FormControl><Input {...field} placeholder="Account number" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="bank_ifsc" render={({ field }) => (
              <FormItem>
                <FormLabel>IFSC Code</FormLabel>
                <FormControl><Input {...field} placeholder="IFSC code" className="uppercase" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="bank_branch" render={({ field }) => (
              <FormItem>
                <FormLabel>Branch</FormLabel>
                <FormControl><Input {...field} placeholder="Branch name" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        {/* Status */}
        {initialData && (
          <FormField control={form.control} name="is_active" render={({ field }) => (
            <FormItem className="flex items-center gap-3">
              <FormLabel>Active</FormLabel>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )} />
        )}

        <div className="flex justify-end gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : initialData ? 'Update Vendor' : 'Create Vendor'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
