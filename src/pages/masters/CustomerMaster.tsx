import React, { useState, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { CustomerForm, CustomerFormData } from '@/components/masters/CustomerForm';
import { CSVUpload } from '@/components/masters/CSVUpload';
import { Search, Loader2, Save, X, ToggleLeft, ToggleRight, Wand2, Trash2 } from 'lucide-react';
import { useTransliterate } from '@/hooks/useTransliterate';
import { ColumnFilter } from '@/components/operations/ColumnFilter';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface UnifiedCustomer {
  id: string;
  code: string;
  name: string;
  name_hi: string | null;
  gst_no: string | null;
  contact_name: string | null;
  mobile: string | null;
  email: string | null;
  contact_name_2: string | null;
  mobile_2: string | null;
  email_2: string | null;
  contact_name_3: string | null;
  mobile_3: string | null;
  email_3: string | null;
  address: string | null;
  pincode: string | null;
  city: string | null;
  state: string | null;
  is_active: boolean;
  consignor_id: string | null;
  consignee_id: string | null;
}

interface EditRow {
  name: string;
  name_hi: string;
  gst_no: string;
  contact_name: string;
  mobile: string;
  email: string;
  city: string;
  state: string;
  address: string;
  pincode: string;
}

export default function CustomerMaster() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { selectedCompany } = useAuth();
  const { transliterate, loading: transliterateLoading } = useTransliterate();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRow, setEditRow] = useState<EditRow | null>(null);
  const editRowRef = React.useRef<HTMLTableRowElement | null>(null);
  const [deleteCustomer, setDeleteCustomer] = useState<UnifiedCustomer | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [columnFilters, setColumnFilters] = useState({
    name: '', city: '', state: '', gst_no: '', contact_name: '',
  });

  // Fetch both consignors and consignees
  const { data: consignors, isLoading: consignorsLoading } = useQuery({
    queryKey: ['consignors', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const allConsignors = [];
      let from = 0;
      const batchSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('consignors')
          .select('*')
          .eq('company_id', selectedCompany.id)
          .order('consignor_name')
          .range(from, from + batchSize - 1);
        if (error) throw error;
        allConsignors.push(...(data || []));
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }
      return allConsignors;
    },
    enabled: !!selectedCompany?.id,
  });

  const { data: consignees, isLoading: consigneesLoading } = useQuery({
    queryKey: ['consignees', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const allConsignees = [];
      let from = 0;
      const batchSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('consignees')
          .select('*')
          .eq('company_id', selectedCompany.id)
          .order('consignee_name')
          .range(from, from + batchSize - 1);
        if (error) throw error;
        allConsignees.push(...(data || []));
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }
      return allConsignees;
    },
    enabled: !!selectedCompany?.id,
  });




  // Merge consignors and consignees into unified customers list
  const customers = useMemo(() => {
    const customerMap = new Map<string, UnifiedCustomer>();
    consignors?.forEach(c => {
      const key = c.consignor_name.toLowerCase().trim();
      if (!customerMap.has(key)) {
        customerMap.set(key, {
          id: c.id,
          code: c.consignor_code,
          name: c.consignor_name,
          name_hi: c.name_hi ?? null,
          gst_no: c.gst_no,
          contact_name: c.contact_name,
          mobile: c.mobile,
          email: c.email,
          contact_name_2: c.contact_name_2,
          mobile_2: c.mobile_2,
          email_2: c.email_2,
          contact_name_3: c.contact_name_3,
          mobile_3: c.mobile_3,
          email_3: c.email_3,
          address: c.address,
          pincode: c.pincode,
          city: c.city,
          state: c.state,
          is_active: c.is_active ?? true,
          consignor_id: c.id,
          consignee_id: null,
        });
      } else {
        const existing = customerMap.get(key)!;
        existing.consignor_id = c.id;
        // Pick up name_hi if the existing entry doesn't have one
        if (!existing.name_hi && c.name_hi) {
          existing.name_hi = c.name_hi;
        }
      }
    });
    consignees?.forEach(c => {
      const key = c.consignee_name.toLowerCase().trim();
      if (!customerMap.has(key)) {
        customerMap.set(key, {
          id: c.id,
          code: c.consignee_code,
          name: c.consignee_name,
          name_hi: c.name_hi ?? null,
          gst_no: c.gst_no,
          contact_name: c.contact_name,
          mobile: c.mobile,
          email: c.email,
          contact_name_2: c.contact_name_2,
          mobile_2: c.mobile_2,
          email_2: c.email_2,
          contact_name_3: c.contact_name_3,
          mobile_3: c.mobile_3,
          email_3: c.email_3,
          address: c.address,
          pincode: c.pincode,
          city: c.city,
          state: c.state,
          is_active: c.is_active ?? true,
          consignor_id: null,
          consignee_id: c.id,
        });
      } else {
        const existing = customerMap.get(key)!;
        existing.consignee_id = c.id;
        // Pick up name_hi if the existing entry doesn't have one
        if (!existing.name_hi && c.name_hi) {
          existing.name_hi = c.name_hi;
        }
      }
    });
    return Array.from(customerMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [consignors, consignees]);

  const generateCustomerCode = async (customerName: string) => {
    const cleanName = customerName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const prefix = cleanName.substring(0, 3).padEnd(3, 'X');
    const { data: consignorData } = await supabase
      .from('consignors').select('consignor_code')
      .eq('company_id', selectedCompany?.id).like('consignor_code', `${prefix}%`)
      .order('consignor_code', { ascending: false }).limit(1);
    const { data: consigneeData } = await supabase
      .from('consignees').select('consignee_code')
      .eq('company_id', selectedCompany?.id).like('consignee_code', `${prefix}%`)
      .order('consignee_code', { ascending: false }).limit(1);
    const consignorNum = consignorData?.[0]?.consignor_code
      ? parseInt(consignorData[0].consignor_code.replace(prefix, '')) || 0 : 0;
    const consigneeNum = consigneeData?.[0]?.consignee_code
      ? parseInt(consigneeData[0].consignee_code.replace(prefix, '')) || 0 : 0;
    return `${prefix}${String(Math.max(consignorNum, consigneeNum) + 1).padStart(5, '0')}`;
  };

  // Helper to check if a customer with the same name+pincode already exists in this company
  const checkDuplicate = async (customerName: string, pincode: string | null | undefined): Promise<boolean> => {
    if (!selectedCompany?.id) return false;
    const normalizedName = customerName.toLowerCase().trim();
    const normalizedPincode = (pincode || '').trim();
    
    // Check in consignors
    let query = supabase.from('consignors')
      .select('id')
      .eq('company_id', selectedCompany.id)
      .ilike('consignor_name', normalizedName);
    if (normalizedPincode) {
      query = query.eq('pincode', normalizedPincode);
    } else {
      query = query.is('pincode', null);
    }
    const { data: existing } = await query.limit(1);
    return (existing?.length || 0) > 0;
  };

  const createMutation = useMutation({
    mutationFn: async (formData: CustomerFormData) => {
      // Duplicate check: name + pincode within same company
      const isDuplicate = await checkDuplicate(formData.customer_name, formData.pincode);
      if (isDuplicate) {
        throw new Error(`Customer "${formData.customer_name}" with pincode "${formData.pincode || 'empty'}" already exists in this company.`);
      }

      const customerCode = await generateCustomerCode(formData.customer_name);
      const baseData = {
        name_hi: formData.name_hi || null,
        gst_no: formData.gst_no || null,
        contact_name: formData.contact_name || null,
        mobile: formData.mobile || null,
        email: formData.email || null,
        contact_name_2: formData.contact_name_2 || null,
        mobile_2: formData.mobile_2 || null,
        email_2: formData.email_2 || null,
        contact_name_3: formData.contact_name_3 || null,
        mobile_3: formData.mobile_3 || null,
        email_3: formData.email_3 || null,
        address: formData.address || null,
        pincode: formData.pincode || null,
        city: formData.city || null,
        state: formData.state || null,
        is_active: formData.is_active,
        company_id: selectedCompany?.id!,
      };
      const { error: e1 } = await supabase.from('consignors').insert({ ...baseData, consignor_code: customerCode, consignor_name: formData.customer_name });
      if (e1) throw e1;
      const { error: e2 } = await supabase.from('consignees').insert({ ...baseData, consignee_code: customerCode, consignee_name: formData.customer_name });
      if (e2) throw e2;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consignors'] });
      queryClient.invalidateQueries({ queryKey: ['consignees'] });
      toast({ title: 'Success', description: 'Customer created successfully' });
    },
    onError: (error: any) => toast({ title: 'Error', description: error.message, variant: 'destructive' }),
  });

  // Inline row save mutation
  const inlineSaveMutation = useMutation({
    mutationFn: async ({ customer, row }: { customer: UnifiedCustomer; row: EditRow }) => {
      const updateData = {
        name_hi: row.name_hi || null,
        gst_no: row.gst_no || null,
        contact_name: row.contact_name || null,
        mobile: row.mobile || null,
        email: row.email || null,
        address: row.address || null,
        pincode: row.pincode || null,
        city: row.city || null,
        state: row.state || null,
      };
      if (customer.consignor_id) {
        const { error } = await supabase.from('consignors')
          .update({ ...updateData, consignor_name: row.name }).eq('id', customer.consignor_id);
        if (error) throw error;
      }
      if (customer.consignee_id) {
        const { error } = await supabase.from('consignees')
          .update({ ...updateData, consignee_name: row.name }).eq('id', customer.consignee_id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consignors'] });
      queryClient.invalidateQueries({ queryKey: ['consignees'] });
      setEditingId(null);
      setEditRow(null);
      toast({ title: 'Saved', description: 'Customer updated successfully' });
    },
    onError: (error: any) => toast({ title: 'Error', description: error.message, variant: 'destructive' }),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ customer, is_active }: { customer: UnifiedCustomer; is_active: boolean }) => {
      if (customer.consignor_id) {
        const { error } = await supabase.from('consignors').update({ is_active }).eq('id', customer.consignor_id);
        if (error) throw error;
      }
      if (customer.consignee_id) {
        const { error } = await supabase.from('consignees').update({ is_active }).eq('id', customer.consignee_id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consignors'] });
      queryClient.invalidateQueries({ queryKey: ['consignees'] });
      toast({ title: 'Success', description: 'Status updated' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (customer: UnifiedCustomer) => {
      if (customer.consignor_id) {
        const { error } = await supabase.from('consignors').delete().eq('id', customer.consignor_id);
        if (error) throw error;
      }
      if (customer.consignee_id) {
        const { error } = await supabase.from('consignees').delete().eq('id', customer.consignee_id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consignors'] });
      queryClient.invalidateQueries({ queryKey: ['consignees'] });
      setDeleteCustomer(null);
      toast({ title: 'Deleted', description: 'Customer deleted successfully' });
    },
    onError: (error: any) => toast({ title: 'Error', description: error.message, variant: 'destructive' }),
  });

  const selectedCustomers = useMemo(() => customers.filter(c => selectedIds.has(c.id)), [customers, selectedIds]);

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredCustomers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredCustomers.map(c => c.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    for (const customer of selectedCustomers) {
      if (customer.consignor_id) {
        await supabase.from('consignors').delete().eq('id', customer.consignor_id);
      }
      if (customer.consignee_id) {
        await supabase.from('consignees').delete().eq('id', customer.consignee_id);
      }
    }
    await queryClient.invalidateQueries({ queryKey: ['consignors'] });
    await queryClient.invalidateQueries({ queryKey: ['consignees'] });
    setSelectedIds(new Set());
    setBulkDeleteOpen(false);
    toast({ title: 'Deleted', description: `Deleted ${selectedCustomers.length} customers` });
  };

  const handleBulkToggleStatus = async (is_active: boolean) => {
    for (const customer of selectedCustomers) {
      if (customer.consignor_id) {
        await supabase.from('consignors').update({ is_active }).eq('id', customer.consignor_id);
      }
      if (customer.consignee_id) {
        await supabase.from('consignees').update({ is_active }).eq('id', customer.consignee_id);
      }
    }
    await queryClient.invalidateQueries({ queryKey: ['consignors'] });
    await queryClient.invalidateQueries({ queryKey: ['consignees'] });
    setSelectedIds(new Set());
    toast({ title: 'Updated', description: `${is_active ? 'Activated' : 'Deactivated'} ${selectedCustomers.length} customers` });
  };

  const startEdit = (customer: UnifiedCustomer) => {
    setEditingId(customer.id);
    setEditRow({
      name: customer.name,
      name_hi: customer.name_hi || '',
      gst_no: customer.gst_no || '',
      contact_name: customer.contact_name || '',
      mobile: customer.mobile || '',
      email: customer.email || '',
      city: customer.city || '',
      state: customer.state || '',
      address: customer.address || '',
      pincode: customer.pincode || '',
    });
    // Scroll editing row into view on next render
    setTimeout(() => {
      editRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditRow(null);
  };

  const handleBulkTransliterate = async () => {
    const toTranslate = customers.filter(c => !c.name_hi || c.name_hi === '?' || c.name_hi.trim() === '');
    if (toTranslate.length === 0) {
      toast({ title: 'Info', description: 'All customers already have Hindi names' });
      return;
    }
    toast({ title: 'Processing', description: `Transliterating ${toTranslate.length} customer names...` });

    const batchSize = 20;
    let successCount = 0;
    for (let i = 0; i < toTranslate.length; i += batchSize) {
      const batch = toTranslate.slice(i, i + batchSize);
      const names = batch.map(c => c.name);
      const results = await transliterate(names);

      for (let j = 0; j < batch.length; j++) {
        const hindiName = results[j]?.trim();
        if (!hindiName) continue;
        const customer = batch[j];
        const updateData = { name_hi: hindiName };
        if (customer.consignor_id) {
          const { error } = await supabase.from('consignors').update(updateData).eq('id', customer.consignor_id);
          if (error) console.error('Consignor update error:', error);
        }
        if (customer.consignee_id) {
          const { error } = await supabase.from('consignees').update(updateData).eq('id', customer.consignee_id);
          if (error) console.error('Consignee update error:', error);
        }
        successCount++;
      }
    }

    await queryClient.invalidateQueries({ queryKey: ['consignors'] });
    await queryClient.invalidateQueries({ queryKey: ['consignees'] });
    if (successCount > 0) {
      toast({ title: 'Success', description: `Updated Hindi names for ${successCount} customers` });
    } else {
      toast({ title: 'Error', description: 'Failed to transliterate names', variant: 'destructive' });
    }
  };




  const handleCSVUpload = async (data: Record<string, string>[], onProgress?: (current: number, total: number) => void): Promise<{ success: number; errors: string[] }> => {
    let success = 0;
    const errors: string[] = [];
    const seenInBatch = new Set<string>();
    for (let i = 0; i < data.length; i++) {
      onProgress?.(i + 1, data.length);
      const row = data[i];
      try {
        const customerName = row['Customer Name'] || '';
        const pincode = row['Pincode'] || '';
        if (!customerName.trim()) {
          errors.push(`Row ${i + 2}: Customer Name is required`);
          continue;
        }

        // Check for duplicate within this CSV batch
        const batchKey = `${customerName.toLowerCase().trim()}|${pincode.trim()}`;
        if (seenInBatch.has(batchKey)) {
          errors.push(`Row ${i + 2}: Duplicate of "${customerName}" (pincode: ${pincode || 'empty'}) within this CSV`);
          continue;
        }
        seenInBatch.add(batchKey);

        // Check for duplicate in database
        const isDuplicate = await checkDuplicate(customerName, pincode);
        if (isDuplicate) {
          errors.push(`Row ${i + 2}: "${customerName}" (pincode: ${pincode || 'empty'}) already exists`);
          continue;
        }

        const customerCode = await generateCustomerCode(customerName);
        const baseData = {
          gst_no: row['GST Number'] || null, contact_name: row['Contact Name'] || null,
          mobile: row['Mobile'] || null, email: row['Email'] || null,
          address: row['Address'] || null, pincode: pincode || null,
          city: row['City'] || null, state: row['State'] || null,
          is_active: true, company_id: selectedCompany?.id,
        };
        const { error: e1 } = await supabase.from('consignors').insert({ ...baseData, consignor_code: customerCode, consignor_name: customerName });
        if (e1) throw e1;
        const { error: e2 } = await supabase.from('consignees').insert({ ...baseData, consignee_code: customerCode, consignee_name: customerName });
        if (e2) throw e2;
        success++;
      } catch (error: any) {
        errors.push(`Row ${i + 2}: ${error.message}`);
      }
    }
    queryClient.invalidateQueries({ queryKey: ['consignors'] });
    queryClient.invalidateQueries({ queryKey: ['consignees'] });
    return { success, errors };
  };

  // Remove duplicate customers (keep first, delete rest) — scoped to current company
  const [removingDuplicates, setRemovingDuplicates] = useState(false);
  const handleRemoveDuplicates = async () => {
    if (!selectedCompany?.id) return;
    setRemovingDuplicates(true);
    try {
      // Group by name+pincode
      const dupMap = new Map<string, UnifiedCustomer[]>();
      customers.forEach(c => {
        const key = `${c.name.toLowerCase().trim()}|${(c.pincode || '').trim()}`;
        if (!dupMap.has(key)) dupMap.set(key, []);
        dupMap.get(key)!.push(c);
      });

      let deletedCount = 0;
      for (const [, group] of dupMap) {
        if (group.length <= 1) continue;
        // Keep the first, delete the rest
        const toDelete = group.slice(1);
        for (const customer of toDelete) {
          if (customer.consignor_id) {
            await supabase.from('consignors').delete().eq('id', customer.consignor_id);
          }
          if (customer.consignee_id) {
            await supabase.from('consignees').delete().eq('id', customer.consignee_id);
          }
          deletedCount++;
        }
      }

      await queryClient.invalidateQueries({ queryKey: ['consignors'] });
      await queryClient.invalidateQueries({ queryKey: ['consignees'] });
      toast({
        title: 'Duplicates Removed',
        description: deletedCount > 0
          ? `Removed ${deletedCount} duplicate customer(s)`
          : 'No duplicates found',
      });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setRemovingDuplicates(false);
    }
  };

  const filteredCustomers = customers.filter((c) => {
    const matchesSearch = !searchTerm || 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.name_hi || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesName = !columnFilters.name || c.name.toLowerCase().includes(columnFilters.name.toLowerCase()) || (c.name_hi || '').includes(columnFilters.name);
    const matchesCity = !columnFilters.city || (c.city || '').toLowerCase().includes(columnFilters.city.toLowerCase());
    const matchesState = !columnFilters.state || (c.state || '').toLowerCase().includes(columnFilters.state.toLowerCase());
    const matchesGst = !columnFilters.gst_no || (c.gst_no || '').toLowerCase().includes(columnFilters.gst_no.toLowerCase());
    const matchesContact = !columnFilters.contact_name || (c.contact_name || '').toLowerCase().includes(columnFilters.contact_name.toLowerCase());
    return matchesSearch && matchesName && matchesCity && matchesState && matchesGst && matchesContact;
  });

  const nameSuggestions = useMemo(() => [...new Set(customers.map(c => c.name).filter(Boolean))], [customers]);
  const citySuggestions = useMemo(() => [...new Set(customers.map(c => c.city).filter(Boolean) as string[])], [customers]);
  const stateSuggestions = useMemo(() => [...new Set(customers.map(c => c.state).filter(Boolean) as string[])], [customers]);
  const contactSuggestions = useMemo(() => [...new Set(customers.map(c => c.contact_name).filter(Boolean) as string[])], [customers]);

  const isLoading = consignorsLoading || consigneesLoading;

  const cellClass = "border border-border px-2 py-1 text-sm";
  const editCellClass = "border border-primary/40 px-0 py-0";

  const EditableCell = ({ value, onChange, className = '' }: { value: string; onChange: (v: string) => void; className?: string }) => (
    <Input
      value={value}
      onChange={e => onChange(e.target.value)}
      className={`h-8 rounded-none border-0 focus-visible:ring-1 focus-visible:ring-primary text-sm ${className}`}
    />
  );

  return (
    <MainLayout>
      <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Customer Master</h1>
            <p className="text-muted-foreground">
              Manage customers for {selectedCompany?.company_name}
              <span className="text-xs ml-2">(Used as both Consignor &amp; Consignee)</span>
            </p>
          </div>

          <Tabs defaultValue="list" className="space-y-4">
            <TabsList>
              <TabsTrigger value="list">Customer List</TabsTrigger>
              <TabsTrigger value="manual">Manual Entry</TabsTrigger>
              <TabsTrigger value="csv">Upload</TabsTrigger>
            </TabsList>

            <TabsContent value="list">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <CardTitle>All Customers</CardTitle>
                          <div className="flex items-center gap-3">
                          <Button variant="outline" size="sm" onClick={handleRemoveDuplicates} disabled={removingDuplicates}>
                            {removingDuplicates ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
                            Remove Duplicates
                          </Button>
                          <Button variant="outline" size="sm" onClick={handleBulkTransliterate} disabled={transliterateLoading}>
                            {transliterateLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Wand2 className="h-4 w-4 mr-2" />}
                            Auto Hindi Names
                          </Button>
                          <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="Search customers..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="pl-10"
                            />
                          </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {/* Action toolbar - shows for selection OR editing */}
                  {(selectedIds.size > 0 || editingId) && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 border-b border-border sticky top-0 z-20">
                      {editingId ? (
                        <>
                          <span className="text-sm font-medium">Editing</span>
                          <Button size="sm" variant="default" className="gap-1"
                            onClick={() => {
                              const customer = customers.find(c => c.id === editingId);
                              if (customer && editRow) inlineSaveMutation.mutate({ customer, row: editRow });
                            }}
                            disabled={inlineSaveMutation.isPending}>
                            {inlineSaveMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                            Save
                          </Button>
                          <Button size="sm" variant="ghost" onClick={cancelEdit}>
                            <X className="h-3.5 w-3.5 mr-1" /> Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <span className="text-sm font-medium">{selectedIds.size} selected</span>
                          <Button size="sm" variant="outline" onClick={() => startEdit(selectedCustomers[0])} disabled={selectedIds.size !== 1}>
                            ✏️ Edit
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleBulkToggleStatus(true)}>
                            <ToggleRight className="h-3.5 w-3.5 mr-1" /> Activate
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleBulkToggleStatus(false)}>
                            <ToggleLeft className="h-3.5 w-3.5 mr-1" /> Deactivate
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setBulkDeleteOpen(true)}>
                            <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
                            <X className="h-3.5 w-3.5 mr-1" /> Clear
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                  {isLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                  ) : (
                    <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-280px)]" style={{ scrollbarGutter: 'stable' }}>
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-muted/50 border-b border-border">
                            <th className="border border-border px-2 py-2 text-center font-medium text-xs w-10">
                              <Checkbox
                                checked={filteredCustomers.length > 0 && selectedIds.size === filteredCustomers.length}
                                onCheckedChange={toggleSelectAll}
                              />
                            </th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs w-24">Code</th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs min-w-[160px]">
                              Name
                              <ColumnFilter value={columnFilters.name} onChange={v => setColumnFilters(f => ({ ...f, name: v }))} placeholder="Filter name..." suggestions={nameSuggestions} />
                            </th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs min-w-[120px]">Hindi Name</th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs min-w-[140px]">
                              GST No
                              <ColumnFilter value={columnFilters.gst_no} onChange={v => setColumnFilters(f => ({ ...f, gst_no: v }))} placeholder="Filter GST..." />
                            </th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs min-w-[120px]">
                              Contact
                              <ColumnFilter value={columnFilters.contact_name} onChange={v => setColumnFilters(f => ({ ...f, contact_name: v }))} placeholder="Filter contact..." suggestions={contactSuggestions} />
                            </th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs min-w-[110px]">Mobile</th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs min-w-[100px]">
                              City
                              <ColumnFilter value={columnFilters.city} onChange={v => setColumnFilters(f => ({ ...f, city: v }))} placeholder="Filter city..." suggestions={citySuggestions} />
                            </th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs min-w-[100px]">
                              State
                              <ColumnFilter value={columnFilters.state} onChange={v => setColumnFilters(f => ({ ...f, state: v }))} placeholder="Filter state..." suggestions={stateSuggestions} />
                            </th>
                            <th className="border border-border px-2 py-2 text-left font-medium text-xs w-20">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredCustomers.map((customer) => {
                            const isEditing = editingId === customer.id;

                            return (
                              <tr
                                key={customer.id}
                                ref={isEditing ? editRowRef : undefined}
                                className={`border-b border-border transition-colors ${isEditing ? 'bg-primary/5' : 'hover:bg-muted/30'}`}
                              >
                                {/* Checkbox */}
                                <td className={cellClass + ' text-center'}>
                                  <Checkbox
                                    checked={selectedIds.has(customer.id)}
                                    onCheckedChange={() => toggleSelect(customer.id)}
                                  />
                                </td>
                                <td className={cellClass + ' font-mono text-xs'}>{customer.code}</td>

                                {/* Name */}
                                <td className={isEditing ? editCellClass : cellClass}>
                                  {isEditing ? (
                                    <EditableCell value={editRow!.name} onChange={v => setEditRow(r => r ? { ...r, name: v } : r)} />
                                  ) : (
                                    <div>
                                      <div>{customer.name}</div>
                                      {customer.name_hi && <div className="text-xs text-muted-foreground font-hindi">{customer.name_hi}</div>}
                                    </div>
                                  )}
                                </td>

                                {/* Hindi Name */}
                                <td className={isEditing ? editCellClass : cellClass + ' font-hindi text-xs'}>
                                  {isEditing ? (
                                    <EditableCell value={editRow!.name_hi} onChange={v => setEditRow(r => r ? { ...r, name_hi: v } : r)} className="font-hindi" />
                                  ) : (customer.name_hi || <span className="text-muted-foreground">-</span>)}
                                </td>

                                {/* GST */}
                                <td className={isEditing ? editCellClass : cellClass + ' font-mono text-xs'}>
                                  {isEditing ? (
                                    <EditableCell value={editRow!.gst_no} onChange={v => setEditRow(r => r ? { ...r, gst_no: v } : r)} />
                                  ) : (customer.gst_no || <span className="text-muted-foreground">-</span>)}
                                </td>

                                {/* Contact */}
                                <td className={isEditing ? editCellClass : cellClass}>
                                  {isEditing ? (
                                    <EditableCell value={editRow!.contact_name} onChange={v => setEditRow(r => r ? { ...r, contact_name: v } : r)} />
                                  ) : (customer.contact_name || <span className="text-muted-foreground">-</span>)}
                                </td>

                                {/* Mobile */}
                                <td className={isEditing ? editCellClass : cellClass}>
                                  {isEditing ? (
                                    <EditableCell value={editRow!.mobile} onChange={v => setEditRow(r => r ? { ...r, mobile: v } : r)} />
                                  ) : (customer.mobile || <span className="text-muted-foreground">-</span>)}
                                </td>

                                {/* City */}
                                <td className={isEditing ? editCellClass : cellClass}>
                                  {isEditing ? (
                                    <EditableCell value={editRow!.city} onChange={v => setEditRow(r => r ? { ...r, city: v } : r)} />
                                  ) : (customer.city || <span className="text-muted-foreground">-</span>)}
                                </td>

                                {/* State */}
                                <td className={isEditing ? editCellClass : cellClass}>
                                  {isEditing ? (
                                    <EditableCell value={editRow!.state} onChange={v => setEditRow(r => r ? { ...r, state: v } : r)} />
                                  ) : (customer.state || <span className="text-muted-foreground">-</span>)}
                                </td>

                                {/* Status */}
                                <td className={cellClass}>
                                  <Badge variant={customer.is_active ? 'default' : 'secondary'} className="text-xs">
                                    {customer.is_active ? 'Active' : 'Inactive'}
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                          {filteredCustomers.length === 0 && (
                            <tr>
                              <td colSpan={11} className="text-center py-8 text-muted-foreground">No customers found</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="manual">
              <Card>
                <CardHeader><CardTitle>Add New Customer</CardTitle></CardHeader>
                <CardContent>
                  <CustomerForm
                    onSubmit={async (data) => await createMutation.mutateAsync(data)}
                    isLoading={createMutation.isPending}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="csv">
              <Card>
                <CardHeader><CardTitle>Bulk Upload Customers</CardTitle></CardHeader>
                <CardContent>
                  <CSVUpload
                    templateHeaders={['Customer Name', 'GST Number', 'Contact Name', 'Mobile', 'Email', 'Address', 'Pincode', 'City', 'State']}
                    templateFileName="customer_template.csv"
                    onUpload={handleCSVUpload}
                    sampleData={[{ 'Customer Name': 'ABC Traders', 'GST Number': '27AAAAA0000A1Z5', 'Contact Name': 'John Doe', 'Mobile': '9876543210', 'Email': 'john@abc.com', 'Address': '123 Main St', 'Pincode': '400001', 'City': 'Mumbai', 'State': 'Maharashtra' }]}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

      <AlertDialog open={!!deleteCustomer} onOpenChange={(open) => !open && setDeleteCustomer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Customer?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteCustomer?.name}"? This will remove them from both consignor and consignee records. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteCustomer && deleteMutation.mutate(deleteCustomer)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk delete confirmation */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedIds.size} Customers?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedIds.size} selected customers? This will remove them from both consignor and consignee records. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleBulkDelete}
            >
              Delete {selectedIds.size} Customers
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
