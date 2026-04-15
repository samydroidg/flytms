import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Search, Upload, FileImage, Trash2, Loader2, CheckCircle } from 'lucide-react';

interface LRResult {
  id: string;
  lr_number: string;
  consignee_name: string;
  delivery_status: string;
  total_packages: number | null;
}

export function StandalonePodUpload({ onSuccess }: { onSuccess?: () => void }) {
  const { selectedCompany, user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [selectedLR, setSelectedLR] = useState<LRResult | null>(null);
  const [podFiles, setPodFiles] = useState<File[]>([]);
  const [existingPods, setExistingPods] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const searchLR = async () => {
    if (!searchQuery.trim() || !selectedCompany?.id) return;
    setSearching(true);
    setSelectedLR(null);
    setExistingPods([]);
    setPodFiles([]);
    setUploaded(false);

    const { data, error } = await supabase
      .from('lrs')
      .select(`
        id, lr_number, delivery_status, total_packages,
        consignee:consignees(consignee_name)
      `)
      .eq('company_id', selectedCompany.id)
      .eq('is_cancelled', false)
      .ilike('lr_number', `%${searchQuery.trim()}%`)
      .limit(1)
      .single();

    if (error || !data) {
      toast({ title: 'Not Found', description: 'No LR found with this number.', variant: 'destructive' });
    } else {
      const lr: LRResult = {
        id: data.id,
        lr_number: data.lr_number,
        consignee_name: (data as any).consignee?.consignee_name || 'N/A',
        delivery_status: data.delivery_status || 'pending',
        total_packages: data.total_packages,
      };
      setSelectedLR(lr);
      // Fetch existing PODs
      const { data: pods } = await supabase
        .from('pod_uploads')
        .select('*')
        .eq('lr_id', data.id);
      setExistingPods(pods || []);
    }
    setSearching(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const isValidType = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type);
      const isValidSize = file.size <= 5 * 1024 * 1024;
      return isValidType && isValidSize;
    });
    if (validFiles.length !== files.length) {
      toast({ title: 'Invalid files', description: 'Only JPG, PNG, WebP, PDF under 5MB allowed.', variant: 'destructive' });
    }
    setPodFiles(prev => [...prev, ...validFiles]);
  };

  const removePodFile = (index: number) => {
    setPodFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (!selectedLR || podFiles.length === 0 || !user) return;
    setUploading(true);

    try {
      const uploadedPods = [];
      for (const file of podFiles) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${selectedLR.id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('pod-uploads')
          .upload(fileName, file);
        if (uploadError) { console.error('Upload error:', uploadError); continue; }
        uploadedPods.push({
          lr_id: selectedLR.id,
          file_path: fileName,
          file_name: file.name,
          file_type: file.type,
          uploaded_by: user.id,
        });
      }
      if (uploadedPods.length > 0) {
        await supabase.from('pod_uploads').insert(uploadedPods);
      }
      toast({ title: 'Success', description: `${uploadedPods.length} POD file(s) uploaded for ${selectedLR.lr_number}.` });
      setPodFiles([]);
      setUploaded(true);
      onSuccess?.();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Upload failed.', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Search any LR by number to upload POD — no delivery update needed.
      </p>
      {/* Search */}
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <Label>LR Number</Label>
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Enter LR number..."
            onKeyDown={(e) => e.key === 'Enter' && searchLR()}
          />
        </div>
        <Button onClick={searchLR} disabled={searching || !searchQuery.trim()}>
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          <span className="ml-1">Search</span>
        </Button>
      </div>

      {/* LR Info */}
      {selectedLR && (
        <div className="border rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-foreground">{selectedLR.lr_number}</p>
              <p className="text-sm text-muted-foreground">Consignee: {selectedLR.consignee_name}</p>
              <p className="text-sm text-muted-foreground">Status: {selectedLR.delivery_status} | Packages: {selectedLR.total_packages ?? '-'}</p>
            </div>
          </div>

          {/* Existing PODs */}
          {existingPods.length > 0 && (
            <div>
              <Label className="text-sm text-muted-foreground">Existing PODs ({existingPods.length})</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {existingPods.map((pod) => (
                  <div key={pod.id} className="flex items-center gap-2 bg-muted px-3 py-2 rounded-md">
                    <FileImage className="h-4 w-4 text-primary" />
                    <span className="text-sm truncate max-w-[150px]">{pod.file_name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload */}
          <div>
            <div className="flex items-center gap-4">
              <Label
                htmlFor="standalone-pod-upload"
                className="flex items-center gap-2 px-4 py-2 border border-dashed rounded-lg cursor-pointer hover:bg-muted transition-colors"
              >
                <Upload className="h-4 w-4" />
                <span className="text-sm">Click to select POD files</span>
              </Label>
              <input
                id="standalone-pod-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <span className="text-xs text-muted-foreground">JPG, PNG, WebP, PDF (max 5MB)</span>
            </div>

            {podFiles.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {podFiles.map((file, index) => (
                  <div key={index} className="flex items-center gap-2 bg-primary/10 px-3 py-2 rounded-md">
                    <FileImage className="h-4 w-4 text-primary" />
                    <span className="text-sm truncate max-w-[150px]">{file.name}</span>
                    <Button type="button" variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => removePodFile(index)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button onClick={handleUpload} disabled={uploading || podFiles.length === 0}>
            {uploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Uploading...</> : 'Upload POD'}
          </Button>

          {uploaded && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" />
              POD uploaded successfully!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
