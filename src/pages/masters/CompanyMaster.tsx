import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { CompanyForm, type CompanyFormData } from '@/components/masters/CompanyForm';
import { CSVUpload } from '@/components/masters/CSVUpload';
import {
  Building2,
  Plus,
  Search,
  Edit2,
  ToggleLeft,
  ToggleRight,
  FileText,
  Upload,
  FormInput,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function CompanyMaster() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch companies
  const { data: companies = [], isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .order('company_name');
      if (error) throw error;
      return data;
    },
  });

  // Create company mutation
  const createMutation = useMutation({
    mutationFn: async (formData: CompanyFormData) => {
      // Generate company code
      const { data: codeData } = await supabase.rpc('generate_company_code', {
        company_name: formData.company_name,
      });

      const { data: result, error } = await supabase
        .from('companies')
        .insert({
          company_name: formData.company_name,
          company_code: codeData || 'XXX00001',
          gst_no: formData.gst_no || null,
          cin_no: formData.cin_no || null,
          address_line_1: formData.address_line_1,
          address_line_2: formData.address_line_2 || null,
          address_line_3: formData.address_line_3 || null,
          pincode: formData.pincode,
          city: formData.city || null,
          state: formData.state || null,
          contact_person: formData.contact_person,
          mobile: formData.mobile,
          email: formData.email || null,
          product_type: formData.product_type || null,
          is_active: formData.is_active,
          bank_name: formData.bank_name || null,
          bank_account_no: formData.bank_account_no || null,
          bank_ifsc: formData.bank_ifsc || null,
          bank_branch: formData.bank_branch || null,
          upi_id: formData.upi_id || null,
          upi_qr_path: formData.upi_qr_path || null,
        })
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast({ title: 'Company Created', description: 'Company has been added successfully.' });
      setIsDialogOpen(false);
      setEditingCompany(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create company.',
        variant: 'destructive',
      });
    },
  });

  // Update company mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CompanyFormData }) => {
      const { error } = await supabase
        .from('companies')
        .update(data)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast({ title: 'Company Updated', description: 'Company has been updated successfully.' });
      setIsDialogOpen(false);
      setEditingCompany(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update company.',
        variant: 'destructive',
      });
    },
  });

  // Toggle active status
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('companies')
        .update({ is_active })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast({ title: 'Status Updated', description: 'Company status has been changed.' });
    },
  });

  const handleSubmit = async (data: CompanyFormData) => {
    if (editingCompany) {
      await updateMutation.mutateAsync({ id: editingCompany.id, data });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  const handleEdit = (company: any) => {
    setEditingCompany(company);
    setIsDialogOpen(true);
  };

  const handleCSVUpload = async (
    data: Record<string, string>[],
    onProgress?: (current: number, total: number) => void
  ): Promise<{ success: number; errors: string[] }> => {
    let success = 0;
    const errors: string[] = [];

    for (let i = 0; i < data.length; i++) {
      onProgress?.(i + 1, data.length);
      const row = data[i];
      try {
        const { error } = await supabase.from('companies').insert({
          company_name: row['Company Name'] || row['company_name'],
          gst_no: row['GST Number'] || row['gst_no'] || null,
          cin_no: row['CIN Number'] || row['cin_no'] || null,
          address_line_1: row['Address Line 1'] || row['address_line_1'],
          address_line_2: row['Address Line 2'] || row['address_line_2'] || null,
          address_line_3: row['Address Line 3'] || row['address_line_3'] || null,
          pincode: row['Pincode'] || row['pincode'],
          city: row['City'] || row['city'] || null,
          state: row['State'] || row['state'] || null,
          contact_person: row['Contact Person'] || row['contact_person'],
          mobile: row['Mobile'] || row['mobile'],
          email: row['Email'] || row['email'] || null,
          product_type: row['Product Type'] || row['product_type'] || null,
          company_code: '', // Will be generated
        });

        if (error) {
          errors.push(`Row ${i + 2}: ${error.message}`);
        } else {
          success++;
        }
      } catch (err: any) {
        errors.push(`Row ${i + 2}: ${err.message}`);
      }
    }

    queryClient.invalidateQueries({ queryKey: ['companies'] });
    return { success, errors };
  };

  const filteredCompanies = companies.filter(
    (company: any) =>
      company.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.company_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (company.gst_no && company.gst_no.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const csvHeaders = [
    'Company Name',
    'GST Number',
    'CIN Number',
    'Address Line 1',
    'Address Line 2',
    'Address Line 3',
    'Pincode',
    'City',
    'State',
    'Contact Person',
    'Mobile',
    'Email',
    'Product Type',
  ];

  const sampleCSVData = [
    {
      'Company Name': 'Sample Transport Co',
      'GST Number': '27AABCS1234P1Z5',
      'CIN Number': '',
      'Address Line 1': '123 Main Street',
      'Address Line 2': 'Industrial Area',
      'Address Line 3': '',
      'Pincode': '400001',
      'City': 'Mumbai',
      'State': 'Maharashtra',
      'Contact Person': 'John Doe',
      'Mobile': '9876543210',
      'Email': 'john@sample.com',
      'Product Type': 'General Cargo',
    },
  ];

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Building2 className="h-6 w-6 text-primary" />
              Company Master
            </h1>
            <p className="text-muted-foreground">Manage company profiles and settings</p>
          </div>
          <Button onClick={() => { setEditingCompany(null); setIsDialogOpen(true); }} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Company
          </Button>
        </div>

        {/* Tabs for different input modes */}
        <Tabs defaultValue="list" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="list" className="gap-2">
              <FileText className="h-4 w-4" />
              Company List
            </TabsTrigger>
            <TabsTrigger value="manual" className="gap-2">
              <FormInput className="h-4 w-4" />
              Manual Entry
            </TabsTrigger>
            <TabsTrigger value="csv" className="gap-2">
              <Upload className="h-4 w-4" />
              Upload
            </TabsTrigger>
          </TabsList>

          {/* Company List Tab */}
          <TabsContent value="list" className="mt-6">
            <div className="dashboard-card">
              {/* Search */}
              <div className="flex items-center gap-4 mb-6">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search companies..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {filteredCompanies.length} of {companies.length} companies
                </p>
              </div>

              {/* Table */}
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : filteredCompanies.length === 0 ? (
                <div className="text-center py-8">
                  <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No companies found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Company Name</TableHead>
                        <TableHead>GST Number</TableHead>
                        <TableHead>City</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Mobile</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCompanies.map((company: any) => (
                        <TableRow key={company.id}>
                          <TableCell className="font-mono text-sm">{company.company_code}</TableCell>
                          <TableCell className="font-medium">{company.company_name}</TableCell>
                          <TableCell className="font-mono text-sm">{company.gst_no || '-'}</TableCell>
                          <TableCell>{company.city || '-'}</TableCell>
                          <TableCell>{company.contact_person}</TableCell>
                          <TableCell>{company.mobile}</TableCell>
                          <TableCell>
                            <span className={`status-badge ${company.is_active ? 'delivered' : 'cancelled'}`}>
                              {company.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEdit(company)}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  toggleActiveMutation.mutate({
                                    id: company.id,
                                    is_active: !company.is_active,
                                  })
                                }
                              >
                                {company.is_active ? (
                                  <ToggleRight className="h-4 w-4 text-success" />
                                ) : (
                                  <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Manual Entry Tab */}
          <TabsContent value="manual" className="mt-6">
            <CompanyForm
              onSubmit={handleSubmit}
              isLoading={createMutation.isPending}
              submitLabel="Create Company"
            />
          </TabsContent>

          {/* Upload Tab */}
          <TabsContent value="csv" className="mt-6">
            <CSVUpload
              templateHeaders={csvHeaders}
              templateFileName="company_template.csv"
              onUpload={handleCSVUpload}
              sampleData={sampleCSVData}
            />
          </TabsContent>
        </Tabs>

        {/* Edit Dialog */}
        <Dialog open={isDialogOpen && !!editingCompany} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Company</DialogTitle>
            </DialogHeader>
            {editingCompany && (
              <CompanyForm
                initialData={editingCompany}
                onSubmit={handleSubmit}
                isLoading={updateMutation.isPending}
                submitLabel="Update Company"
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
