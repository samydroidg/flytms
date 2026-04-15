import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ConsigneeForm, ConsigneeFormData } from '@/components/masters/ConsigneeForm';
import { CSVUpload } from '@/components/masters/CSVUpload';
import { Search, Edit, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react';

export default function ConsigneeMaster() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { selectedCompany } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingConsignee, setEditingConsignee] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { data: consignees, isLoading } = useQuery({
    queryKey: ['consignees', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const { data, error } = await supabase
        .from('consignees')
        .select('*')
        .eq('company_id', selectedCompany.id)
        .order('consignee_name');
      if (error) throw error;
      return data;
    },
    enabled: !!selectedCompany?.id,
  });

  const generateCode = async () => {
    const prefix = 'CNE';
    const { data } = await supabase
      .from('consignees')
      .select('consignee_code')
      .eq('company_id', selectedCompany?.id)
      .like('consignee_code', `${prefix}%`)
      .order('consignee_code', { ascending: false })
      .limit(1);
    
    const lastNum = data?.[0]?.consignee_code 
      ? parseInt(data[0].consignee_code.replace(prefix, '')) 
      : 0;
    return `${prefix}${String(lastNum + 1).padStart(5, '0')}`;
  };

  const createMutation = useMutation({
    mutationFn: async (formData: ConsigneeFormData) => {
      const code = await generateCode();
      const insertData = {
        consignee_code: code,
        consignee_name: formData.consignee_name,
        name_hi: (formData as any).name_hi || null,
        gst_no: formData.gst_no || null,
        contact_name: formData.contact_name || null,
        mobile: formData.mobile || null,
        email: formData.email || null,
        address: formData.address || null,
        pincode: formData.pincode || null,
        city: formData.city || null,
        state: formData.state || null,
        is_active: formData.is_active,
        company_id: selectedCompany?.id!,
      };
      const { error } = await supabase.from('consignees').insert(insertData);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consignees'] });
      toast({ title: 'Success', description: 'Consignee created successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ConsigneeFormData }) => {
      const { error } = await supabase
        .from('consignees')
        .update({ ...data, name_hi: (data as any).name_hi || null })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consignees'] });
      setIsEditDialogOpen(false);
      toast({ title: 'Success', description: 'Consignee updated successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('consignees')
        .update({ is_active })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consignees'] });
      toast({ title: 'Success', description: 'Status updated' });
    },
  });

  const handleSubmit = async (data: ConsigneeFormData) => {
    await createMutation.mutateAsync(data);
  };

  const handleEdit = (consignee: any) => {
    setEditingConsignee(consignee);
    setIsEditDialogOpen(true);
  };

  const handleCSVUpload = async (data: Record<string, string>[], onProgress?: (current: number, total: number) => void): Promise<{ success: number; errors: string[] }> => {
    let success = 0;
    const errors: string[] = [];

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      onProgress?.(i + 1, data.length);
      try {
        const code = await generateCode();
        const { error } = await supabase.from('consignees').insert({
          consignee_code: code,
          consignee_name: row['Consignee Name'] || '',
          gst_no: row['GST Number'] || null,
          contact_name: row['Contact Name'] || null,
          mobile: row['Mobile'] || null,
          email: row['Email'] || null,
          address: row['Address'] || null,
          pincode: row['Pincode'] || null,
          city: row['City'] || null,
          state: row['State'] || null,
          is_active: true,
          company_id: selectedCompany?.id,
        });
        if (error) throw error;
        success++;
      } catch (error: any) {
        errors.push(`Row ${i + 2}: ${error.message}`);
      }
    }

    queryClient.invalidateQueries({ queryKey: ['consignees'] });
    return { success, errors };
  };

  const filteredConsignees = consignees?.filter((c) =>
    c.consignee_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.consignee_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ((c as any).name_hi || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const csvHeaders = ['Consignee Name', 'GST Number', 'Contact Name', 'Mobile', 'Email', 'Address', 'Pincode', 'City', 'State'];
  const sampleData = [
    { 'Consignee Name': 'XYZ Industries', 'GST Number': '27BBBBB0000B1Z5', 'Contact Name': 'Jane Smith', 'Mobile': '9876543211', 'Email': 'jane@xyz.com', 'Address': '456 Park Ave', 'Pincode': '400002', 'City': 'Mumbai', 'State': 'Maharashtra' },
  ];

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Consignee Master</h1>
          <p className="text-muted-foreground">Manage consignees for {selectedCompany?.company_name}</p>
        </div>

        <Tabs defaultValue="list" className="space-y-4">
          <TabsList>
            <TabsTrigger value="list">Consignee List</TabsTrigger>
            <TabsTrigger value="manual">Manual Entry</TabsTrigger>
            <TabsTrigger value="csv">Upload</TabsTrigger>
          </TabsList>

          <TabsContent value="list">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>All Consignees</CardTitle>
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search consignees..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>GST No</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>City</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-center sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredConsignees?.map((consignee) => (
                        <TableRow key={consignee.id}>
                          <TableCell className="font-mono">{consignee.consignee_code}</TableCell>
                          <TableCell>
                            <div>{consignee.consignee_name}</div>
                            {(consignee as any).name_hi && (
                              <div className="text-xs text-muted-foreground font-hindi">{(consignee as any).name_hi}</div>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{consignee.gst_no || '-'}</TableCell>
                          <TableCell>{consignee.contact_name || '-'}</TableCell>
                          <TableCell>{consignee.city || '-'}</TableCell>
                          <TableCell>
                            <Badge variant={consignee.is_active ? 'default' : 'secondary'}>
                              {consignee.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell className="sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                            <div className="flex gap-2">
                              <Button variant="ghost" size="icon" onClick={() => handleEdit(consignee)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => toggleStatusMutation.mutate({ id: consignee.id, is_active: !consignee.is_active })}
                              >
                                {consignee.is_active ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {filteredConsignees?.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                            No consignees found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="manual">
            <Card>
              <CardHeader>
                <CardTitle>Add New Consignee</CardTitle>
              </CardHeader>
              <CardContent>
                <ConsigneeForm onSubmit={handleSubmit} isLoading={createMutation.isPending} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="csv">
            <Card>
              <CardHeader>
                <CardTitle>Bulk Upload Consignees</CardTitle>
              </CardHeader>
              <CardContent>
                <CSVUpload
                  templateHeaders={csvHeaders}
                  templateFileName="consignee_template.csv"
                  onUpload={handleCSVUpload}
                  sampleData={sampleData}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Consignee</DialogTitle>
            </DialogHeader>
            {editingConsignee && (
              <ConsigneeForm
                initialData={editingConsignee}
                onSubmit={async (data) => {
                  await updateMutation.mutateAsync({ id: editingConsignee.id, data });
                }}
                isLoading={updateMutation.isPending}
                submitLabel="Update Consignee"
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
