import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format, addDays } from 'date-fns';
import { CalendarIcon, Upload, Trash2, FileImage, Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const deliverySchema = z.object({
  lr_id: z.string().min(1, 'Please select an LR'),
  delivery_date: z.date({ required_error: 'Delivery date is required' }),
  delivered_qty: z.number().min(0, 'Quantity must be 0 or more'),
  receiver_name: z.string().max(100).optional(),
  status: z.enum(['pending', 'delivered', 'partial', 'not_delivered']),
});

type DeliveryFormData = z.infer<typeof deliverySchema>;

interface LROption {
  id: string;
  lr_number: string;
  lr_date: string;
  consignee_name: string;
  total_packages: number | null;
}

interface DeliveryFormProps {
  onSuccess?: () => void;
  editData?: any;
}

export function DeliveryForm({ onSuccess, editData }: DeliveryFormProps) {
  const { selectedCompany, user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [lrs, setLrs] = useState<LROption[]>([]);
  const [selectedLR, setSelectedLR] = useState<LROption | null>(null);
  const [podFiles, setPodFiles] = useState<File[]>([]);
  const [existingPods, setExistingPods] = useState<any[]>([]);
  const [uploadingPod, setUploadingPod] = useState(false);
  const [targetDeliveryDate, setTargetDeliveryDate] = useState<string | null>(null);
  
  // Search filter for LR selection
  const [lrSearchQuery, setLrSearchQuery] = useState('');

  const form = useForm<DeliveryFormData>({
    resolver: zodResolver(deliverySchema),
    defaultValues: {
      lr_id: editData?.lr_id || '',
      delivery_date: editData?.delivery_date ? new Date(editData.delivery_date) : new Date(),
      delivered_qty: editData?.delivered_qty || 0,
      receiver_name: editData?.receiver_name || '',
      status: editData?.status || 'pending',
    },
  });

  // Fetch LRs that are pending delivery
  useEffect(() => {
    async function fetchLRs() {
      if (!selectedCompany) return;

      const { data, error } = await supabase
        .from('lrs')
        .select(`
          id,
          lr_number,
          lr_date,
          total_packages,
          consignee:consignees(consignee_name)
        `)
        .eq('company_id', selectedCompany.id)
        .eq('is_cancelled', false)
        .in('delivery_status', ['pending', 'partial'])
        .order('lr_date', { ascending: false });

      if (!error && data) {
        setLrs(data.map((lr: any) => ({
          id: lr.id,
          lr_number: lr.lr_number,
          lr_date: lr.lr_date,
          consignee_name: lr.consignee?.consignee_name || 'N/A',
          total_packages: lr.total_packages,
        })));
      }
    }

    fetchLRs();
  }, [selectedCompany]);

  // Filter LRs based on search only
  const filteredLRs = React.useMemo(() => {
    if (!lrSearchQuery.trim()) return lrs;
    const query = lrSearchQuery.toLowerCase();
    return lrs.filter(lr =>
      lr.lr_number.toLowerCase().includes(query) ||
      lr.consignee_name.toLowerCase().includes(query)
    );
  }, [lrs, lrSearchQuery]);

  // Watch for LR selection changes
  const watchedLrId = form.watch('lr_id');
  useEffect(() => {
    const lr = lrs.find(l => l.id === watchedLrId);
    setSelectedLR(lr || null);
    if (lr) {
      form.setValue('delivered_qty', lr.total_packages || 0);
      fetchExistingPods(lr.id);
      // Fetch target delivery date from TAT master
      fetchTargetDeliveryDate(lr);
    } else {
      setTargetDeliveryDate(null);
    }
  }, [watchedLrId, lrs]);

  const fetchTargetDeliveryDate = async (lr: LROption) => {
    if (!selectedCompany) return;
    try {
      // Fetch full LR data to get consignor_id, to_town_id, load_type
      const { data: fullLr } = await supabase
        .from('lrs')
        .select('consignor_id, to_town_id, load_type, lr_date')
        .eq('id', lr.id)
        .single();
      
      if (!fullLr) { setTargetDeliveryDate(null); return; }

      // Find matching TAT record
      const { data: tatRecords } = await supabase
        .from('tat_master' as any)
        .select('target_days')
        .eq('company_id', selectedCompany.id);

      if (!tatRecords || tatRecords.length === 0) { setTargetDeliveryDate(null); return; }

      // Find best match
      let bestMatch: any = null;
      for (const tat of tatRecords as any[]) {
        const consignorMatch = !tat.consignor_id || tat.consignor_id === fullLr.consignor_id;
        const townMatch = !tat.to_town_id || tat.to_town_id === fullLr.to_town_id;
        const loadMatch = !tat.load_type || tat.load_type === fullLr.load_type;
        if (consignorMatch && townMatch && loadMatch) { bestMatch = tat; break; }
      }

      if (bestMatch) {
        const targetDate = addDays(new Date(fullLr.lr_date), bestMatch.target_days);
        setTargetDeliveryDate(format(targetDate, 'dd/MM/yyyy'));
      } else {
        setTargetDeliveryDate(null);
      }
    } catch {
      setTargetDeliveryDate(null);
    }
  };

  const fetchExistingPods = async (lrId: string) => {
    const { data } = await supabase
      .from('pod_uploads')
      .select('*')
      .eq('lr_id', lrId);
    
    if (data) {
      setExistingPods(data);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const isValidType = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type);
      const isValidSize = file.size <= 5 * 1024 * 1024; // 5MB max
      return isValidType && isValidSize;
    });

    if (validFiles.length !== files.length) {
      toast({
        title: 'Invalid files',
        description: 'Only JPG, PNG, WebP, and PDF files under 5MB are allowed.',
        variant: 'destructive',
      });
    }

    setPodFiles(prev => [...prev, ...validFiles]);
  };

  const removePodFile = (index: number) => {
    setPodFiles(prev => prev.filter((_, i) => i !== index));
  };

  const deleteExistingPod = async (podId: string, filePath: string) => {
    try {
      // Delete from storage
      await supabase.storage.from('pod-uploads').remove([filePath]);
      
      // Delete from database
      await supabase.from('pod_uploads').delete().eq('id', podId);
      
      setExistingPods(prev => prev.filter(p => p.id !== podId));
      
      toast({
        title: 'POD Deleted',
        description: 'The POD file has been removed.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete POD file.',
        variant: 'destructive',
      });
    }
  };

  const uploadPodFiles = async (lrId: string) => {
    const uploadedPods = [];

    for (const file of podFiles) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${lrId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('pod-uploads')
        .upload(fileName, file);

      if (uploadError) {
        console.error('Upload error:', uploadError);
        continue;
      }

      uploadedPods.push({
        lr_id: lrId,
        file_path: fileName,
        file_name: file.name,
        file_type: file.type,
        uploaded_by: user?.id,
      });
    }

    if (uploadedPods.length > 0) {
      await supabase.from('pod_uploads').insert(uploadedPods);
    }

    return uploadedPods.length;
  };

  const onSubmit = async (data: DeliveryFormData) => {
    if (!user) return;

    setLoading(true);
    setUploadingPod(true);

    try {
      // Determine final status based on delivered quantity
      let finalStatus = data.status;
      if (selectedLR?.total_packages && data.delivered_qty > 0) {
        if (data.delivered_qty >= selectedLR.total_packages) {
          finalStatus = 'delivered';
        } else if (data.delivered_qty > 0) {
          finalStatus = 'partial';
        }
      }

      // Check for existing delivery record
      const { data: existingDelivery } = await supabase
        .from('deliveries')
        .select('id')
        .eq('lr_id', data.lr_id)
        .single();

      const deliveryData = {
        lr_id: data.lr_id,
        delivery_date: format(data.delivery_date, 'yyyy-MM-dd'),
        delivered_qty: data.delivered_qty,
        receiver_name: data.receiver_name,
        status: finalStatus,
        updated_by: user.id,
      };

      if (existingDelivery) {
        // Update existing delivery
        await supabase
          .from('deliveries')
          .update(deliveryData)
          .eq('id', existingDelivery.id);
      } else {
        // Create new delivery
        await supabase.from('deliveries').insert(deliveryData);
      }

      // Update LR delivery status
      await supabase
        .from('lrs')
        .update({ delivery_status: finalStatus })
        .eq('id', data.lr_id);

      // Upload POD files if any
      let uploadedCount = 0;
      if (podFiles.length > 0) {
        uploadedCount = await uploadPodFiles(data.lr_id);
      }

      toast({
        title: 'Success',
        description: `Delivery updated successfully${uploadedCount > 0 ? ` with ${uploadedCount} POD file(s)` : ''}.`,
      });

      form.reset();
      setPodFiles([]);
      setExistingPods([]);
      setSelectedLR(null);
      onSuccess?.();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save delivery.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setUploadingPod(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Search Filter */}
        <div className="relative max-w-xs">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={lrSearchQuery}
            onChange={(e) => setLrSearchQuery(e.target.value)}
            placeholder="Search LR by number or consignee..."
            className="pl-8"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* LR Selection */}
          <FormField
            control={form.control}
            name="lr_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Select LR *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an LR..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {filteredLRs.length === 0 ? (
                      <div className="p-2 text-sm text-muted-foreground text-center">
                        No pending LRs found
                      </div>
                    ) : (
                      filteredLRs.map((lr) => (
                        <SelectItem key={lr.id} value={lr.id}>
                          {lr.lr_number} - {lr.consignee_name} ({format(new Date(lr.lr_date), 'dd/MM')})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Target Delivery Date - read-only */}
          {targetDeliveryDate && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Target Delivery Date</Label>
              <Input
                value={targetDeliveryDate}
                readOnly
                tabIndex={-1}
                className="bg-muted cursor-default"
              />
            </div>
          )}

          {/* Delivery Date */}
          <FormField
            control={form.control}
            name="delivery_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Delivery Date *</FormLabel>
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
                      disabled={(date) => date > new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Delivered Quantity */}
          <FormField
            control={form.control}
            name="delivered_qty"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Delivered Quantity *
                  {selectedLR?.total_packages && (
                    <span className="text-muted-foreground ml-2">
                      (Total: {selectedLR.total_packages})
                    </span>
                  )}
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    {...field}
                    onChange={(e) => field.onChange(Number(e.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Receiver Name */}
          <FormField
            control={form.control}
            name="receiver_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Receiver Name</FormLabel>
                <FormControl>
                  <Input placeholder="Name of person who received (optional)" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Delivery Status */}
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Delivery Status *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="partial">Partial Delivery</SelectItem>
                    <SelectItem value="not_delivered">Not Delivered</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* POD Upload Section */}
        <div className="border rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-semibold">POD Upload (Proof of Delivery)</Label>
          </div>

          {/* Existing PODs */}
          {existingPods.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Existing POD Files:</Label>
              <div className="flex flex-wrap gap-2">
                {existingPods.map((pod) => (
                  <div
                    key={pod.id}
                    className="flex items-center gap-2 bg-muted px-3 py-2 rounded-md"
                  >
                    <FileImage className="h-4 w-4 text-primary" />
                    <span className="text-sm truncate max-w-[150px]">{pod.file_name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                      onClick={() => deleteExistingPod(pod.id, pod.file_path)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New POD Files */}
          <div>
            <div className="flex items-center gap-4">
              <Label
                htmlFor="pod-upload"
                className="flex items-center gap-2 px-4 py-2 border border-dashed rounded-lg cursor-pointer hover:bg-muted transition-colors"
              >
                <Upload className="h-4 w-4" />
                <span className="text-sm">Click to upload POD</span>
              </Label>
              <input
                id="pod-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                multiple
                onChange={handleFileChange}
                className="hidden"
                disabled={!selectedLR}
              />
              <span className="text-xs text-muted-foreground">
                JPG, PNG, WebP, PDF (max 5MB each)
              </span>
            </div>

            {podFiles.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {podFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 bg-primary/10 px-3 py-2 rounded-md"
                  >
                    <FileImage className="h-4 w-4 text-primary" />
                    <span className="text-sm truncate max-w-[150px]">{file.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => removePodFile(index)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              form.reset();
              setPodFiles([]);
              setExistingPods([]);
              setSelectedLR(null);
            }}
          >
            Clear
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {uploadingPod ? 'Uploading...' : 'Saving...'}
              </>
            ) : (
              'Save Delivery'
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
