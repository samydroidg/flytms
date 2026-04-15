import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { LREntryForm, LRFormValues } from '@/components/operations/LREntryForm';
import { LRPrintDialog } from '@/components/operations/LRPrintDialog';
import { CSVUpload, ValidationResult } from '@/components/masters/CSVUpload';
import { toast } from 'sonner';
import { FileText, Printer, Upload, X, Pencil, Lock, Ban, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { format, parse } from 'date-fns';
import { ConsignorFormData } from '@/components/masters/ConsignorForm';
import { ConsigneeFormData } from '@/components/masters/ConsigneeForm';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ColumnFilter } from '@/components/operations/ColumnFilter';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { displayName } from '@/utils/displayName';
import { Progress } from '@/components/ui/progress';

// Generate consignor code
const generateConsignorCode = async (companyId: string): Promise<string> => {
  const prefix = 'CNR';
  const { data } = await supabase
    .from('consignors')
    .select('consignor_code')
    .eq('company_id', companyId)
    .like('consignor_code', `${prefix}%`)
    .order('consignor_code', { ascending: false })
    .limit(1);

  let nextNum = 1;
  if (data && data.length > 0) {
    const lastCode = data[0].consignor_code;
    const lastNum = parseInt(lastCode.replace(prefix, ''), 10);
    if (!isNaN(lastNum)) {
      nextNum = lastNum + 1;
    }
  }
  return `${prefix}${nextNum.toString().padStart(5, '0')}`;
};

// Generate consignee code
const generateConsigneeCode = async (companyId: string): Promise<string> => {
  const prefix = 'CNE';
  const { data } = await supabase
    .from('consignees')
    .select('consignee_code')
    .eq('company_id', companyId)
    .like('consignee_code', `${prefix}%`)
    .order('consignee_code', { ascending: false })
    .limit(1);

  let nextNum = 1;
  if (data && data.length > 0) {
    const lastCode = data[0].consignee_code;
    const lastNum = parseInt(lastCode.replace(prefix, ''), 10);
    if (!isNaN(lastNum)) {
      nextNum = lastNum + 1;
    }
  }
  return `${prefix}${nextNum.toString().padStart(5, '0')}`;
};

export default function LREntry() {
  const { selectedCompany, user, isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  
  // Detect if current company is Sky Transport
  const isSkyTransport = useMemo(() => {
    return selectedCompany?.company_name?.toLowerCase().includes('sky transport') || false;
  }, [selectedCompany]);
  const [formKey, setFormKey] = useState(0);
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [printLRData, setPrintLRData] = useState<any>(null);
  const [printPodToken, setPrintPodToken] = useState<string | undefined>(undefined);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [editingLR, setEditingLR] = useState<any>(null);
  const [generatedLRNumber, setGeneratedLRNumber] = useState<string>('');
  
  // Cancel dialog state
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellingLR, setCancellingLR] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Delete dialog state (super admin only)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  // Bulk delete state (super admin only)
  const [selectedLRIds, setSelectedLRIds] = useState<Set<string>>(new Set());
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [bulkDeleteProgress, setBulkDeleteProgress] = useState<{ current: number; total: number } | null>(null);
  const [deletingLR, setDeletingLR] = useState<any>(null);
  
  // Filter state for recent LRs
  const [lrFilters, setLrFilters] = useState<Record<string, string>>({
    lr_number: '',
    date: '',
    consignor: '',
    consignee: '',
    status: '',
  });

  // Generate LR number from database using a query for better reliability
  const { data: lrNumberData, refetch: refetchLRNumber } = useQuery({
    queryKey: ['generate-lr-number', selectedCompany?.id, formKey],
    queryFn: async () => {
      if (!selectedCompany?.id) return null;
      
      const { data, error } = await supabase
        .rpc('generate_lr_number', { p_company_id: selectedCompany.id });
      
      if (error) {
        console.error('Error generating LR number:', error);
        return null;
      }
      return data;
    },
    enabled: !!selectedCompany?.id && !editingLR,
  });

  // Update state when query data changes
  useEffect(() => {
    if (lrNumberData) {
      setGeneratedLRNumber(lrNumberData);
    }
  }, [lrNumberData]);

  // Function to regenerate LR number (for refresh button)
  const generateLRNumber = useCallback(() => {
    refetchLRNumber();
  }, [refetchLRNumber]);

  // Fetch consignors with city for From display
  const { data: consignors = [] } = useQuery({
    queryKey: ['consignors', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const allConsignors = [];
      let from = 0;
      const batchSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('consignors_safe')
          .select('id, consignor_name, consignor_code, city, address, gst_no, mobile')
          .eq('company_id', selectedCompany.id)
          .eq('is_active', true)
          .order('consignor_name')
          .range(from, from + batchSize - 1);
        if (error) throw error;
        allConsignors.push(...(data || []));
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }
      // Fetch name_hi from base table
      const allHi: any[] = [];
      from = 0;
      while (true) {
        const { data: hiData } = await supabase
          .from('consignors')
          .select('id, name_hi')
          .eq('company_id', selectedCompany.id)
          .range(from, from + batchSize - 1);
        allHi.push(...(hiData || []));
        if (!hiData || hiData.length < batchSize) break;
        from += batchSize;
      }
      const hiMap = Object.fromEntries(allHi.map((r: any) => [r.id, r.name_hi]));
      return allConsignors.map((c: any) => ({ ...c, name_hi: hiMap[c.id] || null }));
    },
    enabled: !!selectedCompany,
  });

  // Fetch consignees with city for To display
  const { data: consignees = [] } = useQuery({
    queryKey: ['consignees', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const allConsignees = [];
      let from = 0;
      const batchSize = 1000;
      while (true) {
        const { data, error } = await supabase
          .from('consignees_safe')
          .select('id, consignee_name, consignee_code, city, address, gst_no, mobile')
          .eq('company_id', selectedCompany.id)
          .eq('is_active', true)
          .order('consignee_name')
          .range(from, from + batchSize - 1);
        if (error) throw error;
        allConsignees.push(...(data || []));
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }
      // Fetch name_hi from base table
      const allHi: any[] = [];
      from = 0;
      while (true) {
        const { data: hiData } = await supabase
          .from('consignees')
          .select('id, name_hi')
          .eq('company_id', selectedCompany.id)
          .range(from, from + batchSize - 1);
        allHi.push(...(hiData || []));
        if (!hiData || hiData.length < batchSize) break;
        from += batchSize;
      }
      const hiMap = Object.fromEntries(allHi.map((r: any) => [r.id, r.name_hi]));
      return allConsignees.map((c: any) => ({ ...c, name_hi: hiMap[c.id] || null }));
    },
    enabled: !!selectedCompany,
  });

  // Fetch products
  const { data: products = [] } = useQuery({
    queryKey: ['products', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('products')
        .select('id, product_name')
        .eq('company_id', selectedCompany.id)
        .eq('is_active', true)
        .order('product_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany,
  });

  // Fetch rates
  const { data: rates = [] } = useQuery({
    queryKey: ['rates', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('rates')
        .select('id, product_id, rate_per_kg, rate_per_box, rate_per_package')
        .eq('company_id', selectedCompany.id)
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany,
  });

  // Fetch vendors for Sky Transport
  const { data: vendors = [] } = useQuery({
    queryKey: ['vendors', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('vendors')
        .select('id, vendor_name, vendor_code, vendor_type')
        .eq('company_id', selectedCompany.id)
        .eq('is_active', true)
        .order('vendor_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany && isSkyTransport,
  });

  // Fetch recent LRs with full details
  const { data: recentLRs = [] } = useQuery({
    queryKey: ['recent-lrs', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const allLRs: any[] = [];
      let from = 0;
      const batchSize = 1000;

      while (true) {
        const { data, error } = await supabase
          .from('lrs')
          .select(`
            id,
            id,
            lr_number,
            lr_date,
            lr_type,
            total_packages,
            total_weight,
            total_amount,
            other_charges_type,
            other_charges,
            invoice_no,
            private_marka,
            invoice_amount,
            eway_bill_no,
            remarks,
            destination,
            package_type,
            consignor_id,
            consignee_id,
            delivery_status,
            is_cancelled,
            from_town_id,
            to_town_id,
            lr_items(material_description),
            consignors:consignor_id(
              consignor_name,
              consignor_code,
              name_hi,
              address,
              city,
              state,
              pincode,
              gst_no,
              mobile
            ),
            consignees:consignee_id(
              consignee_name,
              consignee_code,
              name_hi,
              address,
              city,
              state,
              pincode,
              gst_no,
              mobile
            ),
            from_town:from_town_id(town_name, name_hi),
            to_town:to_town_id(town_name, name_hi)
          `)
          .eq('company_id', selectedCompany.id)
          .order('created_at', { ascending: false })
          .range(from, from + batchSize - 1);

        if (error) throw error;

        allLRs.push(...(data || []));

        if (!data || data.length < batchSize) break;
        from += batchSize;
      }

      return allLRs;
    },
    enabled: !!selectedCompany,
  });

  // Check if an LR is in a manifest
  const { data: manifestedLRIds = [] } = useQuery({
    queryKey: ['manifested-lr-ids', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany) return [];
      const { data, error } = await supabase
        .from('manifest_items')
        .select('lr_id');
      if (error) throw error;
      return data?.map(item => item.lr_id) || [];
    },
    enabled: !!selectedCompany,
  });

  // Filter LRs based on filter criteria
  const filteredLRs = useMemo(() => {
    return recentLRs.filter((lr: any) => {
      const matchLRNo = !lrFilters.lr_number || 
        lr.lr_number?.toLowerCase().includes(lrFilters.lr_number.toLowerCase());
      
      const matchDate = !lrFilters.date || 
        format(new Date(lr.lr_date), 'dd/MM/yyyy').includes(lrFilters.date);
      
      const matchConsignor = !lrFilters.consignor || 
        lr.consignors?.consignor_name?.toLowerCase().includes(lrFilters.consignor.toLowerCase());
      
      const matchConsignee = !lrFilters.consignee || 
        lr.consignees?.consignee_name?.toLowerCase().includes(lrFilters.consignee.toLowerCase());

      const matchStatus = !lrFilters.status || (() => {
        if (lrFilters.status === 'cancelled') return lr.is_cancelled;
        if (lr.is_cancelled) return false;
        return lr.delivery_status === lrFilters.status;
      })();
      
      return matchLRNo && matchDate && matchConsignor && matchConsignee && matchStatus;
    });
  }, [recentLRs, lrFilters]);

  const handleLRFilterChange = (key: string, value: string) => {
    setLrFilters(prev => ({ ...prev, [key]: value }));
  };

  // Handle print LR
  const handlePrintLR = async (lr: any) => {
    if (!selectedCompany) return;

    const [itemsResult, companyResult] = await Promise.all([
      supabase
        .from('lr_items')
        .select('sr_no, material_description, quantity, weight, rate, amount')
        .eq('lr_id', lr.id)
        .order('sr_no'),
      supabase
        .from('companies')
        .select('*')
        .eq('id', lr.company_id || selectedCompany.id)
        .single()
    ]);

    const items = itemsResult.data || [];
    const companyDetails = companyResult.data;

    // Auto-transliterate names that don't have Hindi yet
    const consignorNameEn = lr.consignors?.consignor_name || '';
    const consigneeNameEn = lr.consignees?.consignee_name || '';
    let consignorNameHi = (lr.consignors as any)?.name_hi || '';
    let consigneeNameHi = (lr.consignees as any)?.name_hi || '';

    // From/To town with city fallback
    const fromTownEn = (lr as any).from_town?.town_name || lr.consignors?.city || '';
    const toTownEn = (lr as any).to_town?.town_name || lr.consignees?.city || '';
    let fromTownHi = (lr as any).from_town?.name_hi || '';
    let toTownHi = (lr as any).to_town?.name_hi || '';
    const destinationEn = lr.destination || '';
    let destinationHi = '';

    // If missing Hindi names, fetch them via transliteration on-the-fly
    try {
      const namesToTransliterate: string[] = [];
      const nameKeys: string[] = [];
      if (!consignorNameHi && consignorNameEn) { namesToTransliterate.push(consignorNameEn); nameKeys.push('consignor'); }
      if (!consigneeNameHi && consigneeNameEn) { namesToTransliterate.push(consigneeNameEn); nameKeys.push('consignee'); }
      if (!fromTownHi && fromTownEn) { namesToTransliterate.push(fromTownEn); nameKeys.push('from_town'); }
      if (!toTownHi && toTownEn) { namesToTransliterate.push(toTownEn); nameKeys.push('to_town'); }
      if (destinationEn) { namesToTransliterate.push(destinationEn); nameKeys.push('destination'); }

      if (namesToTransliterate.length > 0) {
        const { data: tData } = await supabase.functions.invoke('transliterate-name', {
          body: { names: namesToTransliterate },
        });
        if (tData?.success && tData?.results) {
          nameKeys.forEach((key, idx) => {
            const result = tData.results[idx];
            if (key === 'consignor' && result) consignorNameHi = result;
            if (key === 'consignee' && result) consigneeNameHi = result;
            if (key === 'from_town' && result) fromTownHi = result;
            if (key === 'to_town' && result) toTownHi = result;
            if (key === 'destination' && result) destinationHi = result;
          });
          // Save back to DB so future prints are instant
          if (consignorNameHi && lr.consignor_id) {
            supabase.from('consignors').update({ name_hi: consignorNameHi }).eq('id', lr.consignor_id).then(() => {});
          }
          if (consigneeNameHi && lr.consignee_id) {
            supabase.from('consignees').update({ name_hi: consigneeNameHi }).eq('id', lr.consignee_id).then(() => {});
          }
          if (fromTownHi && lr.from_town_id) {
            supabase.from('towns').update({ name_hi: fromTownHi }).eq('id', lr.from_town_id).then(() => {});
          }
          if (toTownHi && lr.to_town_id) {
            supabase.from('towns').update({ name_hi: toTownHi }).eq('id', lr.to_town_id).then(() => {});
          }
        }
      }
    } catch (err) {
      console.warn('Auto-transliteration failed:', err);
    }

    const printData = {
      lr_number: lr.lr_number,
      lr_date: lr.lr_date,
      lr_type: lr.lr_type,
      destination: destinationHi || destinationEn,
      consignor: lr.consignors ? {
        name: consignorNameHi || consignorNameEn,
        code: lr.consignors.consignor_code,
        address: lr.consignors.address,
        city: fromTownHi || fromTownEn || lr.consignors.city,
        state: lr.consignors.state,
        pincode: lr.consignors.pincode,
        gst_no: lr.consignors.gst_no,
        mobile: lr.consignors.mobile,
      } : null,
      consignee: lr.consignees ? {
        name: consigneeNameHi || consigneeNameEn,
        code: lr.consignees.consignee_code,
        address: lr.consignees.address,
        city: toTownHi || toTownEn || lr.consignees.city,
        state: lr.consignees.state,
        pincode: lr.consignees.pincode,
        gst_no: lr.consignees.gst_no,
        mobile: lr.consignees.mobile,
      } : null,
      items: items,
      total_packages: lr.total_packages || 0,
      total_weight: lr.total_weight || 0,
      total_amount: lr.total_amount || 0,
      other_charges_type: lr.other_charges_type,
      other_charges: lr.other_charges || 0,
      invoice_no: lr.invoice_no,
      private_marka: lr.private_marka,
      invoice_amount: lr.invoice_amount,
      eway_bill_no: lr.eway_bill_no,
      remarks: lr.remarks,
      vehicle_number: lr.vehicle_number || '',
      company: {
        id: selectedCompany.id,
        name: companyDetails?.company_name || selectedCompany.company_name,
        address_line_1: companyDetails?.address_line_1,
        address_line_2: companyDetails?.address_line_2,
        address_line_3: companyDetails?.address_line_3,
        city: companyDetails?.city,
        state: companyDetails?.state,
        pincode: companyDetails?.pincode,
        gst_no: companyDetails?.gst_no,
        mobile: companyDetails?.mobile,
        mobile_2: companyDetails?.mobile_2,
        mobile_3: companyDetails?.mobile_3,
        email: companyDetails?.email,
        bank_name: companyDetails?.bank_name,
        bank_account_no: companyDetails?.bank_account_no,
        bank_ifsc: companyDetails?.bank_ifsc,
        bank_branch: companyDetails?.bank_branch,
        upi_id: companyDetails?.upi_id,
        upi_qr_path: companyDetails?.upi_qr_path,
      },
    };

    setPrintLRData(printData);

    // Generate POD token for the QR code
    try {
      const { data: tokenData } = await supabase.rpc('generate_pod_token', { p_lr_id: lr.id });
      setPrintPodToken(tokenData || undefined);
    } catch (err) {
      console.warn('Could not generate POD token:', err);
      setPrintPodToken(undefined);
    }

    setPrintDialogOpen(true);
  };

  // Create LR mutation
  const createMutation = useMutation({
    mutationFn: async (data: LRFormValues) => {
      if (!selectedCompany || !user) throw new Error('No company or user selected');

      const totalAmount = data.amount || 0;
      
      // Determine package type value
      const packageTypeValue = data.package_type === 'Other' 
        ? (data.custom_package_type || 'Other') 
        : data.package_type;

      const { data: lr, error: lrError } = await supabase
        .from('lrs')
        .insert({
          company_id: selectedCompany.id,
          lr_number: data.lr_number,
          lr_date: format(data.lr_date, 'yyyy-MM-dd'),
          lr_type: data.lr_type,
          consignor_id: data.consignor_id,
          consignee_id: data.consignee_id,
          destination: data.destination || null,
          total_packages: data.quantity,
          total_weight: data.weight,
          total_amount: totalAmount,
          package_type: packageTypeValue || 'Box',
          other_charges_type: data.other_charges_type || null,
          other_charges: data.other_charges || 0,
          invoice_no: data.invoice_no || null,
          private_marka: data.private_marka || null,
          invoice_amount: data.invoice_amount || 0,
          eway_bill_no: data.eway_bill_no || null,
          remarks: data.remarks || null,
          created_by: user.id,
          print_amount: data.lr_type !== 'tbb',
          load_type: data.load_type || null,
          local_carting_agent_id: data.local_carting_agent_id || null,
          vehicle_number: data.vehicle_number || null,
        })
        .select()
        .single();

      if (lrError) throw lrError;

      if (data.material_description || data.product_id) {
        const { error: itemError } = await supabase
          .from('lr_items')
          .insert({
            lr_id: lr.id,
            sr_no: 1,
            product_id: data.product_id || null,
            material_description: data.material_description || null,
            quantity: data.quantity,
            weight: data.weight,
            rate: data.rate || 0,
            amount: totalAmount,
          });

        if (itemError) throw itemError;
      }

      return lr;
    },
    onSuccess: async (lr) => {
      toast.success('LR created successfully!');
      queryClient.invalidateQueries({ queryKey: ['recent-lrs'] });
      await generateLRNumber(); // Generate new LR number for next entry
      setFormKey(prev => prev + 1);
      
      // Auto-open print preview for the saved LR
      if (lr && selectedCompany) {
        // Fetch full LR details for printing
        const { data: fullLR } = await supabase
          .from('lrs')
          .select(`
            *,
            consignors:consignor_id(consignor_name, consignor_code, name_hi, address, city, state, pincode, gst_no, mobile),
            consignees:consignee_id(consignee_name, consignee_code, name_hi, address, city, state, pincode, gst_no, mobile),
            from_town:from_town_id(town_name, name_hi),
            to_town:to_town_id(town_name, name_hi)
          `)
          .eq('id', lr.id)
          .single();
        
        if (fullLR) {
          handlePrintLR(fullLR);
        }
      }
    },
    onError: (error: Error) => {
      toast.error(`Failed to create LR: ${error.message}`);
    },
  });

  // Update LR mutation
  const updateMutation = useMutation({
    mutationFn: async (data: LRFormValues & { id: string }) => {
      if (!selectedCompany || !user) throw new Error('No company or user selected');

      const totalAmount = data.amount || 0;
      
      // Determine package type value
      const packageTypeValue = data.package_type === 'Other' 
        ? (data.custom_package_type || 'Other') 
        : data.package_type;

      const { data: lr, error: lrError } = await supabase
        .from('lrs')
        .update({
          lr_number: data.lr_number,
          lr_date: format(data.lr_date, 'yyyy-MM-dd'),
          lr_type: data.lr_type,
          consignor_id: data.consignor_id,
          consignee_id: data.consignee_id,
          destination: data.destination || null,
          total_packages: data.quantity,
          total_weight: data.weight,
          total_amount: totalAmount,
          package_type: packageTypeValue || 'Box',
          other_charges_type: data.other_charges_type || null,
          other_charges: data.other_charges || 0,
          invoice_no: data.invoice_no || null,
          private_marka: data.private_marka || null,
          invoice_amount: data.invoice_amount || 0,
          eway_bill_no: data.eway_bill_no || null,
          remarks: data.remarks || null,
          print_amount: data.lr_type !== 'tbb',
          load_type: data.load_type || null,
          local_carting_agent_id: data.local_carting_agent_id || null,
          vehicle_number: data.vehicle_number || null,
        })
        .eq('id', data.id)
        .select()
        .single();

      if (lrError) throw lrError;

      // Update or insert LR item
      const { data: existingItem } = await supabase
        .from('lr_items')
        .select('id')
        .eq('lr_id', data.id)
        .limit(1)
        .maybeSingle();

      if (existingItem) {
        const { error: itemError } = await supabase
          .from('lr_items')
          .update({
            product_id: data.product_id || null,
            material_description: data.material_description || null,
            quantity: data.quantity,
            weight: data.weight,
            rate: data.rate || 0,
            amount: totalAmount,
          })
          .eq('id', existingItem.id);

        if (itemError) throw itemError;
      } else if (data.material_description || data.product_id) {
        const { error: itemError } = await supabase
          .from('lr_items')
          .insert({
            lr_id: data.id,
            sr_no: 1,
            product_id: data.product_id || null,
            material_description: data.material_description || null,
            quantity: data.quantity,
            weight: data.weight,
            rate: data.rate || 0,
            amount: totalAmount,
          });

        if (itemError) throw itemError;
      }

      return lr;
    },
    onSuccess: () => {
      toast.success('LR updated successfully!');
      queryClient.invalidateQueries({ queryKey: ['recent-lrs'] });
      setEditingLR(null);
      setFormKey(prev => prev + 1);
    },
    onError: (error: Error) => {
      toast.error(`Failed to update LR: ${error.message}`);
    },
  });

  // Handle edit LR
  const handleEditLR = async (lr: any) => {
    // Fetch LR items to get rate and material description
    const { data: items } = await supabase
      .from('lr_items')
      .select('*')
      .eq('lr_id', lr.id)
      .order('sr_no')
      .limit(1);

    const firstItem = items?.[0];
    
    // Determine if package_type is a standard type or custom
    const standardPackageTypes = ['Box', 'Bag', 'Bucket', 'Drum'];
    const isStandardType = standardPackageTypes.includes(lr.package_type || 'Box');

    setEditingLR({
      id: lr.id,
      lr_number: lr.lr_number,
      lr_date: new Date(lr.lr_date),
      lr_type: lr.lr_type,
      rate_basis: 'per_kg', // Default, will be determined by user
      consignor_id: lr.consignor_id,
      consignee_id: lr.consignee_id,
      destination: lr.destination || '',
      product_id: firstItem?.product_id || '',
      material_description: firstItem?.material_description || '',
      rate: firstItem?.rate || 0,
      quantity: lr.total_packages || 0,
      package_type: isStandardType ? (lr.package_type || 'Box') : 'Other',
      custom_package_type: isStandardType ? '' : (lr.package_type || ''),
      weight: lr.total_weight || 0,
      amount: lr.total_amount || 0,
      other_charges_type: lr.other_charges_type || '',
      other_charges: lr.other_charges || 0,
      invoice_no: lr.invoice_no || '',
      private_marka: lr.private_marka || '',
      invoice_amount: lr.invoice_amount || 0,
      eway_bill_no: lr.eway_bill_no || '',
      remarks: lr.remarks || '',
      load_type: lr.load_type || '',
      vendor_id: lr.vendor_id || '',
      local_carting_agent_id: lr.local_carting_agent_id || '',
      vehicle_number: lr.vehicle_number || '',
    });
    setFormKey(prev => prev + 1);
  };

  // Cancel edit
  const handleCancelEdit = () => {
    setEditingLR(null);
    setFormKey(prev => prev + 1);
  };

  // Open cancel dialog
  const handleOpenCancelDialog = (lr: any) => {
    setCancellingLR(lr);
    setCancelReason('');
    setCancelDialogOpen(true);
  };

  // Cancel LR mutation
  const cancelLRMutation = useMutation({
    mutationFn: async () => {
      if (!cancellingLR || !user) throw new Error('No LR selected');
      
      const { error } = await supabase
        .from('lrs')
        .update({
          is_cancelled: true,
          cancelled_by: user.id,
          cancelled_at: new Date().toISOString(),
          cancelled_reason: cancelReason || null,
        })
        .eq('id', cancellingLR.id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`LR ${cancellingLR.lr_number} cancelled successfully`);
      queryClient.invalidateQueries({ queryKey: ['recent-lrs'] });
      setCancelDialogOpen(false);
      setCancellingLR(null);
      setCancelReason('');
    },
    onError: (error: Error) => {
      toast.error(`Failed to cancel LR: ${error.message}`);
    },
  });

  // Delete LR mutation (super admin only)
  const deleteLRMutation = useMutation({
    mutationFn: async () => {
      if (!deletingLR) throw new Error('No LR selected');
      
      // Delete related records first
      await supabase.from('lr_items').delete().eq('lr_id', deletingLR.id);
      await supabase.from('deliveries').delete().eq('lr_id', deletingLR.id);
      await supabase.from('pod_uploads').delete().eq('lr_id', deletingLR.id);
      await supabase.from('pod_tokens').delete().eq('lr_id', deletingLR.id);
      await supabase.from('invoice_items').delete().eq('lr_id', deletingLR.id);
      await supabase.from('manifest_items').delete().eq('lr_id', deletingLR.id);
      
      const { error } = await supabase.from('lrs').delete().eq('id', deletingLR.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(`LR ${deletingLR.lr_number} deleted permanently`);
      queryClient.invalidateQueries({ queryKey: ['recent-lrs'] });
      queryClient.invalidateQueries({ queryKey: ['available-lrs-for-manifest'] });
      setDeleteDialogOpen(false);
      setDeletingLR(null);
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete LR: ${error.message}`);
    },
  });


  // Bulk delete LR mutation (super admin only)
  const bulkDeleteLRMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const total = ids.length;
      for (let i = 0; i < ids.length; i++) {
        setBulkDeleteProgress({ current: i + 1, total });
        const id = ids[i];
        await supabase.from('lr_items').delete().eq('lr_id', id);
        await supabase.from('deliveries').delete().eq('lr_id', id);
        await supabase.from('pod_uploads').delete().eq('lr_id', id);
        await supabase.from('pod_tokens').delete().eq('lr_id', id);
        await supabase.from('invoice_items').delete().eq('lr_id', id);
        await supabase.from('manifest_items').delete().eq('lr_id', id);
        const { error } = await supabase.from('lrs').delete().eq('id', id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      const count = selectedLRIds.size;
      toast.success(`${count} LR(s) deleted permanently`);
      queryClient.invalidateQueries({ queryKey: ['recent-lrs'] });
      queryClient.invalidateQueries({ queryKey: ['available-lrs-for-manifest'] });
      setBulkDeleteDialogOpen(false);
      setSelectedLRIds(new Set());
      setBulkDeleteProgress(null);
    },
    onError: (error: Error) => {
      toast.error(`Failed to bulk delete LRs: ${error.message}`);
      setBulkDeleteProgress(null);
    },
  });

  const toggleSelectLR = (id: string) => {
    setSelectedLRIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedLRIds.size === filteredLRs.length) {
      setSelectedLRIds(new Set());
    } else {
      setSelectedLRIds(new Set(filteredLRs.map((lr: any) => lr.id)));
    }
  };

  const handleAddConsignor = async (data: ConsignorFormData): Promise<string | null> => {
    if (!selectedCompany) return null;
    
    try {
      const consignorCode = await generateConsignorCode(selectedCompany.id);
      
      const { data: newConsignor, error } = await supabase
        .from('consignors')
        .insert({
          company_id: selectedCompany.id,
          consignor_code: consignorCode,
          consignor_name: data.consignor_name,
          gst_no: data.gst_no || null,
          contact_name: data.contact_name || null,
          mobile: data.mobile || null,
          email: data.email || null,
          address: data.address || null,
          pincode: data.pincode || null,
          city: data.city || null,
          state: data.state || null,
          is_active: data.is_active,
        })
        .select()
        .single();

      if (error) throw error;

      if (data.also_add_as_consignee) {
        const consigneeCode = await generateConsigneeCode(selectedCompany.id);
        const { error: consigneeError } = await supabase
          .from('consignees')
          .insert({
            company_id: selectedCompany.id,
            consignee_code: consigneeCode,
            consignee_name: data.consignor_name,
            gst_no: data.gst_no || null,
            contact_name: data.contact_name || null,
            mobile: data.mobile || null,
            email: data.email || null,
            address: data.address || null,
            pincode: data.pincode || null,
            city: data.city || null,
            state: data.state || null,
            is_active: data.is_active,
          });

        if (consigneeError) {
          console.error('Failed to add as consignee:', consigneeError);
          toast.warning(`Consignor added, but failed to add as Consignee: ${consigneeError.message}`);
        } else {
          toast.success(`"${data.consignor_name}" added as both Consignor and Consignee!`);
          queryClient.invalidateQueries({ queryKey: ['consignees'] });
        }
      } else {
        toast.success(`Consignor "${data.consignor_name}" added successfully!`);
      }

      queryClient.invalidateQueries({ queryKey: ['consignors'] });
      return newConsignor.id;
    } catch (error: any) {
      toast.error(`Failed to add consignor: ${error.message}`);
      return null;
    }
  };

  // Add consignee handler
  const handleAddConsignee = async (data: ConsigneeFormData): Promise<string | null> => {
    if (!selectedCompany) return null;
    
    try {
      const consigneeCode = await generateConsigneeCode(selectedCompany.id);
      
      const { data: newConsignee, error } = await supabase
        .from('consignees')
        .insert({
          company_id: selectedCompany.id,
          consignee_code: consigneeCode,
          consignee_name: data.consignee_name,
          gst_no: data.gst_no || null,
          contact_name: data.contact_name || null,
          mobile: data.mobile || null,
          email: data.email || null,
          address: data.address || null,
          pincode: data.pincode || null,
          city: data.city || null,
          state: data.state || null,
          is_active: data.is_active,
        })
        .select()
        .single();

      if (error) throw error;

      if (data.also_add_as_consignor) {
        const consignorCode = await generateConsignorCode(selectedCompany.id);
        const { error: consignorError } = await supabase
          .from('consignors')
          .insert({
            company_id: selectedCompany.id,
            consignor_code: consignorCode,
            consignor_name: data.consignee_name,
            gst_no: data.gst_no || null,
            contact_name: data.contact_name || null,
            mobile: data.mobile || null,
            email: data.email || null,
            address: data.address || null,
            pincode: data.pincode || null,
            city: data.city || null,
            state: data.state || null,
            is_active: data.is_active,
          });

        if (consignorError) {
          console.error('Failed to add as consignor:', consignorError);
          toast.warning(`Consignee added, but failed to add as Consignor: ${consignorError.message}`);
        } else {
          toast.success(`"${data.consignee_name}" added as both Consignee and Consignor!`);
          queryClient.invalidateQueries({ queryKey: ['consignors'] });
        }
      } else {
        toast.success(`Consignee "${data.consignee_name}" added successfully!`);
      }

      queryClient.invalidateQueries({ queryKey: ['consignees'] });
      return newConsignee.id;
    } catch (error: any) {
      toast.error(`Failed to add consignee: ${error.message}`);
      return null;
    }
  };

  const handleSubmit = (data: LRFormValues) => {
    if (editingLR) {
      updateMutation.mutate({ ...data, id: editingLR.id });
    } else {
      createMutation.mutate(data);
    }
  };

  // CSV Validation handler
  const handleCSVValidate = async (data: Record<string, string>[]): Promise<ValidationResult> => {
    const errors: ValidationResult['errors'] = [];
    const warnings: ValidationResult['warnings'] = [];

    // Fetch existing private markas for duplicate check
    const { data: existingLRs } = await supabase
      .from('lrs')
      .select('private_marka')
      .eq('company_id', selectedCompany?.id || '')
      .not('private_marka', 'is', null);
    const existingPrivateMarkas = new Set(
      existingLRs?.map(lr => lr.private_marka?.toLowerCase()) || []
    );
    const seenMarkas = new Set<string>();

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNum = i + 2; // CSV row number (1-indexed + header)

      // Date validation
      const dateStr = row['lr_date']?.trim();
      if (!dateStr) {
        errors.push({ row: rowNum, field: 'LR Date', message: 'Date is required' });
      } else {
        try {
          const parsed = parse(dateStr, 'dd/MM/yyyy', new Date());
          if (isNaN(parsed.getTime())) {
            errors.push({ row: rowNum, field: 'LR Date', message: `Invalid date "${dateStr}". Use DD/MM/YYYY` });
          }
        } catch {
          errors.push({ row: rowNum, field: 'LR Date', message: `Invalid date "${dateStr}". Use DD/MM/YYYY` });
        }
      }

      // Consignor validation
      const consignorCode = row['consignor_code']?.trim();
      if (!consignorCode) {
        errors.push({ row: rowNum, field: 'Consignor', message: 'Consignor code is required' });
      } else {
        const found = consignors.find(c => c.consignor_code?.toLowerCase() === consignorCode.toLowerCase());
        if (!found) {
          errors.push({ row: rowNum, field: 'Consignor', message: `Code "${consignorCode}" not found in master` });
        }
      }

      // Consignee validation
      const consigneeCode = row['consignee_code']?.trim();
      if (!consigneeCode) {
        errors.push({ row: rowNum, field: 'Consignee', message: 'Consignee code is required' });
      } else {
        const found = consignees.find(c => c.consignee_code?.toLowerCase() === consigneeCode.toLowerCase());
        if (!found) {
          errors.push({ row: rowNum, field: 'Consignee', message: `Code "${consigneeCode}" not found in master` });
        }
      }

      // LR Type validation
      const lrTypeRaw = (row['lr_type (to_pay/paid/tbb)'] || row['lr_type'] || '').toLowerCase().replace('road ', '').trim();
      const lrType = lrTypeRaw === 'to pay' ? 'to_pay' : lrTypeRaw;
      if (lrTypeRaw && !['to_pay', 'paid', 'tbb'].includes(lrType)) {
        errors.push({ row: rowNum, field: 'LR Type', message: `Invalid type "${lrTypeRaw}". Use to_pay, paid, or tbb` });
      }

      // Quantity validation
      const qty = row['quantity']?.trim();
      if (qty && isNaN(parseInt(qty, 10))) {
        errors.push({ row: rowNum, field: 'Quantity', message: `"${qty}" is not a valid number` });
      }

      // Weight validation
      const wt = row['weight']?.trim();
      if (wt && isNaN(parseFloat(wt))) {
        errors.push({ row: rowNum, field: 'Weight', message: `"${wt}" is not a valid number` });
      }

      // Amount validation
      const amt = row['amount']?.trim();
      if (amt && isNaN(parseFloat(amt))) {
        errors.push({ row: rowNum, field: 'Amount', message: `"${amt}" is not a valid number` });
      }

      // Duplicate Private Marka check
      const privateMarka = row['private_marka']?.trim();
      if (privateMarka) {
        const lc = privateMarka.toLowerCase();
        if (existingPrivateMarkas.has(lc)) {
          warnings.push({ row: rowNum, field: 'Private Marka', message: `"${privateMarka}" already exists — will be skipped` });
        } else if (seenMarkas.has(lc)) {
          warnings.push({ row: rowNum, field: 'Private Marka', message: `"${privateMarka}" is duplicate within this file` });
        }
        seenMarkas.add(lc);
      }

      // Load type validation (Sky Transport)
      if (isSkyTransport) {
        const loadTypeRaw = (row['load_type (FTL/PTL)'] || row['load_type'] || '').trim().toUpperCase();
        if (loadTypeRaw && !['FTL', 'PTL'].includes(loadTypeRaw)) {
          errors.push({ row: rowNum, field: 'Load Type', message: `Invalid "${loadTypeRaw}". Use FTL or PTL` });
        }

        // Vendor name check
        const vendorName = (row['vendor_name'] || '').trim();
        if (vendorName) {
          const found = vendors.find(v => v.vendor_name.toLowerCase() === vendorName.toLowerCase());
          if (!found) {
            warnings.push({ row: rowNum, field: 'Vendor', message: `"${vendorName}" not found in vendor master` });
          }
        }

        // Carting agent check
        const cartingAgent = (row['local_carting_agent_name'] || '').trim();
        if (cartingAgent) {
          const found = vendors.find(v => v.vendor_name.toLowerCase() === cartingAgent.toLowerCase());
          if (!found) {
            warnings.push({ row: rowNum, field: 'Carting Agent', message: `"${cartingAgent}" not found in vendor master` });
          }
        }
      }
    }

    // Count rows with errors
    const errorRows = new Set(errors.map(e => e.row));
    const invalidRows = errorRows.size;

    return {
      totalRows: data.length,
      validRows: data.length - invalidRows,
      invalidRows,
      errors,
      warnings,
    };
  };

  // CSV Upload handler
  const handleCSVUpload = async (data: Record<string, string>[], onProgress?: (current: number, total: number) => void): Promise<{ success: number; errors: string[] }> => {
    if (!selectedCompany || !user) {
      return { success: 0, errors: ['No company or user selected'] };
    }

    let success = 0;
    const errors: string[] = [];

    const { data: existingLRs } = await supabase
      .from('lrs')
      .select('private_marka')
      .eq('company_id', selectedCompany.id)
      .not('private_marka', 'is', null);

    const existingPrivateMarkas = new Set(
      existingLRs?.map(lr => lr.private_marka?.toLowerCase()) || []
    );

    for (let i = 0; i < data.length; i++) {
      onProgress?.(i + 1, data.length);
      const row = data[i];
      const rowNum = i + 2;

      try {
        const privateMarka = row['private_marka']?.trim();
        if (privateMarka && existingPrivateMarkas.has(privateMarka.toLowerCase())) {
          errors.push(`Row ${rowNum}: Duplicate Private Marka "${privateMarka}" - skipped`);
          continue;
        }

        let lrDate: Date;
        try {
          lrDate = parse(row['lr_date'], 'dd/MM/yyyy', new Date());
          if (isNaN(lrDate.getTime())) {
            throw new Error('Invalid date');
          }
        } catch {
          errors.push(`Row ${rowNum}: Invalid date format "${row['lr_date']}". Use DD/MM/YYYY`);
          continue;
        }

        const consignorCode = row['consignor_code']?.trim();
        const consignor = consignors.find(c => c.consignor_code?.toLowerCase() === consignorCode?.toLowerCase());
        if (!consignor) {
          errors.push(`Row ${rowNum}: Consignor code "${consignorCode}" not found`);
          continue;
        }

        const consigneeCode = row['consignee_code']?.trim();
        const consignee = consignees.find(c => c.consignee_code?.toLowerCase() === consigneeCode?.toLowerCase());
        if (!consignee) {
          errors.push(`Row ${rowNum}: Consignee code "${consigneeCode}" not found`);
          continue;
        }

        let lrTypeRaw = (row['lr_type (to_pay/paid/tbb)'] || row['lr_type'] || 'to_pay').toLowerCase().replace('road ', '').trim();
        const lrType = lrTypeRaw === 'to pay' ? 'to_pay' : lrTypeRaw;
        if (!['to_pay', 'paid', 'tbb'].includes(lrType)) {
          errors.push(`Row ${rowNum}: Invalid LR type "${row['lr_type (to_pay/paid/tbb)'] || row['lr_type']}". Use to_pay, paid, or tbb`);
          continue;
        }

        const packageTypeRaw = (row['package_type (Box/Bag/Bucket/Drum/Other)'] || row['package_type'] || 'Box').trim();
        const validPackageTypes = ['Box', 'Bag', 'Bucket', 'Drum', 'Other'];
        const packageType = validPackageTypes.find(p => p.toLowerCase() === packageTypeRaw.toLowerCase()) || 'Box';

        const quantity = parseInt(row['quantity'] || '0', 10) || 0;
        const weight = parseFloat(row['weight'] || '0') || 0;
        const amount = parseFloat(row['amount'] || '0') || 0;
        const destination = (row['destination'] || '').trim() || null;
        const materialDescription = (row['material_description'] || '').trim() || null;
        const invoiceNo = (row['invoice_no'] || '').trim() || null;
        const invoiceAmount = parseFloat(row['invoice_amount'] || '0') || 0;
        const ewayBillNo = (row['eway_bill_no'] || '').trim() || null;
        const otherChargesTypeRaw = (row['other_charges_type (Hammali/Loading/Unloading/Door Delivery/Other)'] || row['other_charges_type'] || '').trim() || null;
        const otherCharges = parseFloat(row['other_charges'] || '0') || 0;
        const vehicleNumber = (row['vehicle_number'] || '').trim() || null;

        // Sky Transport specific fields
        const loadTypeRaw = (row['load_type (FTL/PTL)'] || row['load_type'] || '').trim().toUpperCase();
        let loadType: string | null = null;
        let vendorId: string | null = null;
        let localCartingAgentId: string | null = null;

        if (isSkyTransport) {
          if (loadTypeRaw && ['FTL', 'PTL'].includes(loadTypeRaw)) {
            loadType = loadTypeRaw;
          } else if (loadTypeRaw) {
            errors.push(`Row ${rowNum}: Invalid Load Type "${loadTypeRaw}". Use FTL or PTL`);
            continue;
          }

          // Resolve vendor by name (non-blocking - skip if not found)
          const vendorNameRaw = (row['vendor_name'] || '').trim();
          if (vendorNameRaw) {
            const vendor = vendors.find(v => v.vendor_name.toLowerCase() === vendorNameRaw.toLowerCase());
            if (vendor) {
              if (loadType && vendor.vendor_type && vendor.vendor_type !== loadType && vendor.vendor_type !== 'Both') {
                errors.push(`Row ${rowNum}: Warning - Vendor "${vendorNameRaw}" is ${vendor.vendor_type} but Load Type is ${loadType}. Vendor skipped.`);
              } else {
                vendorId = vendor.id;
              }
            }
            // If vendor not found, just skip - don't block import
          }

          // Resolve local carting agent by name (non-blocking)
          const cartingAgentRaw = (row['local_carting_agent_name'] || '').trim();
          if (cartingAgentRaw) {
            const agent = vendors.find(v => v.vendor_name.toLowerCase() === cartingAgentRaw.toLowerCase());
            if (agent) localCartingAgentId = agent.id;
            // If not found, just skip - don't block import
          }
        }

        // Auto-generate LR number
        const { data: autoLrNumber, error: lrNumError } = await supabase
          .rpc('generate_lr_number', { p_company_id: selectedCompany.id });
        if (lrNumError || !autoLrNumber) {
          errors.push(`Row ${rowNum}: Failed to generate LR number`);
          continue;
        }

        const { data: insertedLR, error: lrError } = await supabase
          .from('lrs')
          .insert({
            company_id: selectedCompany.id,
            lr_number: row['lr_number']?.trim() || autoLrNumber,
            lr_date: format(lrDate, 'yyyy-MM-dd'),
            lr_type: lrType as 'to_pay' | 'paid' | 'tbb',
            consignor_id: consignor.id,
            consignee_id: consignee.id,
            total_packages: quantity,
            total_weight: weight,
            total_amount: amount,
            package_type: packageType,
            destination: destination,
            invoice_no: invoiceNo,
            invoice_amount: invoiceAmount,
            eway_bill_no: ewayBillNo,
            other_charges_type: otherChargesTypeRaw,
            other_charges: otherCharges,
            private_marka: privateMarka || null,
            remarks: row['remarks']?.trim() || null,
            created_by: user.id,
            print_amount: lrType !== 'tbb',
            load_type: loadType,
            local_carting_agent_id: localCartingAgentId,
            vehicle_number: vehicleNumber,
          })
          .select('id')
          .single();

        if (lrError) {
          errors.push(`Row ${rowNum}: ${lrError.message}`);
          continue;
        }

        // Insert lr_item if material_description is provided
        if (materialDescription && insertedLR) {
          await supabase.from('lr_items').insert({
            lr_id: insertedLR.id,
            sr_no: 1,
            material_description: materialDescription,
            quantity: quantity,
            weight: weight,
            rate: quantity > 0 && amount > 0 ? amount / quantity : 0,
            amount: amount,
          });
        }

        if (lrError) {
          errors.push(`Row ${rowNum}: ${lrError.message}`);
          continue;
        }

        if (privateMarka) {
          existingPrivateMarkas.add(privateMarka.toLowerCase());
        }

        success++;
      } catch (error: any) {
        errors.push(`Row ${rowNum}: ${error.message}`);
      }
    }

    queryClient.invalidateQueries({ queryKey: ['recent-lrs'] });

    return { success, errors };
  };

  const getLRTypeBadge = (type: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
      to_pay: 'default',
      paid: 'secondary',
      tbb: 'outline',
    };
    const labels: Record<string, string> = {
      to_pay: 'To Pay',
      paid: 'Paid',
      tbb: 'TBB',
    };
    return <Badge variant={variants[type] || 'default'}>{labels[type] || type}</Badge>;
  };

  const isLREditable = (_lrId: string) => {
    return true;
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">LR Entry</h1>
              <p className="text-muted-foreground">Create new Lorry Receipt</p>
            </div>
          </div>
          <Button onClick={() => setUploadDialogOpen(true)} className="gap-2">
            <Upload className="h-4 w-4" />
            Upload
          </Button>
        </div>

        {/* LR Entry Form */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{editingLR ? 'Edit LR' : 'New LR'}</CardTitle>
                <CardDescription>
                  {editingLR 
                    ? `Editing LR: ${editingLR.lr_number}` 
                    : 'Fill in the details below to create a new Lorry Receipt'}
                </CardDescription>
              </div>
              {editingLR && (
                <Button variant="outline" onClick={handleCancelEdit}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel Edit
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <LREntryForm
              key={formKey}
              consignors={consignors}
              consignees={consignees}
              products={products}
              rates={rates}
              vendors={vendors}
              isSkyTransport={isSkyTransport}
              onSubmit={handleSubmit}
              isSubmitting={createMutation.isPending || updateMutation.isPending}
              initialData={editingLR || undefined}
              onAddConsignor={handleAddConsignor}
              onAddConsignee={handleAddConsignee}
              generatedLRNumber={generatedLRNumber}
              onRegenerateLRNumber={generateLRNumber}
            />
          </CardContent>
        </Card>

        {/* Recent LRs */}
        <Card className="flex flex-col flex-1 min-h-0">
          <CardHeader className="flex-shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>All LRs</CardTitle>
                <CardDescription>
                  {filteredLRs.length} of {recentLRs.length} LRs shown
                </CardDescription>
              </div>
              {isSuperAdmin && selectedLRIds.size > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setBulkDeleteDialogOpen(true)}
                  className="gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete {selectedLRIds.size} Selected
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0 sm:p-6">
            {bulkDeleteLRMutation.isPending && bulkDeleteProgress && (
              <div className="mb-4 rounded-lg border border-border bg-card p-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span>Deleting {bulkDeleteProgress.current} of {bulkDeleteProgress.total} LRs</span>
                  <span className="font-medium">{Math.round((bulkDeleteProgress.current / bulkDeleteProgress.total) * 100)}%</span>
                </div>
                <Progress
                  value={(bulkDeleteProgress.current / bulkDeleteProgress.total) * 100}
                  className="h-2"
                />
              </div>
            )}
            <div className="overflow-auto border rounded-lg">
              <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  {isSuperAdmin && (
                    <TableHead className="w-[40px]">
                      <Checkbox
                        checked={filteredLRs.length > 0 && selectedLRIds.size === filteredLRs.length}
                        onCheckedChange={toggleSelectAll}
                      />
                    </TableHead>
                  )}
                  <TableHead className="min-w-[120px]">
                    LR No.
                    <ColumnFilter
                      value={lrFilters.lr_number}
                      onChange={(v) => handleLRFilterChange('lr_number', v)}
                      placeholder="Filter..."
                      suggestions={recentLRs.map((lr: any) => lr.lr_number).filter(Boolean)}
                    />
                  </TableHead>
                  <TableHead className="min-w-[110px]">
                    Date
                    <ColumnFilter
                      value={lrFilters.date}
                      onChange={(v) => handleLRFilterChange('date', v)}
                      placeholder="dd/mm/yyyy"
                    />
                  </TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="min-w-[150px]">
                    Consignor
                    <ColumnFilter
                      value={lrFilters.consignor}
                      onChange={(v) => handleLRFilterChange('consignor', v)}
                      placeholder="Filter..."
                      suggestions={[...new Set(recentLRs.map((lr: any) => lr.consignors?.consignor_name).filter(Boolean))]}
                    />
                  </TableHead>
                  <TableHead className="min-w-[150px]">
                    Consignee
                    <ColumnFilter
                      value={lrFilters.consignee}
                      onChange={(v) => handleLRFilterChange('consignee', v)}
                      placeholder="Filter..."
                      suggestions={[...new Set(recentLRs.map((lr: any) => lr.consignees?.consignee_name).filter(Boolean))]}
                    />
                  </TableHead>
                  <TableHead className="min-w-[120px]">Destination</TableHead>
                  <TableHead className="min-w-[150px]">Description</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead className="text-right">Freight</TableHead>
                  <TableHead className="text-right">Other</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="min-w-[110px]">
                    Status
                    <ColumnFilter
                      value={lrFilters.status}
                      onChange={(v) => handleLRFilterChange('status', v)}
                      placeholder="Filter..."
                      suggestions={['pending', 'delivered', 'partial', 'not_delivered', 'cancelled']}
                    />
                  </TableHead>
                  <TableHead className="text-center sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLRs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isSuperAdmin ? 15 : 14} className="text-center text-muted-foreground py-8">
                      {Object.values(lrFilters).some(v => v.trim()) 
                        ? 'No LRs match your filters' 
                        : 'No LRs created yet'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLRs.map((lr: any) => (
                    <TableRow key={lr.id} className={selectedLRIds.has(lr.id) ? 'bg-muted/50' : ''}>
                      {isSuperAdmin && (
                        <TableCell>
                          <Checkbox
                            checked={selectedLRIds.has(lr.id)}
                            onCheckedChange={() => toggleSelectLR(lr.id)}
                          />
                        </TableCell>
                      )}
                      <TableCell className="font-medium">{lr.lr_number}</TableCell>
                      <TableCell>{format(new Date(lr.lr_date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>{getLRTypeBadge(lr.lr_type)}</TableCell>
                      <TableCell>{lr.consignors?.consignor_name || '-'}</TableCell>
                      <TableCell className="font-hindi">{lr.consignees?.consignee_name || '-'}</TableCell>
                      <TableCell>{lr.destination || '-'}</TableCell>
                      <TableCell>{lr.lr_items?.[0]?.material_description || '-'}</TableCell>
                      <TableCell className="text-right">{lr.total_packages}</TableCell>
                      <TableCell className="text-right">{lr.total_weight} kg</TableCell>
                      <TableCell className="text-right">₹{lr.total_amount?.toFixed(2)}</TableCell>
                      <TableCell className="text-right">{(lr.other_charges || 0) > 0 ? `₹${lr.other_charges.toFixed(2)}` : '-'}</TableCell>
                      <TableCell className="text-right font-medium">₹{((lr.total_amount || 0) + (lr.other_charges || 0)).toFixed(2)}</TableCell>
                      <TableCell>
                        {lr.is_cancelled ? (
                          <Badge variant="destructive" className="text-xs">Cancelled</Badge>
                        ) : lr.delivery_status === 'delivered' ? (
                          <Badge variant="outline" className="text-xs border-success text-success">Delivered</Badge>
                        ) : lr.delivery_status === 'partial' ? (
                          <Badge variant="outline" className="text-xs border-warning text-warning">Partial</Badge>
                        ) : lr.delivery_status === 'not_delivered' ? (
                          <Badge variant="destructive" className="text-xs">Not Delivered</Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">Pending</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center sticky right-0 bg-card z-10 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                        <div className="flex items-center justify-center gap-1">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handlePrintLR(lr)}
                                >
                                  <Printer className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Print LR</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                {isLREditable(lr.id) ? (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEditLR(lr)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    disabled
                                  >
                                    <Lock className="h-4 w-4 text-muted-foreground" />
                                  </Button>
                                )}
                              </TooltipTrigger>
                              <TooltipContent>
                                {isLREditable(lr.id) ? 'Edit LR' : 'LR is in manifest - cannot edit'}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                {isLREditable(lr.id) ? (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleOpenCancelDialog(lr)}
                                    className="text-destructive hover:text-destructive"
                                  >
                                    <Ban className="h-4 w-4" />
                                  </Button>
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    disabled
                                  >
                                    <Ban className="h-4 w-4 text-muted-foreground" />
                                  </Button>
                                )}
                              </TooltipTrigger>
                              <TooltipContent>
                                {isLREditable(lr.id) ? 'Cancel LR' : 'LR is in manifest - cannot cancel'}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                          {isSuperAdmin && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => {
                                      setDeletingLR(lr);
                                      setDeleteDialogOpen(true);
                                    }}
                                    className="text-destructive hover:text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Delete LR Permanently</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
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
      </div>

      {/* Print Dialog */}
      <LRPrintDialog
        open={printDialogOpen}
        onOpenChange={setPrintDialogOpen}
        data={printLRData}
        podToken={printPodToken}
      />

      {/* CSV Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload LRs from CSV</DialogTitle>
          </DialogHeader>
          <CSVUpload
            templateHeaders={[
              'lr_date',
              'lr_type (to_pay/paid/tbb)',
              'consignor_code',
              'consignee_code',
              'destination',
              'package_type (Box/Bag/Bucket/Drum/Other)',
              'quantity',
              'weight',
              'amount',
              'material_description',
              'invoice_no',
              'invoice_amount',
              'eway_bill_no',
              'other_charges_type (Hammali/Loading/Unloading/Door Delivery/Other)',
              'other_charges',
              'private_marka',
              'remarks',
              'vehicle_number',
              ...(isSkyTransport ? ['load_type (FTL/PTL)', 'vendor_name', 'local_carting_agent_name'] : [])
            ]}
            templateFileName={isSkyTransport ? "lr_upload_sky_transport_template.csv" : "lr_upload_template.csv"}
            onUpload={handleCSVUpload}
            onValidate={handleCSVValidate}
            sampleData={[
              {
                'lr_date': '28/01/2026',
                'lr_type (to_pay/paid/tbb)': 'to_pay',
                'consignor_code': 'CNR00001',
                'consignee_code': 'CNE00001',
                'destination': 'Mumbai',
                'package_type (Box/Bag/Bucket/Drum/Other)': 'Box',
                'quantity': '10',
                'weight': '100',
                'amount': '500',
                'material_description': 'Electronics',
                'invoice_no': 'INV-001',
                'invoice_amount': '50000',
                'eway_bill_no': 'EWB123456',
                'other_charges_type (Hammali/Loading/Unloading/Door Delivery/Other)': 'Hammali',
                'other_charges': '50',
                'private_marka': 'ABC123',
                'remarks': 'Sample LR',
                'vehicle_number': 'MH12AB1234',
                ...(isSkyTransport ? { 'load_type (FTL/PTL)': 'FTL', 'vendor_name': 'Sample Transport', 'local_carting_agent_name': '' } : {})
              },
              ...(isSkyTransport ? [{
                'lr_date': '28/01/2026',
                'lr_type (to_pay/paid/tbb)': 'to_pay',
                'consignor_code': 'CNR00001',
                'consignee_code': 'CNE00001',
                'destination': 'Pune',
                'package_type (Box/Bag/Bucket/Drum/Other)': 'Box',
                'quantity': '5',
                'weight': '50',
                'amount': '300',
                'material_description': 'Garments',
                'invoice_no': 'INV-002',
                'invoice_amount': '25000',
                'eway_bill_no': '',
                'other_charges_type (Hammali/Loading/Unloading/Door Delivery/Other)': '',
                'other_charges': '0',
                'private_marka': 'DEF456',
                'remarks': 'PTL Sample',
                'vehicle_number': 'MH14CD5678',
                'load_type (FTL/PTL)': 'PTL',
                'vendor_name': 'Sample Transport',
                'local_carting_agent_name': 'Local Cart Agent'
              }] : [])
            ]}
          />
        </DialogContent>
      </Dialog>

      {/* Cancel LR Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel LR {cancellingLR?.lr_number}?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will mark the LR as cancelled. Cancelled LRs will not appear in reports and cannot be used in manifests or invoices.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-4">
            <Label htmlFor="cancel-reason">Reason for Cancellation (Optional)</Label>
            <Textarea
              id="cancel-reason"
              placeholder="Enter reason for cancelling this LR..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setCancellingLR(null)}>
              Keep LR
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => cancelLRMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={cancelLRMutation.isPending}
            >
              {cancelLRMutation.isPending ? 'Cancelling...' : 'Cancel LR'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete LR Dialog (Super Admin) */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete LR {deletingLR?.lr_number}?</AlertDialogTitle>
            <AlertDialogDescription>
              This action is irreversible. The LR and all related data (items, deliveries, POD uploads, manifest links, invoice links) will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingLR(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteLRMutation.mutate()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteLRMutation.isPending}
            >
              {deleteLRMutation.isPending ? 'Deleting...' : 'Delete Permanently'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Dialog (Super Admin) */}
      <AlertDialog open={bulkDeleteDialogOpen} onOpenChange={(open) => { if (!bulkDeleteLRMutation.isPending) setBulkDeleteDialogOpen(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete {selectedLRIds.size} LR(s)?</AlertDialogTitle>
            <AlertDialogDescription>
              This action is irreversible. All selected LRs and their related data (items, deliveries, POD uploads, manifest links, invoice links) will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {bulkDeleteProgress && (
            <div className="space-y-2 py-2">
              <div className="flex items-center justify-between text-sm">
                <span>Deleting {bulkDeleteProgress.current} of {bulkDeleteProgress.total}</span>
                <span className="font-bold">{Math.round((bulkDeleteProgress.current / bulkDeleteProgress.total) * 100)}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                <div
                  className="bg-destructive h-full rounded-full transition-all duration-300"
                  style={{ width: `${(bulkDeleteProgress.current / bulkDeleteProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkDeleteLRMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => bulkDeleteLRMutation.mutate(Array.from(selectedLRIds))}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={bulkDeleteLRMutation.isPending}
            >
              {bulkDeleteLRMutation.isPending ? `Deleting ${bulkDeleteProgress?.current || 0}/${bulkDeleteProgress?.total || selectedLRIds.size}...` : `Delete ${selectedLRIds.size} LR(s)`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MainLayout>
  );
}
