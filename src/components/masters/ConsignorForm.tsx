import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { usePincodeLookup } from '@/hooks/usePincodeLookup';
import { validateGSTFormat } from '@/hooks/useGSTLookup';
import { Loader2, Search, Plus, Minus, Languages } from 'lucide-react';
import { useTransliterate } from '@/hooks/useTransliterate';

const consignorSchema = z.object({
  consignor_name: z.string().min(1, 'Consignor name is required').max(100),
  name_hi: z.string().optional(),
  gst_no: z.string().optional().refine((val) => !val || validateGSTFormat(val), {
    message: 'Invalid GST format (e.g., 22AAAAA0000A1Z5)',
  }),
  contact_name: z.string().max(100).optional(),
  mobile: z.string().max(10).regex(/^\d{0,10}$/, 'Invalid mobile').optional().or(z.literal('')),
  email: z.string().email('Invalid email').max(100).optional().or(z.literal('')),
  contact_name_2: z.string().max(100).optional(),
  mobile_2: z.string().max(10).regex(/^\d{0,10}$/, 'Invalid mobile').optional().or(z.literal('')),
  email_2: z.string().email('Invalid email').max(100).optional().or(z.literal('')),
  contact_name_3: z.string().max(100).optional(),
  mobile_3: z.string().max(10).regex(/^\d{0,10}$/, 'Invalid mobile').optional().or(z.literal('')),
  email_3: z.string().email('Invalid email').max(100).optional().or(z.literal('')),
  address: z.string().max(500).optional(),
  pincode: z.string().max(6).regex(/^\d{0,6}$/, 'Invalid pincode').optional().or(z.literal('')),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  is_active: z.boolean().default(true),
  also_add_as_consignee: z.boolean().default(true),
});

export type ConsignorFormData = z.infer<typeof consignorSchema>;

interface ConsignorFormProps {
  initialData?: Partial<ConsignorFormData>;
  onSubmit: (data: ConsignorFormData) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
  showAlsoAddAsConsignee?: boolean;
}

export function ConsignorForm({ initialData, onSubmit, isLoading, submitLabel = 'Save Consignor', showAlsoAddAsConsignee = true }: ConsignorFormProps) {
  const { lookupPincode, loading: pincodeLoading } = usePincodeLookup();
  const { transliterate, loading: transliterateLoading } = useTransliterate();
  
  // Determine initial contact count based on existing data
  const getInitialContactCount = () => {
    if (initialData?.contact_name_3 || initialData?.mobile_3 || initialData?.email_3) return 3;
    if (initialData?.contact_name_2 || initialData?.mobile_2 || initialData?.email_2) return 2;
    return 1;
  };
  const [contactCount, setContactCount] = useState(getInitialContactCount());

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ConsignorFormData>({
    resolver: zodResolver(consignorSchema),
    defaultValues: {
      is_active: true,
      also_add_as_consignee: true,
      ...initialData,
    },
  });

  const pincode = watch('pincode');
  const gstNo = watch('gst_no');

  const handlePincodeLookup = async () => {
    if (pincode?.length === 6) {
      const data = await lookupPincode(pincode);
      if (data) {
        setValue('city', data.city);
        setValue('state', data.state);
      }
    }
  };

  const handleGSTValidation = () => {
    if (gstNo && validateGSTFormat(gstNo)) {
      const stateCode = gstNo.substring(0, 2);
      const stateMap: Record<string, string> = {
        '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab',
        '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana',
        '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
        '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh',
        '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram',
        '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam',
        '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha',
        '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
        '25': 'Daman & Diu', '26': 'Dadra & Nagar Haveli', '27': 'Maharashtra',
        '28': 'Andhra Pradesh', '29': 'Karnataka', '30': 'Goa',
        '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu',
        '34': 'Puducherry', '35': 'Andaman & Nicobar', '36': 'Telangana',
        '37': 'Andhra Pradesh (New)', '38': 'Ladakh',
      };
      if (stateMap[stateCode]) {
        setValue('state', stateMap[stateCode]);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(async (data) => { await onSubmit(data); if (!initialData) { reset({ is_active: true, also_add_as_consignee: true }); setContactCount(1); } })} className="space-y-6">
      {/* Consignor Details Section */}
      <div className="form-section">
        <h3 className="form-section-title">Consignor Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="consignor_name">Consignor Name *</Label>
            <Input
              id="consignor_name"
              {...register('consignor_name')}
              placeholder="Enter consignor name"
              className={errors.consignor_name ? 'border-destructive' : ''}
            />
            {errors.consignor_name && (
              <p className="text-xs text-destructive">{errors.consignor_name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="name_hi">Hindi Name (हिंदी नाम)</Label>
            <div className="flex gap-2">
              <Input
                id="name_hi"
                {...register('name_hi')}
                placeholder="जैसे: राम ट्रेडर्स"
                className="font-hindi flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                title="Auto-convert English name to Hindi"
                disabled={transliterateLoading}
                onClick={async () => {
                  const engName = (watch('consignor_name') || '').trim();
                  if (!engName) return;
                  const [result] = await transliterate([engName]);
                  if (result) setValue('name_hi', result);
                }}
              >
                {transliterateLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Click <Languages className="inline h-3 w-3" /> to auto-convert English name to Hindi</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="gst_no">GST Number</Label>
            <div className="flex gap-2">
              <Input
                id="gst_no"
                {...register('gst_no')}
                placeholder="22AAAAA0000A1Z5"
                className={`uppercase ${errors.gst_no ? 'border-destructive' : ''}`}
                maxLength={15}
              />
              <Button type="button" variant="outline" size="icon" onClick={handleGSTValidation}>
                <Search className="h-4 w-4" />
              </Button>
            </div>
            {errors.gst_no && (
              <p className="text-xs text-destructive">{errors.gst_no.message}</p>
            )}
          </div>
        </div>
      </div>

      {/* Contact Section */}
      <div className="form-section">
        <div className="flex items-center justify-between mb-4">
          <h3 className="form-section-title mb-0">Contact Details</h3>
          <div className="flex gap-2">
            {contactCount < 3 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setContactCount(prev => Math.min(prev + 1, 3))}
              >
                <Plus className="h-4 w-4 mr-1" /> Add Contact
              </Button>
            )}
            {contactCount > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setContactCount(prev => Math.max(prev - 1, 1))}
              >
                <Minus className="h-4 w-4 mr-1" /> Remove
              </Button>
            )}
          </div>
        </div>

        {/* Contact 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 border rounded-lg mb-4">
          <div className="md:col-span-3 text-sm font-medium text-muted-foreground">Contact Person 1 (Primary)</div>
          <div className="space-y-2">
            <Label htmlFor="contact_name">Name</Label>
            <Input
              id="contact_name"
              {...register('contact_name')}
              placeholder="Full name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mobile">Mobile</Label>
            <Input
              id="mobile"
              {...register('mobile')}
              placeholder="10-digit mobile"
              maxLength={10}
              className={errors.mobile ? 'border-destructive' : ''}
            />
            {errors.mobile && (
              <p className="text-xs text-destructive">{errors.mobile.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              {...register('email')}
              placeholder="email@example.com"
              className={errors.email ? 'border-destructive' : ''}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>
        </div>

        {/* Contact 2 */}
        {contactCount >= 2 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 border rounded-lg mb-4">
            <div className="md:col-span-3 text-sm font-medium text-muted-foreground">Contact Person 2</div>
            <div className="space-y-2">
              <Label htmlFor="contact_name_2">Name</Label>
              <Input
                id="contact_name_2"
                {...register('contact_name_2')}
                placeholder="Full name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mobile_2">Mobile</Label>
              <Input
                id="mobile_2"
                {...register('mobile_2')}
                placeholder="10-digit mobile"
                maxLength={10}
                className={errors.mobile_2 ? 'border-destructive' : ''}
              />
              {errors.mobile_2 && (
                <p className="text-xs text-destructive">{errors.mobile_2.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email_2">Email</Label>
              <Input
                id="email_2"
                type="email"
                {...register('email_2')}
                placeholder="email@example.com"
                className={errors.email_2 ? 'border-destructive' : ''}
              />
              {errors.email_2 && (
                <p className="text-xs text-destructive">{errors.email_2.message}</p>
              )}
            </div>
          </div>
        )}

        {/* Contact 3 */}
        {contactCount >= 3 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 border rounded-lg mb-4">
            <div className="md:col-span-3 text-sm font-medium text-muted-foreground">Contact Person 3</div>
            <div className="space-y-2">
              <Label htmlFor="contact_name_3">Name</Label>
              <Input
                id="contact_name_3"
                {...register('contact_name_3')}
                placeholder="Full name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mobile_3">Mobile</Label>
              <Input
                id="mobile_3"
                {...register('mobile_3')}
                placeholder="10-digit mobile"
                maxLength={10}
                className={errors.mobile_3 ? 'border-destructive' : ''}
              />
              {errors.mobile_3 && (
                <p className="text-xs text-destructive">{errors.mobile_3.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email_3">Email</Label>
              <Input
                id="email_3"
                type="email"
                {...register('email_3')}
                placeholder="email@example.com"
                className={errors.email_3 ? 'border-destructive' : ''}
              />
              {errors.email_3 && (
                <p className="text-xs text-destructive">{errors.email_3.message}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Address Section */}
      <div className="form-section">
        <h3 className="form-section-title">Address Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              {...register('address')}
              placeholder="Full address"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pincode">Pincode</Label>
            <div className="flex gap-2">
              <Input
                id="pincode"
                {...register('pincode')}
                placeholder="6-digit pincode"
                maxLength={6}
                className={errors.pincode ? 'border-destructive' : ''}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handlePincodeLookup}
                disabled={pincodeLoading}
              >
                {pincodeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>
            {errors.pincode && (
              <p className="text-xs text-destructive">{errors.pincode.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="city">City</Label>
            <Input id="city" {...register('city')} placeholder="City" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="state">State</Label>
            <Input id="state" {...register('state')} placeholder="State" />
          </div>

          <div className="flex items-center space-x-2 pt-6">
            <Checkbox
              id="is_active"
              defaultChecked={initialData?.is_active !== false}
              onCheckedChange={(checked) => setValue('is_active', !!checked)}
            />
            <Label htmlFor="is_active" className="font-normal">
              Active Consignor
            </Label>
          </div>

          {showAlsoAddAsConsignee && (
            <div className="flex items-center space-x-2 pt-2">
              <Checkbox
                id="also_add_as_consignee"
                defaultChecked={initialData?.also_add_as_consignee !== false}
                onCheckedChange={(checked) => setValue('also_add_as_consignee', !!checked)}
              />
              <Label htmlFor="also_add_as_consignee" className="font-normal text-primary">
                Also add as Consignee
              </Label>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
