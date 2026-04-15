import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RateForm, RateFormValues, TownRateEntry, VehicleRateEntry } from '@/components/masters/RateForm';
import { CSVUpload } from '@/components/masters/CSVUpload';
import { toast } from 'sonner';
import { IndianRupee, Plus, Search, Pencil, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { format } from 'date-fns';

const RATE_TYPE_LABELS: Record<string, string> = {
  per_qty_town: 'Per Qty Town-wise',
  per_kms: 'Fixed Vehicle',
  fixed_state: 'State Wise Rate',
  region_wise: 'Region-wise',
};

export default function RateMaster() {
  const { selectedCompany } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<any>(null);

  // Fetch consignors for dropdown
  const { data: consignors = [] } = useQuery({
    queryKey: ['consignors', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('consignors')
        .select('id, consignor_code, consignor_name')
        .eq('company_id', selectedCompany.id)
        .eq('is_active', true)
        .order('consignor_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany,
  });

  // Fetch towns for dropdown
  const { data: towns = [] } = useQuery({
    queryKey: ['towns', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('towns')
        .select('id, town_name, region, pincode, district')
        .eq('company_id', selectedCompany.id)
        .eq('is_active', true)
        .order('town_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany,
  });

  // Fetch rates with consignor info
  const { data: rates = [], isLoading } = useQuery({
    queryKey: ['rates', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('rates')
        .select('*, consignors(consignor_code, consignor_name)')
        .eq('company_id', selectedCompany.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: RateFormValues) => {
      if (!selectedCompany) throw new Error('No company selected');
      const insertData: any = {
        company_id: selectedCompany.id,
        consignor_id: data.consignor_id,
        rate_type: data.rate_type,
        from_location: data.from_location || null,
        to_location: data.to_location || null,
        region: data.region || null,
        rate_per_kg: data.rate_per_kg || null,
        rate_per_box: data.rate_per_box || null,
        rate_per_package: data.rate_per_package || null,
        effective_date: format(data.effective_date, 'yyyy-MM-dd'),
        end_date: format(data.end_date, 'yyyy-MM-dd'),
      };
      const { error } = await supabase.from('rates').insert(insertData);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Rate added successfully!');
      queryClient.invalidateQueries({ queryKey: ['rates'] });
      setIsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast.error(`Failed to add rate: ${error.message}`);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: RateFormValues }) => {
      const updateData: any = {
        consignor_id: data.consignor_id,
        rate_type: data.rate_type,
        from_location: data.from_location || null,
        to_location: data.to_location || null,
        region: data.region || null,
        rate_per_kg: data.rate_per_kg || null,
        rate_per_box: data.rate_per_box || null,
        rate_per_package: data.rate_per_package || null,
        effective_date: format(data.effective_date, 'yyyy-MM-dd'),
        end_date: format(data.end_date, 'yyyy-MM-dd'),
      };
      const { error } = await supabase.from('rates').update(updateData).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Rate updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['rates'] });
      setIsDialogOpen(false);
      setEditingRate(null);
    },
    onError: (error: Error) => {
      toast.error(`Failed to update rate: ${error.message}`);
    },
  });

  // Toggle status mutation
  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { error } = await supabase.from('rates').update({ is_active: !isActive }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Rate status updated!');
      queryClient.invalidateQueries({ queryKey: ['rates'] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to update status: ${error.message}`);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('rates').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Rate deleted successfully!');
      queryClient.invalidateQueries({ queryKey: ['rates'] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete rate: ${error.message}`);
    },
  });

  const handleSubmit = (data: RateFormValues) => {
    if (editingRate) {
      updateMutation.mutate({ id: editingRate.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  // Bulk town rates submission
  const bulkCreateMutation = useMutation({
    mutationFn: async ({ baseData, townRates }: { baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>; townRates: TownRateEntry[] }) => {
      if (!selectedCompany) throw new Error('No company selected');
      const rows = townRates.map((tr) => ({
        company_id: selectedCompany.id,
        consignor_id: baseData.consignor_id,
        rate_type: baseData.rate_type,
        from_location: baseData.from_location || null,
        to_location: tr.town_name,
        region: null,
        rate_per_kg: tr.rate_per_bag || null,
        rate_per_box: tr.rate_per_box || null,
        rate_per_package: null,
        effective_date: format(baseData.effective_date, 'yyyy-MM-dd'),
        end_date: format(baseData.end_date, 'yyyy-MM-dd'),
      }));
      const { error } = await supabase.from('rates').insert(rows as any);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      toast.success(`${vars.townRates.length} town rates added successfully!`);
      queryClient.invalidateQueries({ queryKey: ['rates'] });
      setIsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast.error(`Failed to add town rates: ${error.message}`);
    },
  });

  // Region-wise: single rate for entire region
  const regionCreateMutation = useMutation({
    mutationFn: async ({ baseData, regionRate }: { baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>; regionRate: number }) => {
      if (!selectedCompany) throw new Error('No company selected');
      const insertData = {
        company_id: selectedCompany.id,
        consignor_id: baseData.consignor_id,
        rate_type: baseData.rate_type,
        from_location: null,
        to_location: null,
        region: (baseData as any).region || null,
        rate_per_kg: regionRate,
        rate_per_box: null,
        rate_per_package: null,
        effective_date: format(baseData.effective_date, 'yyyy-MM-dd'),
        end_date: format(baseData.end_date, 'yyyy-MM-dd'),
      };
      const { error } = await supabase.from('rates').insert(insertData as any);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Region rate added successfully!');
      queryClient.invalidateQueries({ queryKey: ['rates'] });
      setIsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast.error(`Failed to add region rate: ${error.message}`);
    },
  });

  const handleTownRatesSubmit = (baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>, townRates: TownRateEntry[]) => {
    bulkCreateMutation.mutate({ baseData, townRates });
  };

  const handleRegionRateSubmit = (baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>, regionRate: number) => {
    regionCreateMutation.mutate({ baseData, regionRate });
  };

  // Vehicle rates bulk submission
  const vehicleCreateMutation = useMutation({
    mutationFn: async ({ baseData, vehicleRates }: { baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>; vehicleRates: VehicleRateEntry[] }) => {
      if (!selectedCompany) throw new Error('No company selected');
      const rows = vehicleRates.map((vr) => ({
        company_id: selectedCompany.id,
        consignor_id: baseData.consignor_id,
        rate_type: baseData.rate_type,
        from_location: vr.from_city || null,
        to_location: vr.to_cities.join(', ') || null,
        region: `${vr.vehicle_type} | ${vr.vehicle_category} | ${vr.weight_guarantee} MT`,
        rate_per_kg: null,
        rate_per_box: null,
        rate_per_package: vr.amount,
        effective_date: format(baseData.effective_date, 'yyyy-MM-dd'),
        end_date: format(baseData.end_date, 'yyyy-MM-dd'),
      }));
      const { error } = await supabase.from('rates').insert(rows as any);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      toast.success(`${vars.vehicleRates.length} vehicle rates added successfully!`);
      queryClient.invalidateQueries({ queryKey: ['rates'] });
      setIsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast.error(`Failed to add vehicle rates: ${error.message}`);
    },
  });

  const handleVehicleRatesSubmit = (baseData: Omit<RateFormValues, 'to_location' | 'rate_per_kg' | 'rate_per_box'>, vehicleRates: VehicleRateEntry[]) => {
    vehicleCreateMutation.mutate({ baseData, vehicleRates });
  };

  const handleEdit = (rate: any) => {
    setEditingRate({
      ...rate,
      consignor_id: rate.consignor_id || '',
      rate_type: rate.rate_type || '',
      region: rate.region || '',
      effective_date: new Date(rate.effective_date),
      end_date: rate.end_date ? new Date(rate.end_date) : undefined,
    });
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    setEditingRate(null);
    setIsDialogOpen(true);
  };

  const handleCSVUpload = async (data: Record<string, string>[], onProgress?: (current: number, total: number) => void): Promise<{ success: number; errors: string[] }> => {
    if (!selectedCompany) return { success: 0, errors: ['No company selected'] };

    let success = 0;
    const errors: string[] = [];

    for (let i = 0; i < data.length; i++) {
      onProgress?.(i + 1, data.length);
      const row = data[i];
      try {
        if (!row.from_location || !row.to_location || !row.effective_date) {
          errors.push(`Row ${i + 1}: From Location, To Location, and Effective Date are required`);
          continue;
        }

        const dateParts = row.effective_date.split('/');
        let effectiveDate: string;
        if (dateParts.length === 3) {
          effectiveDate = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;
        } else {
          effectiveDate = row.effective_date;
        }

        const insertData: any = {
          company_id: selectedCompany.id,
          from_location: row.from_location.trim(),
          to_location: row.to_location.trim(),
          rate_per_kg: row.rate_per_kg ? parseFloat(row.rate_per_kg) : null,
          rate_per_box: row.rate_per_box ? parseFloat(row.rate_per_box) : null,
          rate_per_package: row.fixed_rate ? parseFloat(row.fixed_rate) : null,
          effective_date: effectiveDate,
          rate_type: row.rate_type || 'per_kg_town',
        };

        const { error } = await supabase.from('rates').insert(insertData);
        if (error) throw error;
        success++;
      } catch (error: any) {
        errors.push(`Row ${i + 1}: ${error.message}`);
      }
    }

    if (success > 0) {
      queryClient.invalidateQueries({ queryKey: ['rates'] });
    }

    return { success, errors };
  };

  const csvTemplateHeaders = [
    'from_location',
    'to_location',
    'rate_per_kg',
    'rate_per_box',
    'fixed_rate',
    'effective_date',
    'rate_type',
  ];

  const csvSampleData = [
    {
      from_location: 'Mumbai',
      to_location: 'Delhi',
      rate_per_kg: '15.50',
      rate_per_box: '100',
      fixed_rate: '500',
      effective_date: '01/01/2025',
      rate_type: 'per_kg_town',
    },
  ];

  const filteredRates = rates.filter((rate: any) =>
    rate.from_location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rate.to_location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rate.region?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (rate.consignors as any)?.consignor_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
              <IndianRupee className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Rate Master</h1>
              <p className="text-muted-foreground">Manage consignor-wise rates</p>
            </div>
          </div>
          <Button onClick={handleAdd}>
            <Plus className="h-4 w-4 mr-2" />
            Add Rate
          </Button>
        </div>

        {/* Tabs for List and Upload */}
        <Tabs defaultValue="list" className="w-full">
          <TabsList>
            <TabsTrigger value="list">Rate List</TabsTrigger>
            <TabsTrigger value="csv">Upload</TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            <Card>
              <CardHeader>
                <CardTitle>Rates</CardTitle>
                <CardDescription>View and manage rates for {selectedCompany.company_name}</CardDescription>
              </CardHeader>
              <CardContent>
                {/* Search */}
                <div className="flex items-center gap-2 mb-4">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by location, consignor..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>

                {/* Table */}
                <div className="border rounded-lg overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Consignor</TableHead>
                        <TableHead>Rate Type</TableHead>
                        <TableHead>From</TableHead>
                        <TableHead>To / Region</TableHead>
                        <TableHead className="text-right">Rate/Kg</TableHead>
                        <TableHead className="text-right">Rate/Box</TableHead>
                        <TableHead className="text-right">Fixed</TableHead>
                        <TableHead>Effective</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {isLoading ? (
                        <TableRow>
                          <TableCell colSpan={10} className="text-center py-8">
                            Loading...
                          </TableCell>
                        </TableRow>
                      ) : filteredRates.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                            No rates found
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredRates.map((rate: any) => (
                          <TableRow key={rate.id}>
                            <TableCell className="font-medium font-hindi">
                              {(rate.consignors as any)?.consignor_name || '-'}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {RATE_TYPE_LABELS[rate.rate_type] || rate.rate_type || '-'}
                              </Badge>
                            </TableCell>
                            <TableCell>{rate.from_location || '-'}</TableCell>
                            <TableCell>{rate.region || rate.to_location || '-'}</TableCell>
                            <TableCell className="text-right">
                              {rate.rate_per_kg ? `₹${Number(rate.rate_per_kg).toFixed(2)}` : '-'}
                            </TableCell>
                            <TableCell className="text-right">
                              {rate.rate_per_box ? `₹${Number(rate.rate_per_box).toFixed(2)}` : '-'}
                            </TableCell>
                            <TableCell className="text-right">
                              {rate.rate_per_package ? `₹${Number(rate.rate_per_package).toFixed(2)}` : '-'}
                            </TableCell>
                            <TableCell>{format(new Date(rate.effective_date), 'dd/MM/yyyy')}</TableCell>
                            <TableCell>
                              <Badge variant={rate.is_active ? 'default' : 'secondary'}>
                                {rate.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                              <div className="flex items-center justify-end gap-1">
                                <Button variant="ghost" size="icon" onClick={() => handleEdit(rate)}>
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => toggleMutation.mutate({ id: rate.id, isActive: rate.is_active })}
                                >
                                  {rate.is_active ? (
                                    <ToggleRight className="h-4 w-4 text-green-600" />
                                  ) : (
                                    <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon">
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Rate</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete this rate? This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => deleteMutation.mutate(rate.id)}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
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

          <TabsContent value="csv">
            <Card>
              <CardHeader>
                <CardTitle>Upload</CardTitle>
                <CardDescription>Bulk import rates from CSV file</CardDescription>
              </CardHeader>
              <CardContent>
                <CSVUpload
                  templateHeaders={csvTemplateHeaders}
                  templateFileName="rate_master_template.csv"
                  onUpload={handleCSVUpload}
                  sampleData={csvSampleData}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingRate ? 'Edit Rate' : 'Add New Rate'}</DialogTitle>
            </DialogHeader>
            <RateForm
              onSubmit={handleSubmit}
              onSubmitTownRates={handleTownRatesSubmit}
              onSubmitRegionRate={handleRegionRateSubmit}
              onSubmitVehicleRates={handleVehicleRatesSubmit}
              onCancel={() => {
                setIsDialogOpen(false);
                setEditingRate(null);
              }}
              initialData={editingRate}
              isSubmitting={createMutation.isPending || updateMutation.isPending || bulkCreateMutation.isPending || regionCreateMutation.isPending || vehicleCreateMutation.isPending}
              consignors={consignors}
              towns={towns}
            />
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
