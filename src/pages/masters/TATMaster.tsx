import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Trash2, Upload, Loader2, Search, Download, Edit2, X, Save } from 'lucide-react';
import { UploadProgressBar } from '@/components/ui/upload-progress-bar';
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from '@/components/ui/command';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Check, ChevronsUpDown } from 'lucide-react';

// --- TAT Lookup Data ---
const KMS_OPTIONS = ['0 - 20', '20 - 50', '50 - 200', '200 - 300', '300 - 400', '400 - 500', '500+'];

const QTY_OPTIONS_BY_KMS: Record<string, string[]> = {
  '0 - 20': ['Any Qty'],
  '20 - 50': ['1 - 150', '150+'],
  '50 - 200': ['1 - 200', '200+'],
  '200 - 300': ['1 - 200', '200 - 300', '300+'],
  '300 - 400': ['1 - 200', '200 - 300', '300+'],
  '400 - 500': ['1 - 200', '200 - 300', '300 - 400', '400+'],
  '500+': ['1 - 200', '200 - 300', '300 - 400', '400+'],
};

const TAT_LOOKUP: Record<string, Record<string, number>> = {
  '0 - 20': { 'Any Qty': 0 },
  '20 - 50': { '1 - 150': 1, '150+': 0 },
  '50 - 200': { '1 - 200': 2, '200+': 1 },
  '200 - 300': { '1 - 200': 3, '200 - 300': 2, '300+': 1 },
  '300 - 400': { '1 - 200': 4, '200 - 300': 3, '300+': 2 },
  '400 - 500': { '1 - 200': 6, '200 - 300': 4, '300 - 400': 3, '400+': 2 },
  '500+': { '1 - 200': 7, '200 - 300': 6, '300 - 400': 4, '400+': 2 },
};

const formatTargetDays = (days: number) => days === 0 ? 'Same Day' : `${days} Day${days > 1 ? 's' : ''}`;

interface TATRecord {
  id: string;
  company_id: string;
  consignor_id: string | null;
  from_city: string | null;
  from_pincode: string | null;
  from_district: string | null;
  from_state: string | null;
  to_town_id: string | null;
  to_pincode: string | null;
  to_district: string | null;
  to_state: string | null;
  distance_km: number;
  load_type: string | null;
  qty_slab_pcs: number;
  weight_slab_kg: number;
  target_days: number;
  is_active: boolean;
  kms_slab: string | null;
  qty_slab: string | null;
}

interface Consignor {
  id: string;
  consignor_name: string;
  city: string | null;
  pincode: string | null;
  state: string | null;
}

interface Town {
  id: string;
  town_name: string;
  pincode: string | null;
  district: string | null;
  state: string | null;
}

export default function TATMaster() {
  const { selectedCompany } = useAuth();
  const { toast } = useToast();
  const [records, setRecords] = useState<TATRecord[]>([]);
  const [consignors, setConsignors] = useState<Consignor[]>([]);
  const [towns, setTowns] = useState<Town[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    consignor_id: '',
    from_city: '',
    from_pincode: '',
    from_district: '',
    from_state: '',
    to_town_id: '',
    to_pincode: '',
    to_district: '',
    to_state: '',
    distance_km: 0,
    load_type: 'PTL',
    qty_slab_pcs: 0,
    weight_slab_kg: 0,
    target_days: 1,
    kms_slab: '',
    qty_slab: '',
  });

  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [consignorSearchOpen, setConsignorSearchOpen] = useState(false);
  const [toTownSearchOpen, setToTownSearchOpen] = useState(false);

  const availableQtyOptions = useMemo(() => {
    if (!formData.kms_slab) return [];
    return QTY_OPTIONS_BY_KMS[formData.kms_slab] || [];
  }, [formData.kms_slab]);

  // Auto-fill target_days when kms_slab or qty_slab changes
  useEffect(() => {
    if (formData.kms_slab && formData.qty_slab) {
      const days = TAT_LOOKUP[formData.kms_slab]?.[formData.qty_slab];
      if (days !== undefined) {
        setFormData(prev => ({ ...prev, target_days: days }));
      }
    } else if (formData.kms_slab && formData.load_type === 'FTL') {
      // For FTL, auto-fill based on KMS slab with first qty option
      const qtyOptions = QTY_OPTIONS_BY_KMS[formData.kms_slab];
      if (qtyOptions?.length === 1) {
        const days = TAT_LOOKUP[formData.kms_slab]?.[qtyOptions[0]];
        if (days !== undefined) {
          setFormData(prev => ({ ...prev, target_days: days, qty_slab: qtyOptions[0] }));
        }
      }
    }
  }, [formData.kms_slab, formData.qty_slab, formData.load_type]);

  const fetchData = useCallback(async () => {
    if (!selectedCompany) return;
    setLoading(true);
    try {
      const [tatRes, consignorRes, townRes] = await Promise.all([
        supabase.from('tat_master' as any).select('*').eq('company_id', selectedCompany.id).order('created_at', { ascending: false }),
        supabase.from('consignors').select('id, consignor_name, city, pincode, state').eq('company_id', selectedCompany.id).eq('is_active', true),
        supabase.from('towns').select('id, town_name, pincode, district, state').eq('company_id', selectedCompany.id).eq('is_active', true),
      ]);
      if (tatRes.data) setRecords(tatRes.data as any);
      if (consignorRes.data) setConsignors(consignorRes.data);
      if (townRes.data) setTowns(townRes.data);
    } finally {
      setLoading(false);
    }
  }, [selectedCompany]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleConsignorSelect = (consignorId: string) => {
    const c = consignors.find(x => x.id === consignorId);
    if (c) {
      setFormData(prev => ({
        ...prev,
        consignor_id: consignorId,
        from_city: c.city || '',
        from_pincode: c.pincode || '',
        from_state: c.state || '',
      }));
    }
    setConsignorSearchOpen(false);
  };

  const handleToTownSelect = (townId: string) => {
    const t = towns.find(x => x.id === townId);
    if (t) {
      setFormData(prev => ({
        ...prev,
        to_town_id: townId,
        to_pincode: t.pincode || '',
        to_district: t.district || '',
        to_state: t.state || '',
      }));
    }
    setToTownSearchOpen(false);
  };

  const handleKmsSlabChange = (value: string) => {
    setFormData(prev => ({ ...prev, kms_slab: value, qty_slab: '' }));
  };

  const resetForm = () => {
    setFormData({
      consignor_id: '', from_city: '', from_pincode: '', from_district: '', from_state: '',
      to_town_id: '', to_pincode: '', to_district: '', to_state: '',
      distance_km: 0, load_type: 'PTL', qty_slab_pcs: 0, weight_slab_kg: 0, target_days: 1,
      kms_slab: '', qty_slab: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!selectedCompany) return;
    if (!formData.kms_slab) {
      toast({ title: 'Error', description: 'Please select KMS slab', variant: 'destructive' });
      return;
    }
    if (formData.load_type === 'PTL' && !formData.qty_slab) {
      toast({ title: 'Error', description: 'Please select Qty slab', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        company_id: selectedCompany.id,
        consignor_id: formData.consignor_id || null,
        to_town_id: formData.to_town_id || null,
        qty_slab: formData.load_type === 'FTL' ? null : formData.qty_slab,
      };
      if (editingId) {
        await supabase.from('tat_master' as any).update(payload as any).eq('id', editingId);
        toast({ title: 'Updated', description: 'TAT record updated.' });
      } else {
        await supabase.from('tat_master' as any).insert(payload as any);
        toast({ title: 'Created', description: 'TAT record created.' });
      }
      resetForm();
      fetchData();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (record: TATRecord) => {
    setFormData({
      consignor_id: record.consignor_id || '',
      from_city: record.from_city || '',
      from_pincode: record.from_pincode || '',
      from_district: record.from_district || '',
      from_state: record.from_state || '',
      to_town_id: record.to_town_id || '',
      to_pincode: record.to_pincode || '',
      to_district: record.to_district || '',
      to_state: record.to_state || '',
      distance_km: record.distance_km || 0,
      load_type: record.load_type || 'PTL',
      qty_slab_pcs: record.qty_slab_pcs || 0,
      weight_slab_kg: record.weight_slab_kg || 0,
      target_days: record.target_days || 1,
      kms_slab: record.kms_slab || '',
      qty_slab: record.qty_slab || '',
    });
    setEditingId(record.id);
    setShowForm(true);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      await supabase.from('tat_master' as any).delete().eq('id', id);
    }
    setSelectedIds(new Set());
    fetchData();
    toast({ title: 'Deleted', description: `${ids.length} record(s) deleted.` });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredRecords.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRecords.map(r => r.id)));
    }
  };

  const handleCSVUpload = async () => {
    if (!csvFile || !selectedCompany) return;
    setUploading(true);
    try {
      const text = await csvFile.text();
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) { toast({ title: 'Error', description: 'CSV is empty', variant: 'destructive' }); return; }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const rows = lines.slice(1);
      setUploadProgress({ current: 0, total: rows.length });

      const consignorMap = new Map(consignors.map(c => [c.consignor_name.toLowerCase(), c]));
      const townMap2 = new Map(towns.map(t => [t.town_name.toLowerCase(), t]));

      for (let i = 0; i < rows.length; i++) {
        const cols = rows[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        const getValue = (key: string) => {
          const idx = headers.indexOf(key);
          return idx >= 0 ? cols[idx] || '' : '';
        };

        const consignorName = getValue('consignor_name') || getValue('consignor');
        const toTownName = getValue('to_town') || getValue('to_town_name');
        const consignor = consignorMap.get(consignorName.toLowerCase());
        const toTown = townMap2.get(toTownName.toLowerCase());

        const payload: any = {
          company_id: selectedCompany.id,
          consignor_id: consignor?.id || null,
          from_city: getValue('from_city') || consignor?.city || '',
          from_pincode: getValue('from_pincode') || consignor?.pincode || '',
          from_district: getValue('from_district') || '',
          from_state: getValue('from_state') || consignor?.state || '',
          to_town_id: toTown?.id || null,
          to_pincode: getValue('to_pincode') || toTown?.pincode || '',
          to_district: getValue('to_district') || toTown?.district || '',
          to_state: getValue('to_state') || toTown?.state || '',
          distance_km: parseFloat(getValue('distance_km') || getValue('distance')) || 0,
          load_type: getValue('load_type').toUpperCase() || 'PTL',
          qty_slab_pcs: parseInt(getValue('qty_slab_pcs') || getValue('qty_slab')) || 0,
          weight_slab_kg: parseFloat(getValue('weight_slab_kg') || getValue('weight_slab')) || 0,
          target_days: parseInt(getValue('target_days') || getValue('tat_days')) || 1,
          kms_slab: getValue('kms_slab') || '',
          qty_slab: getValue('qty_slab_label') || '',
        };

        await supabase.from('tat_master' as any).insert(payload);
        setUploadProgress({ current: i + 1, total: rows.length });
      }

      toast({ title: 'Upload Complete', description: `${rows.length} TAT records imported.` });
      setCsvFile(null);
      fetchData();
    } catch (err: any) {
      toast({ title: 'Upload Error', description: err.message, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const headers = 'consignor_name,from_city,from_pincode,from_district,from_state,to_town,to_pincode,to_district,to_state,distance_km,load_type,kms_slab,qty_slab_label,target_days';
    const sample = 'ABC Traders,Mumbai,400001,Mumbai,Maharashtra,Delhi,110001,Central Delhi,Delhi,1400,PTL,200 - 300,1 - 200,3';
    const blob = new Blob([headers + '\n' + sample], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tat_master_template.csv';
    a.click();
  };

  const consignorMap = useMemo(() => new Map(consignors.map(c => [c.id, c])), [consignors]);
  const townMap = useMemo(() => new Map(towns.map(t => [t.id, t])), [towns]);

  const filteredRecords = useMemo(() => {
    if (!searchTerm.trim()) return records;
    const q = searchTerm.toLowerCase();
    return records.filter(r => {
      const consignor = r.consignor_id ? consignorMap.get(r.consignor_id) : null;
      const town = r.to_town_id ? townMap.get(r.to_town_id) : null;
      return (
        (consignor?.consignor_name || '').toLowerCase().includes(q) ||
        (town?.town_name || '').toLowerCase().includes(q) ||
        (r.from_city || '').toLowerCase().includes(q) ||
        (r.load_type || '').toLowerCase().includes(q) ||
        (r.kms_slab || '').toLowerCase().includes(q)
      );
    });
  }, [records, searchTerm, consignorMap, townMap]);

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">TAT Master</h1>
            <p className="text-muted-foreground">Manage Turnaround Time for delivery routes</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleDownloadTemplate}>
              <Download className="h-4 w-4 mr-2" /> Template
            </Button>
            <Button onClick={() => { setShowForm(true); setEditingId(null); }}>
              <Plus className="h-4 w-4 mr-2" /> Add TAT
            </Button>
          </div>
        </div>

        {selectedIds.size > 0 && (
          <div className="sticky top-16 z-20 bg-card border border-border rounded-lg p-3 flex items-center gap-4 shadow-sm">
            <span className="text-sm font-medium">{selectedIds.size} selected</span>
            <Button variant="destructive" size="sm" onClick={handleBulkDelete}>
              <Trash2 className="h-4 w-4 mr-1" /> Delete Selected
            </Button>
          </div>
        )}

        {/* CSV Upload */}
        <Card>
          <CardHeader><CardTitle className="text-lg">CSV Upload</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Input type="file" accept=".csv" onChange={(e) => setCsvFile(e.target.files?.[0] || null)} />
              <Button onClick={handleCSVUpload} disabled={!csvFile || uploading}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                Upload
              </Button>
            </div>
            {uploading && <UploadProgressBar current={uploadProgress.current} total={uploadProgress.total} />}
          </CardContent>
        </Card>

        {/* Add/Edit Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center justify-between">
                {editingId ? 'Edit TAT Record' : 'Add TAT Record'}
                <Button variant="ghost" size="sm" onClick={resetForm}><X className="h-4 w-4" /></Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {/* Consignor */}
                <div className="space-y-2">
                  <Label>Consignor</Label>
                  <Popover open={consignorSearchOpen} onOpenChange={setConsignorSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                        {formData.consignor_id ? consignors.find(c => c.id === formData.consignor_id)?.consignor_name : 'Select consignor...'}
                        <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[300px] p-0">
                      <Command>
                        <CommandInput placeholder="Search consignor..." />
                        <CommandList>
                          <CommandEmpty>No consignor found.</CommandEmpty>
                          <CommandGroup>
                            {consignors.map(c => (
                              <CommandItem key={c.id} value={c.consignor_name} onSelect={() => handleConsignorSelect(c.id)}>
                                <Check className={cn("mr-2 h-4 w-4", formData.consignor_id === c.id ? "opacity-100" : "opacity-0")} />
                                {c.consignor_name}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>From City</Label>
                  <Input value={formData.from_city} onChange={e => setFormData(p => ({ ...p, from_city: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>From Pincode</Label>
                  <Input value={formData.from_pincode} onChange={e => setFormData(p => ({ ...p, from_pincode: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>From State</Label>
                  <Input value={formData.from_state} onChange={e => setFormData(p => ({ ...p, from_state: e.target.value }))} />
                </div>

                {/* To Town */}
                <div className="space-y-2">
                  <Label>To Town</Label>
                  <Popover open={toTownSearchOpen} onOpenChange={setToTownSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" role="combobox" className="w-full justify-between font-normal">
                        {formData.to_town_id ? towns.find(t => t.id === formData.to_town_id)?.town_name : 'Select town...'}
                        <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[300px] p-0">
                      <Command>
                        <CommandInput placeholder="Search town..." />
                        <CommandList>
                          <CommandEmpty>No town found.</CommandEmpty>
                          <CommandGroup>
                            {towns.map(t => (
                              <CommandItem key={t.id} value={t.town_name} onSelect={() => handleToTownSelect(t.id)}>
                                <Check className={cn("mr-2 h-4 w-4", formData.to_town_id === t.id ? "opacity-100" : "opacity-0")} />
                                {t.town_name}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>To Pincode</Label>
                  <Input value={formData.to_pincode} onChange={e => setFormData(p => ({ ...p, to_pincode: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>To District</Label>
                  <Input value={formData.to_district} onChange={e => setFormData(p => ({ ...p, to_district: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>To State</Label>
                  <Input value={formData.to_state} onChange={e => setFormData(p => ({ ...p, to_state: e.target.value }))} />
                </div>

                {/* Load Type */}
                <div className="space-y-2">
                  <Label>Load Type</Label>
                  <Select value={formData.load_type} onValueChange={v => setFormData(p => ({ ...p, load_type: v, qty_slab: '' }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PTL">PTL</SelectItem>
                      <SelectItem value="FTL">FTL</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* KMS Slab Dropdown */}
                <div className="space-y-2">
                  <Label>KMS Slab</Label>
                  <Select value={formData.kms_slab} onValueChange={handleKmsSlabChange}>
                    <SelectTrigger><SelectValue placeholder="Select KMS range..." /></SelectTrigger>
                    <SelectContent>
                      {KMS_OPTIONS.map(opt => (
                        <SelectItem key={opt} value={opt}>{opt} KM</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Qty Slab Dropdown - only for PTL */}
                {formData.load_type === 'PTL' && (
                  <div className="space-y-2">
                    <Label>Qty Slab</Label>
                    <Select
                      value={formData.qty_slab}
                      onValueChange={v => setFormData(p => ({ ...p, qty_slab: v }))}
                      disabled={!formData.kms_slab}
                    >
                      <SelectTrigger><SelectValue placeholder={formData.kms_slab ? "Select Qty range..." : "Select KMS first"} /></SelectTrigger>
                      <SelectContent>
                        {availableQtyOptions.map(opt => (
                          <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Target Days (auto-filled, read-only display) */}
                <div className="space-y-2">
                  <Label>Target Days</Label>
                  <div className="flex items-center h-10 px-3 rounded-md border border-input bg-muted text-sm font-semibold">
                    {formData.kms_slab && (formData.qty_slab || formData.load_type === 'FTL')
                      ? formatTargetDays(formData.target_days)
                      : 'Auto-calculated'}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Weight Slab (KG)</Label>
                  <Input type="number" value={formData.weight_slab_kg} onChange={e => setFormData(p => ({ ...p, weight_slab_kg: parseFloat(e.target.value) || 0 }))} />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                  {editingId ? 'Update' : 'Save'}
                </Button>
                <Button variant="outline" onClick={resetForm}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10" />
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : filteredRecords.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No TAT records found.</div>
            ) : (
              <div className="overflow-x-scroll">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox checked={selectedIds.size === filteredRecords.length && filteredRecords.length > 0} onCheckedChange={toggleSelectAll} />
                      </TableHead>
                      <TableHead>Consignor</TableHead>
                      <TableHead>From City</TableHead>
                      <TableHead>To Town</TableHead>
                      <TableHead>Load Type</TableHead>
                      <TableHead>KMS Slab</TableHead>
                      <TableHead>Qty Slab</TableHead>
                      <TableHead>Target Days</TableHead>
                      <TableHead>Weight Slab</TableHead>
                      <TableHead className="sticky right-0 bg-card z-10">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRecords.map(r => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <Checkbox checked={selectedIds.has(r.id)} onCheckedChange={() => toggleSelect(r.id)} />
                        </TableCell>
                        <TableCell>{consignorMap.get(r.consignor_id || '')?.consignor_name || '-'}</TableCell>
                        <TableCell>{r.from_city || '-'}</TableCell>
                        <TableCell>{townMap.get(r.to_town_id || '')?.town_name || '-'}</TableCell>
                        <TableCell><Badge variant="outline">{r.load_type || '-'}</Badge></TableCell>
                        <TableCell>{r.kms_slab ? `${r.kms_slab} KM` : (r.distance_km ? `${r.distance_km} km` : '-')}</TableCell>
                        <TableCell>{r.load_type === 'FTL' ? '-' : (r.qty_slab || r.qty_slab_pcs || '-')}</TableCell>
                        <TableCell className="font-bold">{formatTargetDays(r.target_days)}</TableCell>
                        <TableCell>{r.weight_slab_kg ? `${r.weight_slab_kg} kg` : '-'}</TableCell>
                        <TableCell className="sticky right-0 bg-card z-10">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(r)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
