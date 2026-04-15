import React, { useState, useEffect, useMemo } from 'react';
import { format, startOfDay, endOfDay, isBefore, isAfter } from 'date-fns';
import { CalendarIcon, X, Search, Loader2, CheckSquare, Upload, FileImage, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface PendingLR {
  id: string;
  lr_number: string;
  lr_date: string;
  consignee_name: string;
  total_packages: number | null;
  delivery_status: string | null;
}

interface BulkDeliveryFormProps {
  onSuccess?: () => void;
}

export function BulkDeliveryForm({ onSuccess }: BulkDeliveryFormProps) {
  const { selectedCompany, user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lrs, setLrs] = useState<PendingLR[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [deliveryDate, setDeliveryDate] = useState<Date>(new Date());
  const [receiverName, setReceiverName] = useState('');
  const [podFiles, setPodFiles] = useState<Map<string, File[]>>(new Map());
  const [bulkPodFiles, setBulkPodFiles] = useState<File[]>([]);

  useEffect(() => {
    async function fetchLRs() {
      if (!selectedCompany) return;
      setLoading(true);

      const { data, error } = await supabase
        .from('lrs')
        .select(`
          id,
          lr_number,
          lr_date,
          total_packages,
          delivery_status,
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
          delivery_status: lr.delivery_status,
        })));
      }
      setLoading(false);
    }

    fetchLRs();
  }, [selectedCompany]);

  const isDateRangeSet = !!(fromDate && toDate);

  const filteredLRs = useMemo(() => {
    if (!isDateRangeSet) return [];

    let filtered = lrs;

    filtered = filtered.filter(lr => {
      const lrDate = new Date(lr.lr_date);
      return !isBefore(lrDate, startOfDay(fromDate!)) && !isAfter(lrDate, endOfDay(toDate!));
    });

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(lr =>
        lr.lr_number.toLowerCase().includes(query) ||
        lr.consignee_name.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [lrs, fromDate, toDate, searchQuery, isDateRangeSet]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredLRs.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredLRs.map(lr => lr.id)));
    }
  };

  const handlePodFileChange = (lrId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const isValidType = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type);
      const isValidSize = file.size <= 5 * 1024 * 1024;
      return isValidType && isValidSize;
    });
    if (validFiles.length !== files.length) {
      toast({ title: 'Invalid files', description: 'Only JPG, PNG, WebP, PDF under 5MB allowed.', variant: 'destructive' });
    }
    setPodFiles(prev => {
      const next = new Map(prev);
      next.set(lrId, [...(next.get(lrId) || []), ...validFiles]);
      return next;
    });
  };

  const handleBulkPodChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const isValidType = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type);
      const isValidSize = file.size <= 5 * 1024 * 1024;
      return isValidType && isValidSize;
    });
    if (validFiles.length !== files.length) {
      toast({ title: 'Invalid files', description: 'Only JPG, PNG, WebP, PDF under 5MB allowed.', variant: 'destructive' });
    }
    setBulkPodFiles(prev => [...prev, ...validFiles]);
  };

  const removePodFile = (lrId: string, index: number) => {
    setPodFiles(prev => {
      const next = new Map(prev);
      const files = next.get(lrId) || [];
      next.set(lrId, files.filter((_, i) => i !== index));
      return next;
    });
  };

  const removeBulkPodFile = (index: number) => {
    setBulkPodFiles(prev => prev.filter((_, i) => i !== index));
  };

  const uploadPodFiles = async (lrId: string, files: File[]) => {
    const uploadedPods = [];
    for (const file of files) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${lrId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('pod-uploads').upload(fileName, file);
      if (uploadError) { console.error('Upload error:', uploadError); continue; }
      uploadedPods.push({ lr_id: lrId, file_path: fileName, file_name: file.name, file_type: file.type, uploaded_by: user?.id });
    }
    if (uploadedPods.length > 0) {
      await supabase.from('pod_uploads').insert(uploadedPods);
    }
    return uploadedPods.length;
  };

  const handleBulkDeliver = async () => {
    if (selectedIds.size === 0 || !user) return;

    setSubmitting(true);
    try {
      const deliveryDateStr = format(deliveryDate, 'yyyy-MM-dd');
      const selectedLRs = filteredLRs.filter(lr => selectedIds.has(lr.id));
      let totalPodCount = 0;

      for (const lr of selectedLRs) {
        // Check for existing delivery
        const { data: existing } = await supabase
          .from('deliveries')
          .select('id')
          .eq('lr_id', lr.id)
          .single();

        const deliveryData = {
          lr_id: lr.id,
          delivery_date: deliveryDateStr,
          delivered_qty: lr.total_packages || 0,
          receiver_name: receiverName || null,
          status: 'delivered' as const,
          updated_by: user.id,
        };

        if (existing) {
          await supabase.from('deliveries').update(deliveryData).eq('id', existing.id);
        } else {
          await supabase.from('deliveries').insert(deliveryData);
        }

        // Update LR delivery status
        await supabase.from('lrs').update({ delivery_status: 'delivered' }).eq('id', lr.id);

        // Upload per-LR POD files
        const lrPodFiles = podFiles.get(lr.id) || [];
        // Combine with bulk PODs (shared across all selected LRs)
        const allFiles = [...lrPodFiles, ...bulkPodFiles];
        if (allFiles.length > 0) {
          totalPodCount += await uploadPodFiles(lr.id, allFiles);
        }
      }

      toast({
        title: 'Bulk Delivery Updated',
        description: `${selectedLRs.length} LR(s) marked as delivered${totalPodCount > 0 ? ` with ${totalPodCount} POD file(s)` : ''}.`,
      });

      // Remove delivered LRs from list
      setLrs(prev => prev.filter(lr => !selectedIds.has(lr.id)));
      setSelectedIds(new Set());
      setReceiverName('');
      setPodFiles(new Map());
      setBulkPodFiles([]);
      onSuccess?.();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update deliveries.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Date Range Filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 border rounded-lg p-4 bg-muted/30">
        <span className="text-sm font-medium">LR Date Range:</span>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <span className="text-sm text-muted-foreground">From:</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="w-[120px] justify-start text-left font-normal h-8">
                  <CalendarIcon className="mr-1 h-3 w-3" />
                  {fromDate ? format(fromDate, 'dd/MM/yy') : 'Select'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={fromDate}
                  onSelect={setFromDate}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
            {fromDate && (
              <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setFromDate(undefined)}>
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
          <div className="flex items-center gap-1">
            <span className="text-sm text-muted-foreground">To:</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="w-[120px] justify-start text-left font-normal h-8">
                  <CalendarIcon className="mr-1 h-3 w-3" />
                  {toDate ? format(toDate, 'dd/MM/yy') : 'Select'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={toDate}
                  onSelect={setToDate}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
            {toDate && (
              <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => setToDate(undefined)}>
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search LR..."
              className="pl-7 h-8 w-[150px]"
            />
          </div>
        </div>
        <span className="text-xs text-muted-foreground ml-auto">
          {isDateRangeSet ? `${filteredLRs.length} pending LRs` : 'Select date range'}
        </span>
      </div>

      {/* Delivery Settings */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-end gap-4 border rounded-lg p-4 bg-primary/5">
          <div className="space-y-1">
            <span className="text-sm font-medium">Delivery Date</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="w-[140px] justify-start text-left font-normal">
                  <CalendarIcon className="mr-1 h-3 w-3" />
                  {format(deliveryDate, 'dd/MM/yyyy')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={deliveryDate}
                  onSelect={(d) => d && setDeliveryDate(d)}
                  disabled={(date) => date > new Date()}
                  initialFocus
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="space-y-1">
            <span className="text-sm font-medium">Receiver Name (optional)</span>
            <Input
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              placeholder="Receiver name"
              className="h-9 w-[200px]"
            />
          </div>
          <Button
            onClick={handleBulkDeliver}
            disabled={submitting}
            className="gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <CheckSquare className="h-4 w-4" />
                Mark {selectedIds.size} LR(s) Delivered
              </>
            )}
          </Button>
        </div>
      )}

      {/* Bulk POD Upload Section */}
      {selectedIds.size > 0 && (
        <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
          <Label className="text-sm font-semibold flex items-center gap-2">
            <Upload className="h-4 w-4" />
            POD Upload (applies to all selected LRs)
          </Label>
          <div className="flex items-center gap-4">
            <Label
              htmlFor="bulk-pod-upload"
              className="flex items-center gap-2 px-4 py-2 border border-dashed rounded-lg cursor-pointer hover:bg-muted transition-colors text-sm"
            >
              <Upload className="h-4 w-4" />
              Upload POD for all
            </Label>
            <input
              id="bulk-pod-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              multiple
              onChange={handleBulkPodChange}
              className="hidden"
            />
            <span className="text-xs text-muted-foreground">JPG, PNG, WebP, PDF (max 5MB each)</span>
          </div>
          {bulkPodFiles.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {bulkPodFiles.map((file, index) => (
                <div key={index} className="flex items-center gap-2 bg-primary/10 px-3 py-1.5 rounded-md text-sm">
                  <FileImage className="h-3 w-3 text-primary" />
                  <span className="truncate max-w-[120px]">{file.name}</span>
                  <Button type="button" variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => removeBulkPodFile(index)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LR Table */}
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !isDateRangeSet ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          Select a date range to view pending LRs
        </div>
      ) : filteredLRs.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          No pending LRs found in selected date range
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={selectedIds.size === filteredLRs.length && filteredLRs.length > 0}
                    onCheckedChange={toggleSelectAll}
                  />
                </TableHead>
                <TableHead>LR No.</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Consignee</TableHead>
                <TableHead className="text-right">Packages</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLRs.map((lr) => (
                <TableRow
                  key={lr.id}
                  className={cn(selectedIds.has(lr.id) && 'bg-primary/5')}
                >
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.has(lr.id)}
                      onCheckedChange={() => toggleSelect(lr.id)}
                    />
                  </TableCell>
                  <TableCell className="font-mono font-medium">{lr.lr_number}</TableCell>
                  <TableCell>{format(new Date(lr.lr_date), 'dd/MM/yyyy')}</TableCell>
                  <TableCell>{lr.consignee_name}</TableCell>
                  <TableCell className="text-right">{lr.total_packages ?? '-'}</TableCell>
                  <TableCell>
                    <span className="text-xs capitalize text-muted-foreground">{lr.delivery_status}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
