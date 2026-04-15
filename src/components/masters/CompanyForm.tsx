import React, { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { usePincodeLookup } from '@/hooks/usePincodeLookup';
import { validateGSTFormat, validateCINFormat } from '@/hooks/useGSTLookup';
import { Loader2, Search, Upload, X, QrCode } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const companySchema = z.object({
  company_name: z.string().min(1, 'Company name is required').max(100),
  gst_no: z.string().optional().refine((val) => !val || validateGSTFormat(val), {
    message: 'Invalid GST format (e.g., 22AAAAA0000A1Z5)',
  }),
  cin_no: z.string().optional().refine((val) => !val || validateCINFormat(val), {
    message: 'Invalid CIN format (e.g., L12345MH1234PLC123456)',
  }),
  address_line_1: z.string().min(1, 'Address is required').max(200),
  address_line_2: z.string().max(200).optional(),
  address_line_3: z.string().max(200).optional(),
  pincode: z.string().min(6, 'Pincode must be 6 digits').max(6).regex(/^\d{6}$/, 'Invalid pincode'),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  contact_person: z.string().min(1, 'Contact person is required').max(100),
  mobile: z.string().min(10, 'Mobile must be 10 digits').max(10).regex(/^\d{10}$/, 'Invalid mobile'),
  mobile_2: z.string().max(10).regex(/^\d{0,10}$/, 'Invalid mobile').optional().or(z.literal('')),
  mobile_3: z.string().max(10).regex(/^\d{0,10}$/, 'Invalid mobile').optional().or(z.literal('')),
  email: z.string().email('Invalid email').max(100).optional().or(z.literal('')),
  product_type: z.string().max(100).optional(),
  is_active: z.boolean().default(true),
  // Bank details
  bank_name: z.string().max(100).optional().or(z.literal('')),
  bank_account_no: z.string().max(20).optional().or(z.literal('')),
  bank_ifsc: z.string().max(11).regex(/^[A-Z]{4}0[A-Z0-9]{6}$|^$/, 'Invalid IFSC format').optional().or(z.literal('')),
  bank_branch: z.string().max(100).optional().or(z.literal('')),
  upi_id: z.string().max(100).optional().or(z.literal('')),
  upi_qr_path: z.string().optional(),
});

export type CompanyFormData = z.infer<typeof companySchema>;

interface CompanyFormProps {
  initialData?: Partial<CompanyFormData>;
  onSubmit: (data: CompanyFormData) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
}

export function CompanyForm({ initialData, onSubmit, isLoading, submitLabel = 'Save Company' }: CompanyFormProps) {
  const { lookupPincode, loading: pincodeLoading } = usePincodeLookup();
  const [gstValidated, setGstValidated] = useState(false);
  const [uploadingQR, setUploadingQR] = useState(false);
  const [qrPreview, setQrPreview] = useState<string | null>(initialData?.upi_qr_path || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CompanyFormData>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      is_active: true,
      ...initialData,
    },
  });

  const pincode = watch('pincode');
  const gstNo = watch('gst_no');
  const upiQrPath = watch('upi_qr_path');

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
      setGstValidated(true);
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
    } else {
      setGstValidated(false);
    }
  };

  const handleQRUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size should be less than 2MB');
      return;
    }

    setUploadingQR(true);
    try {
      const fileName = `upi-qr-${Date.now()}-${file.name}`;
      const filePath = `company-assets/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars') // Using public avatars bucket for company assets
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setValue('upi_qr_path', publicUrl);
      setQrPreview(publicUrl);
      toast.success('QR code uploaded successfully');
    } catch (error: any) {
      console.error('Error uploading QR:', error);
      toast.error('Failed to upload QR code');
    } finally {
      setUploadingQR(false);
    }
  };

  const handleRemoveQR = () => {
    setValue('upi_qr_path', '');
    setQrPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <form onSubmit={handleSubmit(async (data) => { await onSubmit(data); if (!initialData) { reset({ is_active: true }); setQrPreview(null); } })} className="space-y-6">
      {/* Company Details Section */}
      <div className="form-section">
        <h3 className="form-section-title">Company Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="company_name">Company Name *</Label>
            <Input
              id="company_name"
              {...register('company_name')}
              placeholder="Enter company name"
              className={errors.company_name ? 'border-destructive' : ''}
            />
            {errors.company_name && (
              <p className="text-xs text-destructive">{errors.company_name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="gst_no">GST Number</Label>
            <div className="flex gap-2">
              <Input
                id="gst_no"
                {...register('gst_no')}
                placeholder="22AAAAA0000A1Z5"
                className={`uppercase ${errors.gst_no ? 'border-destructive' : gstValidated ? 'border-success' : ''}`}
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

          <div className="space-y-2">
            <Label htmlFor="cin_no">CIN Number</Label>
            <Input
              id="cin_no"
              {...register('cin_no')}
              placeholder="L12345MH1234PLC123456"
              className={`uppercase ${errors.cin_no ? 'border-destructive' : ''}`}
              maxLength={21}
            />
            {errors.cin_no && (
              <p className="text-xs text-destructive">{errors.cin_no.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="product_type">Product Type</Label>
            <Input
              id="product_type"
              {...register('product_type')}
              placeholder="e.g., General Cargo"
            />
          </div>
        </div>
      </div>

      {/* Address Section */}
      <div className="form-section">
        <h3 className="form-section-title">Address Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="address_line_1">Address Line 1 *</Label>
            <Input
              id="address_line_1"
              {...register('address_line_1')}
              placeholder="Building, Street"
              className={errors.address_line_1 ? 'border-destructive' : ''}
            />
            {errors.address_line_1 && (
              <p className="text-xs text-destructive">{errors.address_line_1.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="address_line_2">Address Line 2</Label>
            <Input
              id="address_line_2"
              {...register('address_line_2')}
              placeholder="Area, Locality"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address_line_3">Address Line 3</Label>
            <Input
              id="address_line_3"
              {...register('address_line_3')}
              placeholder="Landmark"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pincode">Pincode *</Label>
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
        </div>
      </div>

      {/* Contact Section */}
      <div className="form-section">
        <h3 className="form-section-title">Contact Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="contact_person">Contact Person *</Label>
            <Input
              id="contact_person"
              {...register('contact_person')}
              placeholder="Full name"
              className={errors.contact_person ? 'border-destructive' : ''}
            />
            {errors.contact_person && (
              <p className="text-xs text-destructive">{errors.contact_person.message}</p>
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

          <div className="space-y-2">
            <Label htmlFor="mobile">Mobile 1 *</Label>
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
            <Label htmlFor="mobile_2">Mobile 2</Label>
            <Input
              id="mobile_2"
              {...register('mobile_2')}
              placeholder="10-digit mobile (optional)"
              maxLength={10}
              className={errors.mobile_2 ? 'border-destructive' : ''}
            />
            {errors.mobile_2 && (
              <p className="text-xs text-destructive">{errors.mobile_2.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="mobile_3">Mobile 3</Label>
            <Input
              id="mobile_3"
              {...register('mobile_3')}
              placeholder="10-digit mobile (optional)"
              maxLength={10}
              className={errors.mobile_3 ? 'border-destructive' : ''}
            />
            {errors.mobile_3 && (
              <p className="text-xs text-destructive">{errors.mobile_3.message}</p>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="is_active"
            {...register('is_active')}
            defaultChecked={initialData?.is_active !== false}
            onCheckedChange={(checked) => setValue('is_active', !!checked)}
          />
          <Label htmlFor="is_active" className="font-normal">
            Active Company
          </Label>
        </div>
      </div>

      {/* Bank Details Section */}
      <div className="form-section">
        <h3 className="form-section-title">Bank & Payment Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="bank_name">Bank Name</Label>
            <Input
              id="bank_name"
              {...register('bank_name')}
              placeholder="e.g., State Bank of India"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bank_account_no">Account Number</Label>
            <Input
              id="bank_account_no"
              {...register('bank_account_no')}
              placeholder="Bank account number"
              maxLength={20}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bank_ifsc">IFSC Code</Label>
            <Input
              id="bank_ifsc"
              {...register('bank_ifsc')}
              placeholder="e.g., SBIN0001234"
              className={`uppercase ${errors.bank_ifsc ? 'border-destructive' : ''}`}
              maxLength={11}
            />
            {errors.bank_ifsc && (
              <p className="text-xs text-destructive">{errors.bank_ifsc.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="bank_branch">Branch Name</Label>
            <Input
              id="bank_branch"
              {...register('bank_branch')}
              placeholder="Branch name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="upi_id">UPI ID</Label>
            <Input
              id="upi_id"
              {...register('upi_id')}
              placeholder="e.g., company@upi"
            />
          </div>

          <div className="space-y-2">
            <Label>UPI QR Code</Label>
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleQRUpload}
                  className="hidden"
                  id="upi_qr_upload"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingQR}
                  className="w-full"
                >
                  {uploadingQR ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload QR Code
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground mt-1">
                  Max 2MB, Image files only
                </p>
              </div>
              {qrPreview && (
                <div className="relative">
                  <img
                    src={qrPreview}
                    alt="UPI QR Code"
                    className="w-20 h-20 object-contain border rounded-md"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6"
                    onClick={handleRemoveQR}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {!qrPreview && (
                <div className="w-20 h-20 border-2 border-dashed rounded-md flex items-center justify-center">
                  <QrCode className="h-8 w-8 text-muted-foreground" />
                </div>
              )}
            </div>
          </div>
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
