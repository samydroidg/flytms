import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { MapPin, Plus, Pencil, Search, Languages, Loader2, Upload, Wand2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CSVUpload } from '@/components/masters/CSVUpload';
import { useTransliterate } from '@/hooks/useTransliterate';

interface Town {
  id: string;
  town_name: string;
  name_hi: string | null;
  district: string | null;
  state: string | null;
  region: string | null;
  pincode: string | null;
  is_active: boolean | null;
}

interface TownFormData {
  town_name: string;
  name_hi: string;
  district: string;
  state: string;
  region: string;
  pincode: string;
  is_active: boolean;
}

const emptyForm: TownFormData = {
  town_name: '',
  name_hi: '',
  district: '',
  state: '',
  region: '',
  pincode: '',
  is_active: true,
};

export default function TownMaster() {
  const { selectedCompany } = useAuth();
  const queryClient = useQueryClient();
  const { transliterate, loading: transliterateLoading } = useTransliterate();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTown, setEditingTown] = useState<Town | null>(null);
  const [form, setForm] = useState<TownFormData>(emptyForm);
  const [search, setSearch] = useState('');

  const { data: towns = [], isLoading } = useQuery({
    queryKey: ['towns', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('towns')
        .select('id, town_name, name_hi, district, state, region, pincode, is_active')
        .eq('company_id', selectedCompany.id)
        .order('town_name');
      if (error) throw error;
      return data as Town[];
    },
    enabled: !!selectedCompany,
  });

  const filteredTowns = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return towns;
    return towns.filter(
      (t) =>
        t.town_name.toLowerCase().includes(q) ||
        t.name_hi?.toLowerCase().includes(q) ||
        t.district?.toLowerCase().includes(q) ||
        t.state?.toLowerCase().includes(q) ||
        t.region?.toLowerCase().includes(q) ||
        t.pincode?.includes(q)
    );
  }, [towns, search]);

  const createMutation = useMutation({
    mutationFn: async (data: TownFormData) => {
      const { error } = await supabase.from('towns').insert({
        company_id: selectedCompany!.id,
        town_name: data.town_name.trim(),
        name_hi: data.name_hi.trim() || null,
        district: data.district.trim() || null,
        state: data.state.trim() || null,
        region: data.region.trim() || null,
        pincode: data.pincode.trim() || null,
        is_active: data.is_active,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['towns'] });
      toast.success('Town added successfully!');
      setDialogOpen(false);
      setForm(emptyForm);
    },
    onError: (e: any) => toast.error(`Failed to add town: ${e.message}`),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: TownFormData & { id: string }) => {
      const { error } = await supabase
        .from('towns')
        .update({
          town_name: data.town_name.trim(),
          name_hi: data.name_hi.trim() || null,
          district: data.district.trim() || null,
          state: data.state.trim() || null,
          region: data.region.trim() || null,
          pincode: data.pincode.trim() || null,
          is_active: data.is_active,
        })
        .eq('id', data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['towns'] });
      toast.success('Town updated successfully!');
      setDialogOpen(false);
      setEditingTown(null);
      setForm(emptyForm);
    },
    onError: (e: any) => toast.error(`Failed to update town: ${e.message}`),
  });

  const openAdd = () => {
    setEditingTown(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (town: Town) => {
    setEditingTown(town);
    setForm({
      town_name: town.town_name,
      name_hi: town.name_hi || '',
      district: town.district || '',
      state: town.state || '',
      region: town.region || '',
      pincode: town.pincode || '',
      is_active: town.is_active ?? true,
    });
    setDialogOpen(true);
  };

  const handleBulkTransliterate = async () => {
    const townsToTranslate = towns.filter(t => !t.name_hi || t.name_hi === '?' || t.name_hi.trim() === '');
    if (townsToTranslate.length === 0) {
      toast.info('All towns already have Hindi names');
      return;
    }

    toast.info(`Transliterating ${townsToTranslate.length} town names...`);

    // Process in batches of 20
    const batchSize = 20;
    let successCount = 0;
    for (let i = 0; i < townsToTranslate.length; i += batchSize) {
      const batch = townsToTranslate.slice(i, i + batchSize);
      const names = batch.map(t => t.town_name);
      const results = await transliterate(names);
      
      for (let j = 0; j < batch.length; j++) {
        const hindiName = results[j]?.trim();
        if (hindiName) {
          const { error } = await supabase
            .from('towns')
            .update({ name_hi: hindiName })
            .eq('id', batch[j].id);
          if (!error) successCount++;
        }
      }
    }

    if (successCount > 0) {
      queryClient.invalidateQueries({ queryKey: ['towns'] });
      toast.success(`Updated Hindi names for ${successCount} towns`);
    } else {
      toast.error('Failed to transliterate town names');
    }
  };

  const handleAutoTransliterate = async () => {
    const name = form.town_name.trim();
    if (!name) return;
    const [result] = await transliterate([name]);
    if (result) setForm(f => ({ ...f, name_hi: result }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.town_name.trim()) {
      toast.error('Town name is required');
      return;
    }
    if (editingTown) {
      updateMutation.mutate({ ...form, id: editingTown.id });
    } else {
      createMutation.mutate(form);
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Town Master</h1>
          <p className="text-muted-foreground">Manage delivery towns and regions</p>
        </div>

        <Tabs defaultValue="list">
          <TabsList>
            <TabsTrigger value="list">Town List</TabsTrigger>
            <TabsTrigger value="upload" className="gap-1.5">
              <Upload className="h-3.5 w-3.5" />
              CSV Upload
            </TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Towns</CardTitle>
                  <CardDescription>{filteredTowns.length} of {towns.length} towns</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleBulkTransliterate} disabled={transliterateLoading}>
                    {transliterateLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Wand2 className="h-4 w-4 mr-2" />}
                    Auto Hindi Names
                  </Button>
                  <Button onClick={openAdd}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Town
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search towns..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <div className="border rounded-lg overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Town Name</TableHead>
                        <TableHead>Hindi Name</TableHead>
                        <TableHead>District</TableHead>
                        <TableHead>State</TableHead>
                        <TableHead>Region</TableHead>
                        <TableHead>Pincode</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-center sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                            Loading...
                          </TableCell>
                        </TableRow>
                      ) : filteredTowns.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                            <MapPin className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            {search ? 'No towns match your search' : 'No towns added yet'}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredTowns.map((town) => (
                          <TableRow key={town.id}>
                            <TableCell className="font-medium">{town.town_name}</TableCell>
                            <TableCell className="font-hindi text-sm">{town.name_hi || <span className="text-muted-foreground">-</span>}</TableCell>
                            <TableCell>{town.district || '-'}</TableCell>
                            <TableCell>{town.state || '-'}</TableCell>
                            <TableCell>{town.region || '-'}</TableCell>
                            <TableCell>{town.pincode || '-'}</TableCell>
                            <TableCell>
                              {town.is_active ? (
                                <Badge variant="outline" className="text-xs border-success text-success">Active</Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs text-muted-foreground">Inactive</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-center sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                              <Button variant="ghost" size="icon" onClick={() => openEdit(town)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="upload">
            <Card>
              <CardHeader>
                <CardTitle>Import Towns via CSV</CardTitle>
                <CardDescription>Download the template, fill in town data, and upload to bulk-import towns.</CardDescription>
              </CardHeader>
              <CardContent>
                <CSVUpload
                  templateHeaders={['Town Name', 'Hindi Name', 'District', 'State', 'Region', 'Pincode']}
                  templateFileName="towns_template.csv"
                  sampleData={[
                    { 'Town Name': 'Indore', 'Hindi Name': 'इंदौर', 'District': 'Indore', 'State': 'Madhya Pradesh', 'Region': 'Central', 'Pincode': '452001' },
                    { 'Town Name': 'Bhopal', 'Hindi Name': 'भोपाल', 'District': 'Bhopal', 'State': 'Madhya Pradesh', 'Region': 'Central', 'Pincode': '462001' },
                  ]}
                  onUpload={async (data, onProgress) => {
                    let success = 0;
                    const errors: string[] = [];
                    for (let i = 0; i < data.length; i++) {
                      onProgress?.(i + 1, data.length);
                      const row = data[i];
                      const townName = row['Town Name']?.trim();
                      if (!townName) {
                        errors.push(`Row ${i + 1}: Town Name is required`);
                        continue;
                      }
                      const { error } = await supabase.from('towns').insert({
                        company_id: selectedCompany!.id,
                        town_name: townName,
                        name_hi: row['Hindi Name']?.trim() || null,
                        district: row['District']?.trim() || null,
                        state: row['State']?.trim() || null,
                        region: row['Region']?.trim() || null,
                        pincode: row['Pincode']?.trim() || null,
                        is_active: true,
                      });
                      if (error) {
                        errors.push(`Row ${i + 1} (${townName}): ${error.message}`);
                      } else {
                        success++;
                      }
                    }
                    if (success > 0) queryClient.invalidateQueries({ queryKey: ['towns'] });
                    return { success, errors };
                  }}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) { setEditingTown(null); setForm(emptyForm); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingTown ? 'Edit Town' : 'Add Town'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="town_name">Town Name *</Label>
              <Input
                id="town_name"
                value={form.town_name}
                onChange={(e) => setForm((f) => ({ ...f, town_name: e.target.value }))}
                placeholder="e.g. Indore"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="name_hi">Hindi Name (हिंदी नाम)</Label>
              <div className="flex gap-2">
                <Input
                  id="name_hi"
                  value={form.name_hi}
                  onChange={(e) => setForm((f) => ({ ...f, name_hi: e.target.value }))}
                  placeholder="जैसे: इंदौर"
                  className="font-hindi flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Auto-convert town name to Hindi"
                  disabled={transliterateLoading}
                  onClick={handleAutoTransliterate}
                >
                  {transliterateLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Click <Languages className="inline h-3 w-3" /> to auto-convert to Hindi</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="district">District</Label>
                <Input
                  id="district"
                  value={form.district}
                  onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                  placeholder="e.g. Indore"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={form.state}
                  onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                  placeholder="e.g. Madhya Pradesh"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="region">Region</Label>
                <Input
                  id="region"
                  value={form.region}
                  onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
                  placeholder="e.g. Central"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pincode">Pincode</Label>
                <Input
                  id="pincode"
                  value={form.pincode}
                  onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))}
                  placeholder="e.g. 452001"
                  maxLength={6}
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="is_active"
                checked={form.is_active}
                onCheckedChange={(v) => setForm((f) => ({ ...f, is_active: v }))}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : editingTown ? 'Update Town' : 'Add Town'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}