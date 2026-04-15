import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Search, Loader2, Truck, Upload, Eye, FileText } from 'lucide-react';
import { VendorForm, VendorFormValues } from '@/components/masters/VendorForm';
import { CSVUpload } from '@/components/masters/CSVUpload';

export default function VendorMaster() {
  const { selectedCompany, isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<any>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingVendor, setDeletingVendor] = useState<any>(null);

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['vendors', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .eq('company_id', selectedCompany.id)
        .order('vendor_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany?.id,
  });

  const createMutation = useMutation({
    mutationFn: async (values: VendorFormValues) => {
      if (!selectedCompany?.id) throw new Error('No company selected');
      const code = `V${String(vendors.length + 1).padStart(4, '0')}`;
      const { error } = await supabase.from('vendors').insert({
        company_id: selectedCompany.id,
        vendor_code: code,
        vendor_name: values.vendor_name,
        vendor_type: values.vendor_type || null,
        vehicle_number: values.vendor_type === 'Local Carting' ? (values.vehicle_number || null) : null,
        vehicle_type: values.vendor_type === 'Local Carting' ? (values.vehicle_type || null) : null,
        address_line_1: values.address_line_1 || null,
        address_line_2: values.address_line_2 || null,
        address_line_3: values.address_line_3 || null,
        city: values.city || null,
        pincode: values.pincode || null,
        state: values.state || null,
        contact_name: values.contact_name || null,
        mobile: values.mobile || null,
        contact_name_2: values.contact_name_2 || null,
        mobile_2: values.mobile_2 || null,
        pan_no: values.pan_no || null,
        gst_no: values.gst_no || null,
        bank_name: values.bank_name || null,
        bank_account_no: values.bank_account_no || null,
        bank_ifsc: values.bank_ifsc || null,
        bank_branch: values.bank_branch || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Vendor created successfully');
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      setDialogOpen(false);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (values: VendorFormValues) => {
      if (!editingVendor) throw new Error('No vendor selected');
      const { error } = await supabase.from('vendors').update({
        vendor_name: values.vendor_name,
        vendor_type: values.vendor_type || null,
        vehicle_number: values.vendor_type === 'Local Carting' ? (values.vehicle_number || null) : null,
        vehicle_type: values.vendor_type === 'Local Carting' ? (values.vehicle_type || null) : null,
        address_line_1: values.address_line_1 || null,
        address_line_2: values.address_line_2 || null,
        address_line_3: values.address_line_3 || null,
        city: values.city || null,
        pincode: values.pincode || null,
        state: values.state || null,
        contact_name: values.contact_name || null,
        mobile: values.mobile || null,
        contact_name_2: values.contact_name_2 || null,
        mobile_2: values.mobile_2 || null,
        pan_no: values.pan_no || null,
        gst_no: values.gst_no || null,
        bank_name: values.bank_name || null,
        bank_account_no: values.bank_account_no || null,
        bank_ifsc: values.bank_ifsc || null,
        bank_branch: values.bank_branch || null,
        is_active: values.is_active,
      } as any).eq('id', editingVendor.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Vendor updated successfully');
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      setDialogOpen(false);
      setEditingVendor(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!deletingVendor) throw new Error('No vendor');
      const { error } = await supabase.from('vendors').delete().eq('id', deletingVendor.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Vendor deleted');
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      setDeleteDialogOpen(false);
      setDeletingVendor(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const handleDeclarationUpload = async (vendorId: string, file: File) => {
    const filePath = `declarations/${selectedCompany?.id}/${vendorId}/${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from('pod-uploads')
      .upload(filePath, file, { upsert: true });
    if (uploadError) {
      toast.error('Upload failed: ' + uploadError.message);
      return;
    }
    await supabase.from('vendors').update({ declaration_path: filePath }).eq('id', vendorId);
    queryClient.invalidateQueries({ queryKey: ['vendors'] });
    toast.success('Declaration uploaded');
  };

  const filteredVendors = vendors.filter((v: any) =>
    v.vendor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.vendor_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.gst_no?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.pan_no?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (values: VendorFormValues) => {
    if (editingVendor) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  };

  const csvTemplateHeaders = ['Vendor Name', 'Vendor Type', 'Vehicle Number', 'Vehicle Type', 'Address Line 1', 'Address Line 2', 'Address Line 3', 'City', 'Pincode', 'State', 'Contact Name', 'Mobile', 'Contact Name 2', 'Mobile 2', 'PAN No', 'GST No', 'Bank Name', 'Bank Account No', 'Bank IFSC', 'Bank Branch'];

  const csvSampleData = [
    { 'Vendor Name': 'Sample Transport', 'Vendor Type': 'FTL', 'Vehicle Number': '', 'Vehicle Type': '', 'Address Line 1': '123 Main St', 'Address Line 2': '', 'Address Line 3': '', 'City': 'Mumbai', 'Pincode': '400001', 'State': 'Maharashtra', 'Contact Name': 'John', 'Mobile': '9876543210', 'Contact Name 2': '', 'Mobile 2': '', 'PAN No': 'ABCDE1234F', 'GST No': '22AAAAA0000A1Z5', 'Bank Name': 'SBI', 'Bank Account No': '1234567890', 'Bank IFSC': 'SBIN0001234', 'Bank Branch': 'Main Branch' },
    { 'Vendor Name': 'Local Cart Agent', 'Vendor Type': 'Local Carting', 'Vehicle Number': 'MH12AB1234', 'Vehicle Type': 'Tata Ace', 'Address Line 1': '456 Road', 'Address Line 2': '', 'Address Line 3': '', 'City': 'Pune', 'Pincode': '411001', 'State': 'Maharashtra', 'Contact Name': 'Raj', 'Mobile': '9876543211', 'Contact Name 2': '', 'Mobile 2': '', 'PAN No': '', 'GST No': '', 'Bank Name': '', 'Bank Account No': '', 'Bank IFSC': '', 'Bank Branch': '' },
  ];

  const handleCSVUpload = async (data: Record<string, string>[], onProgress?: (current: number, total: number) => void): Promise<{ success: number; errors: string[] }> => {
    if (!selectedCompany?.id) return { success: 0, errors: ['No company selected'] };
    let success = 0;
    const errors: string[] = [];

    for (let i = 0; i < data.length; i++) {
      onProgress?.(i + 1, data.length);
      const row = data[i];
      const rowNum = i + 2;
      const vendorName = row['Vendor Name']?.trim();
      const vendorType = row['Vendor Type']?.trim() || '';
      const vehicleNumber = row['Vehicle Number']?.trim() || '';

      if (!vendorName) {
        errors.push(`Row ${rowNum}: Vendor Name is required`);
        continue;
      }

      const validTypes = ['FTL', 'PTL', 'Both', 'Local Carting', ''];
      if (vendorType && !validTypes.includes(vendorType)) {
        errors.push(`Row ${rowNum}: Invalid Vendor Type "${vendorType}". Use FTL, PTL, Both, or Local Carting`);
        continue;
      }

      if (vendorType === 'Local Carting' && !vehicleNumber) {
        errors.push(`Row ${rowNum}: Vehicle Number is required for Local Carting vendor "${vendorName}"`);
        continue;
      }

      const code = `V${String(vendors.length + success + 1).padStart(4, '0')}`;
      const { error } = await supabase.from('vendors').insert({
        company_id: selectedCompany.id,
        vendor_code: code,
        vendor_name: vendorName,
        vendor_type: vendorType || null,
        vehicle_number: vendorType === 'Local Carting' ? vehicleNumber : null,
        vehicle_type: vendorType === 'Local Carting' ? (row['Vehicle Type']?.trim() || null) : null,
        address_line_1: row['Address Line 1']?.trim() || null,
        address_line_2: row['Address Line 2']?.trim() || null,
        address_line_3: row['Address Line 3']?.trim() || null,
        city: row['City']?.trim() || null,
        pincode: row['Pincode']?.trim() || null,
        state: row['State']?.trim() || null,
        contact_name: row['Contact Name']?.trim() || null,
        mobile: row['Mobile']?.trim() || null,
        contact_name_2: row['Contact Name 2']?.trim() || null,
        mobile_2: row['Mobile 2']?.trim() || null,
        pan_no: row['PAN No']?.trim() || null,
        gst_no: row['GST No']?.trim() || null,
        bank_name: row['Bank Name']?.trim() || null,
        bank_account_no: row['Bank Account No']?.trim() || null,
        bank_ifsc: row['Bank IFSC']?.trim() || null,
        bank_branch: row['Bank Branch']?.trim() || null,
      } as any);

      if (error) {
        errors.push(`Row ${rowNum}: ${error.message}`);
      } else {
        success++;
      }
    }

    queryClient.invalidateQueries({ queryKey: ['vendors'] });
    return { success, errors };
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
              <Truck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Vendor Master</h1>
              <p className="text-muted-foreground">Manage transport vendors for {selectedCompany?.company_name}</p>
            </div>
          </div>
          <Button onClick={() => { setEditingVendor(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" /> Add Vendor
          </Button>
        </div>

        <Tabs defaultValue="list" className="w-full">
          <TabsList>
            <TabsTrigger value="list">Vendor List</TabsTrigger>
            <TabsTrigger value="csv"><FileText className="h-4 w-4 mr-1" /> CSV Upload</TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search vendors..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : filteredVendors.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No vendors found</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Code</TableHead>
                          <TableHead>Vendor Name</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Vehicle No.</TableHead>
                          <TableHead>Vehicle Type</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>Mobile</TableHead>
                          <TableHead>PAN</TableHead>
                          <TableHead>GST</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-center sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredVendors.map((vendor: any) => (
                          <TableRow key={vendor.id}>
                            <TableCell className="font-mono">{vendor.vendor_code}</TableCell>
                            <TableCell className="font-medium">{vendor.vendor_name}</TableCell>
                            <TableCell>
                              {vendor.vendor_type ? (
                                <Badge variant="outline">{vendor.vendor_type}</Badge>
                              ) : '-'}
                            </TableCell>
                            <TableCell className="font-mono">{vendor.vehicle_number || '-'}</TableCell>
                            <TableCell>{vendor.vehicle_type || '-'}</TableCell>
                            <TableCell>{vendor.contact_name || '-'}</TableCell>
                            <TableCell>{vendor.mobile || '-'}</TableCell>
                            <TableCell>{vendor.pan_no || '-'}</TableCell>
                            <TableCell>{vendor.gst_no || '-'}</TableCell>
                            <TableCell>
                              <Badge variant={vendor.is_active ? 'default' : 'secondary'}>
                                {vendor.is_active ? 'Active' : 'Inactive'}
                              </Badge>
                            </TableCell>
                            <TableCell className="sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                              <div className="flex items-center justify-center gap-1">
                                <Button variant="ghost" size="icon" onClick={() => { setEditingVendor(vendor); setDialogOpen(true); }}>
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <label className="cursor-pointer">
                                  <input
                                    type="file"
                                    className="hidden"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) handleDeclarationUpload(vendor.id, file);
                                      e.target.value = '';
                                    }}
                                  />
                                  <Button variant="ghost" size="icon" asChild>
                                    <span><Upload className="h-4 w-4" /></span>
                                  </Button>
                                </label>
                                {vendor.declaration_path && (
                                  <Button variant="ghost" size="icon" onClick={async () => {
                                    const { data } = await supabase.storage.from('pod-uploads').createSignedUrl(vendor.declaration_path, 3600);
                                    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
                                  }}>
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                )}
                                {isSuperAdmin && (
                                  <Button variant="ghost" size="icon" className="text-destructive" onClick={() => { setDeletingVendor(vendor); setDeleteDialogOpen(true); }}>
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="csv">
            <Card>
              <CardHeader>
                <CardTitle>Import Vendors via CSV</CardTitle>
                <CardDescription>Download the template, fill in vendor data, and upload to bulk import.</CardDescription>
              </CardHeader>
              <CardContent>
                <CSVUpload
                  templateHeaders={csvTemplateHeaders}
                  templateFileName="vendor_master_template.csv"
                  onUpload={handleCSVUpload}
                  sampleData={csvSampleData}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditingVendor(null); }}>
        <DialogContent className="max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingVendor ? 'Edit Vendor' : 'Add Vendor'}</DialogTitle>
          </DialogHeader>
          <VendorForm
            onSubmit={handleSubmit}
            isSubmitting={createMutation.isPending || updateMutation.isPending}
            initialData={editingVendor}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Vendor {deletingVendor?.vendor_name}?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteMutation.mutate()} className="bg-destructive text-destructive-foreground">
              {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
