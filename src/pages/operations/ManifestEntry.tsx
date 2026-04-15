import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { ManifestForm, ManifestFormValues } from '@/components/operations/ManifestForm';
import { ManifestPrintDialog } from '@/components/operations/ManifestPrintDialog';
import { toast } from 'sonner';
import { Package, Printer, Pencil, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { format } from 'date-fns';
import { ColumnFilter } from '@/components/operations/ColumnFilter';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

export default function ManifestEntry() {
  const { selectedCompany, user, isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  
  // Print dialog state
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [printManifestData, setPrintManifestData] = useState<any>(null);
  
  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editManifestData, setEditManifestData] = useState<any>(null);
  const [editFormKey, setEditFormKey] = useState(0);
  
  // Delete dialog state (super admin only)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingManifest, setDeletingManifest] = useState<any>(null);
  
  // Auto-generate manifest number
  const [manifestNumber, setManifestNumber] = useState('');
  const [formKey, setFormKey] = useState(0);
  
  // Filter state for recent manifests
  const [manifestFilters, setManifestFilters] = useState<Record<string, string>>({
    manifest_number: '',
    vehicle_number: '',
    lr_number: '',
    date: '',
  });
  // Fetch next manifest number
  useEffect(() => {
    const fetchManifestNumber = async () => {
      if (!selectedCompany) return;
      const { data, error } = await supabase.rpc('generate_manifest_number', {
        p_company_id: selectedCompany.id,
      });
      if (!error && data) {
        setManifestNumber(data);
      }
    };
    fetchManifestNumber();
  }, [selectedCompany, formKey]);

  // Fetch LRs that are not yet in any manifest (or in the manifest being edited)
  const { data: availableLRs = [] } = useQuery({
    queryKey: ['available-lrs-for-manifest', selectedCompany?.id, editManifestData?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      
      // Get LRs that are not cancelled and not already in a manifest
      const { data, error } = await supabase
        .from('lrs')
        .select(`
          id,
          lr_number,
          lr_date,
          lr_type,
          total_packages,
          total_weight,
          total_amount,
          destination,
          from_town_id,
          to_town_id,
          consignors:consignor_id(consignor_name, name_hi),
          consignees:consignee_id(consignee_name, city, name_hi),
          from_town:from_town_id(town_name, name_hi),
          to_town:to_town_id(town_name, name_hi)
        `)
        .eq('company_id', selectedCompany.id)
        .eq('is_cancelled', false)
        .order('lr_date', { ascending: false });

      if (error) throw error;

      // Filter out LRs that are already in a manifest (except current edit manifest)
      const { data: manifestedLRs } = await supabase
        .from('manifest_items')
        .select('lr_id, manifest_id');

      const manifestedLRIds = new Set(
        (manifestedLRs || [])
          .filter(item => !editManifestData || item.manifest_id !== editManifestData.id)
          .map(item => item.lr_id)
      );
      
      return (data || []).filter(lr => !manifestedLRIds.has(lr.id));
    },
    enabled: !!selectedCompany,
  });

  // Fetch vendors for dropdown
  const { data: vendors = [] } = useQuery({
    queryKey: ['vendors-for-manifest', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('vendors')
        .select('id, vendor_name, vendor_code, is_active')
        .eq('company_id', selectedCompany.id)
        .eq('is_active', true)
        .order('vendor_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany,
  });

  // Fetch recent manifests with LR details for filtering
  const { data: recentManifests = [] } = useQuery({
    queryKey: ['recent-manifests', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('manifests')
        .select(`
          id,
          manifest_number,
          manifest_date,
          vehicle_number,
          driver_name,
          destination,
          manifest_items(
            lr_id,
            lrs:lr_id(lr_number)
          )
        `)
        .eq('company_id', selectedCompany.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany,
  });

  // Filter manifests based on filter criteria
  const filteredManifests = useMemo(() => {
    return recentManifests.filter((manifest: any) => {
      const matchManifestNo = !manifestFilters.manifest_number || 
        manifest.manifest_number?.toLowerCase().includes(manifestFilters.manifest_number.toLowerCase());
      
      const matchVehicleNo = !manifestFilters.vehicle_number || 
        manifest.vehicle_number?.toLowerCase().includes(manifestFilters.vehicle_number.toLowerCase());
      
      const matchDate = !manifestFilters.date || 
        format(new Date(manifest.manifest_date), 'dd/MM/yyyy').includes(manifestFilters.date);
      
      // Get all LR numbers from manifest items
      const lrNumbers = manifest.manifest_items?.map((item: any) => 
        item.lrs?.lr_number?.toLowerCase() || ''
      ) || [];
      const matchLRNo = !manifestFilters.lr_number || 
        lrNumbers.some((lr: string) => lr.includes(manifestFilters.lr_number.toLowerCase()));
      
      return matchManifestNo && matchVehicleNo && matchDate && matchLRNo;
    });
  }, [recentManifests, manifestFilters]);

  const handleManifestFilterChange = (key: string, value: string) => {
    setManifestFilters(prev => ({ ...prev, [key]: value }));
  };

  // Create manifest mutation
  const createMutation = useMutation({
    mutationFn: async (data: ManifestFormValues) => {
      if (!selectedCompany || !user) throw new Error('No company or user selected');

      // Calculate total trip cost
      const tripCost = (data.fuel_cost || 0) + (data.driver_allowance || 0) + 
                       (data.toll_charges || 0) + (data.other_charges || 0);

      // Insert manifest
      const { data: manifest, error: manifestError } = await supabase
        .from('manifests')
        .insert({
          company_id: selectedCompany.id,
          manifest_number: data.manifest_number,
          manifest_date: format(data.manifest_date, 'yyyy-MM-dd'),
          vehicle_number: data.vehicle_number.toUpperCase(),
          driver_name: data.driver_name || null,
          destination: data.destination || null,
          vendor_id: data.vendor_id || null,
          total_distance: data.total_distance || 0,
          fuel_cost: data.fuel_cost || 0,
          driver_allowance: data.driver_allowance || 0,
          toll_charges: data.toll_charges || 0,
          other_charges: data.other_charges || 0,
          trip_cost: tripCost,
          created_by: user.id,
        })
        .select()
        .single();

      if (manifestError) throw manifestError;

      // Insert manifest items (link LRs to manifest)
      const manifestItems = data.selected_lrs.map(lr_id => ({
        manifest_id: manifest.id,
        lr_id,
      }));

      const { error: itemsError } = await supabase
        .from('manifest_items')
        .insert(manifestItems);

      if (itemsError) throw itemsError;

      return manifest;
    },
    onSuccess: () => {
      toast.success('Manifest created successfully!');
      queryClient.invalidateQueries({ queryKey: ['recent-manifests'] });
      queryClient.invalidateQueries({ queryKey: ['available-lrs-for-manifest'] });
      setFormKey(prev => prev + 1); // Reset form and regenerate number
    },
    onError: (error: Error) => {
      toast.error(`Failed to create manifest: ${error.message}`);
    },
  });

  // Update manifest mutation
  const updateMutation = useMutation({
    mutationFn: async (data: ManifestFormValues) => {
      if (!selectedCompany || !user || !editManifestData) throw new Error('No data');

      const tripCost = (data.fuel_cost || 0) + (data.driver_allowance || 0) + 
                       (data.toll_charges || 0) + (data.other_charges || 0);

      // Update manifest
      const { error: manifestError } = await supabase
        .from('manifests')
        .update({
          manifest_date: format(data.manifest_date, 'yyyy-MM-dd'),
          vehicle_number: data.vehicle_number.toUpperCase(),
          driver_name: data.driver_name || null,
          destination: data.destination || null,
          vendor_id: data.vendor_id || null,
          total_distance: data.total_distance || 0,
          fuel_cost: data.fuel_cost || 0,
          driver_allowance: data.driver_allowance || 0,
          toll_charges: data.toll_charges || 0,
          other_charges: data.other_charges || 0,
          trip_cost: tripCost,
        })
        .eq('id', editManifestData.id);

      if (manifestError) throw manifestError;

      // Delete old manifest items and insert new ones
      await supabase
        .from('manifest_items')
        .delete()
        .eq('manifest_id', editManifestData.id);

      const manifestItems = data.selected_lrs.map(lr_id => ({
        manifest_id: editManifestData.id,
        lr_id,
      }));

      const { error: itemsError } = await supabase
        .from('manifest_items')
        .insert(manifestItems);

      if (itemsError) throw itemsError;

      return editManifestData;
    },
    onSuccess: () => {
      toast.success('Manifest updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['recent-manifests'] });
      queryClient.invalidateQueries({ queryKey: ['available-lrs-for-manifest'] });
      setEditDialogOpen(false);
      setEditManifestData(null);
    },
    onError: (error: Error) => {
      toast.error(`Failed to update manifest: ${error.message}`);
    },
  });

  // Delete manifest mutation (super admin only)
  const deleteManifestMutation = useMutation({
    mutationFn: async () => {
      if (!deletingManifest) throw new Error('No manifest selected');
      
      // Delete manifest items first
      await supabase.from('manifest_items').delete().eq('manifest_id', deletingManifest.id);
      
      const { error } = await supabase.from('manifests').delete().eq('id', deletingManifest.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`Manifest ${deletingManifest.manifest_number} deleted permanently`);
      queryClient.invalidateQueries({ queryKey: ['recent-manifests'] });
      queryClient.invalidateQueries({ queryKey: ['available-lrs-for-manifest'] });
      setDeleteDialogOpen(false);
      setDeletingManifest(null);
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete manifest: ${error.message}`);
    },
  });

  const handleSubmit = (data: ManifestFormValues) => {
    createMutation.mutate(data);
  };

  const handleEditSubmit = (data: ManifestFormValues) => {
    updateMutation.mutate(data);
  };

  // Handle edit manifest
  const handleEditManifest = async (manifest: any) => {
    if (!selectedCompany) return;

    // Fetch full manifest details with LR data
    const { data: manifestData, error } = await supabase
      .from('manifests')
      .select(`
        *,
        manifest_items(lr_id)
      `)
      .eq('id', manifest.id)
      .single();

    if (error || !manifestData) {
      toast.error('Failed to load manifest details');
      return;
    }

    setEditManifestData({
      id: manifestData.id,
      manifest_number: manifestData.manifest_number,
      manifest_date: new Date(manifestData.manifest_date),
      vehicle_number: manifestData.vehicle_number || '',
      driver_name: manifestData.driver_name || '',
      destination: manifestData.destination || '',
      vendor_id: (manifestData as any).vendor_id || '',
      total_distance: manifestData.total_distance || 0,
      fuel_cost: manifestData.fuel_cost || 0,
      driver_allowance: manifestData.driver_allowance || 0,
      toll_charges: manifestData.toll_charges || 0,
      other_charges: manifestData.other_charges || 0,
      selected_lrs: manifestData.manifest_items?.map((item: any) => item.lr_id) || [],
    });
    setEditFormKey(prev => prev + 1);
    setEditDialogOpen(true);
  };

  // Handle print manifest
  const handlePrintManifest = async (manifest: any) => {
    if (!selectedCompany) return;

    // Fetch full manifest details with LR data
    const { data: manifestData, error } = await supabase
      .from('manifests')
      .select(`
        *,
        manifest_items(
          lr_id,
          lrs:lr_id(
            lr_number,
            lr_date,
            lr_type,
            total_packages,
            total_weight,
            total_amount,
            consignor_id,
            consignee_id,
            from_town_id,
            to_town_id,
            consignors:consignor_id(consignor_name, name_hi, city),
            consignees:consignee_id(consignee_name, name_hi, city),
            from_town:from_town_id(town_name, name_hi),
            to_town:to_town_id(town_name, name_hi)
          )
        )
      `)
      .eq('id', manifest.id)
      .single();

    if (error || !manifestData) {
      toast.error('Failed to load manifest details');
      return;
    }

    // Fetch company details
    const { data: companyData } = await supabase
      .from('companies')
      .select('*')
      .eq('id', selectedCompany.id)
      .single();

    // Collect names needing transliteration
    const lrItems = manifestData.manifest_items || [];
    const namesToTransliterate: string[] = [];
    const nameKeys: { type: string; itemIdx: number }[] = [];

    lrItems.forEach((item: any, itemIdx: number) => {
      const lr = item.lrs;
      if (!lr) return;
      if (!lr.consignors?.name_hi && lr.consignors?.consignor_name) {
        namesToTransliterate.push(lr.consignors.consignor_name);
        nameKeys.push({ type: 'consignor', itemIdx });
      }
      if (!lr.consignees?.name_hi && lr.consignees?.consignee_name) {
        namesToTransliterate.push(lr.consignees.consignee_name);
        nameKeys.push({ type: 'consignee', itemIdx });
      }
      // From town - use town if available, else consignor city as fallback
      const fromName = lr.from_town?.town_name || lr.consignors?.city || '';
      const fromHi = lr.from_town?.name_hi || '';
      if (!fromHi && fromName) {
        namesToTransliterate.push(fromName);
        nameKeys.push({ type: 'from_town', itemIdx });
      }
      // To town - use town if available, else consignee city as fallback
      const toName = lr.to_town?.town_name || lr.consignees?.city || '';
      const toHi = lr.to_town?.name_hi || '';
      if (!toHi && toName) {
        namesToTransliterate.push(toName);
        nameKeys.push({ type: 'to_town', itemIdx });
      }
    });

    // Build mutable copy of LR items for Hindi names
    const lrItemsHi: Record<number, { consignor_hi: string; consignee_hi: string; from_town_hi: string; to_town_hi: string }> = {};
    lrItems.forEach((_: any, idx: number) => {
      lrItemsHi[idx] = { consignor_hi: '', consignee_hi: '', from_town_hi: '', to_town_hi: '' };
    });
    // Pre-fill existing Hindi values
    lrItems.forEach((item: any, idx: number) => {
      const lr = item.lrs;
      if (!lr) return;
      lrItemsHi[idx].consignor_hi = lr.consignors?.name_hi || '';
      lrItemsHi[idx].consignee_hi = lr.consignees?.name_hi || '';
      lrItemsHi[idx].from_town_hi = lr.from_town?.name_hi || '';
      lrItemsHi[idx].to_town_hi = lr.to_town?.name_hi || '';
    });

    // Call transliteration for missing
    if (namesToTransliterate.length > 0) {
      try {
        const { data: tData } = await supabase.functions.invoke('transliterate-name', {
          body: { names: namesToTransliterate },
        });
        if (tData?.success && tData?.results) {
          nameKeys.forEach((nk, i) => {
            const result = tData.results[i];
            if (!result) return;
            const lr = lrItems[nk.itemIdx]?.lrs;
            if (nk.type === 'consignor') {
              lrItemsHi[nk.itemIdx].consignor_hi = result;
              if (lr?.consignor_id) supabase.from('consignors').update({ name_hi: result }).eq('id', lr.consignor_id).then(() => {});
            }
            if (nk.type === 'consignee') {
              lrItemsHi[nk.itemIdx].consignee_hi = result;
              if (lr?.consignee_id) supabase.from('consignees').update({ name_hi: result }).eq('id', lr.consignee_id).then(() => {});
            }
            if (nk.type === 'from_town') {
              lrItemsHi[nk.itemIdx].from_town_hi = result;
              if (lr?.from_town_id) supabase.from('towns').update({ name_hi: result }).eq('id', lr.from_town_id).then(() => {});
            }
            if (nk.type === 'to_town') {
              lrItemsHi[nk.itemIdx].to_town_hi = result;
              if (lr?.to_town_id) supabase.from('towns').update({ name_hi: result }).eq('id', lr.to_town_id).then(() => {});
            }
          });
        }
      } catch (err) {
        console.warn('Manifest transliteration failed:', err);
      }
    }

    const printData = {
      manifest_number: manifestData.manifest_number,
      manifest_date: manifestData.manifest_date,
      vehicle_number: manifestData.vehicle_number,
      driver_name: manifestData.driver_name,
      destination: manifestData.destination,
      total_distance: manifestData.total_distance,
      fuel_cost: manifestData.fuel_cost,
      driver_allowance: manifestData.driver_allowance,
      toll_charges: manifestData.toll_charges,
      other_charges: manifestData.other_charges,
      trip_cost: manifestData.trip_cost,
      lrs: lrItems.map((item: any, idx: number) => {
        const lr = item.lrs;
        const hi = lrItemsHi[idx];
        const consignorEn = lr?.consignors?.consignor_name || '';
        const consigneeEn = lr?.consignees?.consignee_name || '';
        const fromTownEn = lr?.from_town?.town_name || lr?.consignors?.city || '';
        const toTownEn = lr?.to_town?.town_name || lr?.consignees?.city || '';
        return {
          lr_number: lr?.lr_number || '',
          lr_date: lr?.lr_date || '',
          lr_type: lr?.lr_type || '',
          total_packages: lr?.total_packages || 0,
          total_weight: lr?.total_weight || 0,
          total_amount: lr?.total_amount || 0,
          consignor_name: hi.consignor_hi || consignorEn,
          consignee_name: hi.consignee_hi || consigneeEn,
          from_town: hi.from_town_hi || fromTownEn,
          to_town: hi.to_town_hi || toTownEn,
        };
      }) || [],
      company: {
        name: companyData?.company_name || selectedCompany.company_name,
        address_line_1: companyData?.address_line_1,
        address_line_2: companyData?.address_line_2,
        city: companyData?.city,
        pincode: companyData?.pincode,
        gst_no: companyData?.gst_no,
        mobile: companyData?.mobile,
        mobile_2: companyData?.mobile_2,
        mobile_3: companyData?.mobile_3,
      },
    };

    setPrintManifestData(printData);
    setPrintDialogOpen(true);
  };

  if (!selectedCompany) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Please select a company first</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
            <Package className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Manifest Entry</h1>
            <p className="text-muted-foreground">Create new manifest to group LRs for dispatch</p>
          </div>
        </div>

        {/* Manifest Entry Form */}
        <Card>
          <CardHeader>
            <CardTitle>New Manifest</CardTitle>
            <CardDescription>
              Enter vehicle details and select LRs to include in this manifest
            </CardDescription>
          </CardHeader>
          <CardContent>
            {manifestNumber ? (
              <ManifestForm
                key={`${formKey}-${manifestNumber}`}
                availableLRs={availableLRs}
                vendors={vendors}
                onSubmit={handleSubmit}
                isSubmitting={createMutation.isPending}
                initialData={{ manifest_number: manifestNumber }}
              />
            ) : (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                Loading manifest number...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Manifests */}
        <Card className="flex flex-col flex-1 min-h-0">
          <CardHeader className="flex-shrink-0">
            <CardTitle>Recent Manifests</CardTitle>
            <CardDescription>Last 50 manifests created</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 overflow-hidden">
            <div className="min-h-[250px] max-h-[calc(100vh-450px)] overflow-y-scroll overflow-x-scroll border rounded-lg">
              <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead className="min-w-[130px]">
                    Manifest No.
                    <ColumnFilter
                      value={manifestFilters.manifest_number}
                      onChange={(v) => handleManifestFilterChange('manifest_number', v)}
                      placeholder="Filter..."
                      suggestions={[...new Set(recentManifests.map((m: any) => m.manifest_number).filter(Boolean))]}
                    />
                  </TableHead>
                  <TableHead className="min-w-[110px]">
                    Date
                    <ColumnFilter
                      value={manifestFilters.date}
                      onChange={(v) => handleManifestFilterChange('date', v)}
                      placeholder="dd/mm/yyyy"
                    />
                  </TableHead>
                  <TableHead className="min-w-[120px]">
                    Vehicle
                    <ColumnFilter
                      value={manifestFilters.vehicle_number}
                      onChange={(v) => handleManifestFilterChange('vehicle_number', v)}
                      placeholder="Filter..."
                      suggestions={[...new Set(recentManifests.map((m: any) => m.vehicle_number).filter(Boolean))]}
                    />
                  </TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead className="min-w-[100px] text-right">
                    LRs
                    <ColumnFilter
                      value={manifestFilters.lr_number}
                      onChange={(v) => handleManifestFilterChange('lr_number', v)}
                      placeholder="Filter..."
                      suggestions={[...new Set(recentManifests.flatMap((m: any) => m.manifest_items?.map((item: any) => item.lrs?.lr_number) || []).filter(Boolean))]}
                    />
                  </TableHead>
                  <TableHead className="text-center sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredManifests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      {Object.values(manifestFilters).some(v => v.trim()) 
                        ? 'No manifests match your filters' 
                        : 'No manifests created yet'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredManifests.map((manifest: any) => (
                    <TableRow key={manifest.id}>
                      <TableCell className="font-medium">{manifest.manifest_number}</TableCell>
                      <TableCell>{format(new Date(manifest.manifest_date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>{manifest.vehicle_number}</TableCell>
                      <TableCell>{manifest.driver_name || '-'}</TableCell>
                      <TableCell>{manifest.destination || '-'}</TableCell>
                      <TableCell className="text-right">
                        {manifest.manifest_items?.length || 0}
                      </TableCell>
                      <TableCell className="text-center sticky right-0 bg-card z-10 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                        <TooltipProvider>
                          <div className="flex items-center justify-center gap-1">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEditManifest(manifest)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Edit Manifest</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handlePrintManifest(manifest)}
                                >
                                  <Printer className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Print Manifest</TooltipContent>
                            </Tooltip>
                            {isSuperAdmin && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                      setDeletingManifest(manifest);
                                      setDeleteDialogOpen(true);
                                    }}
                                    className="text-destructive hover:text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Delete Manifest Permanently</TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        </TooltipProvider>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Print Dialog */}
      <ManifestPrintDialog
        open={printDialogOpen}
        onOpenChange={setPrintDialogOpen}
        data={printManifestData}
      />

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => {
        setEditDialogOpen(open);
        if (!open) {
          setEditManifestData(null);
        }
      }}>
        <DialogContent className="max-w-[900px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Manifest - {editManifestData?.manifest_number}</DialogTitle>
          </DialogHeader>
          {editManifestData && (
            <ManifestForm
              key={editFormKey}
              availableLRs={[
                ...availableLRs,
              ]}
              vendors={vendors}
              onSubmit={handleEditSubmit}
              isSubmitting={updateMutation.isPending}
              initialData={editManifestData}
              isEdit
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Manifest Dialog (Super Admin) */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete Manifest {deletingManifest?.manifest_number}?</AlertDialogTitle>
            <AlertDialogDescription>
              This action is irreversible. The manifest and all its LR links will be permanently deleted. The LRs themselves will not be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingManifest(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteManifestMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteManifestMutation.isPending}
            >
              {deleteManifestMutation.isPending ? 'Deleting...' : 'Delete Permanently'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
