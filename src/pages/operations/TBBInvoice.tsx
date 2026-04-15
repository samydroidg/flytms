import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { FileText, Search, Receipt, Loader2, Building2, Printer, History, Pencil } from 'lucide-react';
import { ColumnFilter } from '@/components/operations/ColumnFilter';
import { InvoicePrintDialog } from '@/components/operations/InvoicePrintDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { matchesHindiName } from '@/utils/hindiPhoneticMapping';

interface LRWithDetails {
  id: string;
  lr_number: string;
  lr_date: string;
  total_amount: number;
  total_packages: number;
  total_weight: number;
  consignor_id: string;
  from_town_id: string | null;
  to_town_id: string | null;
  destination: string | null;
  package_type: string | null;
  consignee: { consignee_name: string } | null;
  from_town: { town_name: string } | null;
  to_town: { town_name: string } | null;
  rate_source?: 'lr' | 'rate_master' | 'not_found';
  matched_rate?: number;
  calculated_amount?: number;
}

interface ConsignorDetails {
  id: string;
  consignor_name: string;
  consignor_code: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  gst_no: string | null;
  mobile: string | null;
  email: string | null;
}

interface InvoiceWithDetails {
  id: string;
  invoice_number: string;
  invoice_date: string;
  total_amount: number;
  total_lrs: number;
  consignor: { consignor_name: string; consignor_code: string } | null;
}

export default function TBBInvoice() {
  const { selectedCompany, user } = useAuth();
  const queryClient = useQueryClient();
  
  // Form state
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState<Date | null>(new Date());
  const [selectedConsignorId, setSelectedConsignorId] = useState<string>('');
  const [partyOpen, setPartyOpen] = useState(false);
  const [partySearch, setPartySearch] = useState('');
  const [fromDate, setFromDate] = useState<Date | null>(startOfMonth(new Date()));
  const [toDate, setToDate] = useState<Date | null>(endOfMonth(new Date()));
  const [selectedLrIds, setSelectedLrIds] = useState<Set<string>>(new Set());
  const [hasSearched, setHasSearched] = useState(false);
  const [editedRates, setEditedRates] = useState<Record<string, number>>({});
  const [lrFilters, setLrFilters] = useState({ lr_number: '', to_town: '', pkg_type: '' });
  
  // Edit mode state
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  
  // Invoice print state
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<any>(null);
  
  // Recent invoices filters
  const [invoiceFilters, setInvoiceFilters] = useState({
    invoice_number: '',
    date: '',
    consignor: '',
    amount: '',
  });

  // Generate invoice number on mount
  useEffect(() => {
    const generateNumber = async () => {
      if (!selectedCompany?.id) return;
      
      const { data, error } = await supabase
        .rpc('generate_invoice_number', { p_company_id: selectedCompany.id });
      
      if (!error && data) {
        setInvoiceNumber(data);
      }
    };
    
    generateNumber();
  }, [selectedCompany?.id]);

  // Fetch consignors
  const { data: consignors } = useQuery({
    queryKey: ['consignors-full', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const { data, error } = await supabase
        .from('consignors')
        .select('id, consignor_name, consignor_code, address, city, state, pincode, gst_no, mobile, email')
        .eq('company_id', selectedCompany.id)
        .eq('is_active', true)
        .order('consignor_name');
      if (error) throw error;
      return data as ConsignorDetails[];
    },
    enabled: !!selectedCompany?.id,
  });

  // Fetch recent invoices
  const { data: recentInvoices } = useQuery({
    queryKey: ['recent-invoices', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const { data, error } = await supabase
        .from('invoices')
        .select(`
          id,
          invoice_number,
          invoice_date,
          total_amount,
          total_lrs,
          consignor:consignors(consignor_name, consignor_code)
        `)
        .eq('company_id', selectedCompany.id)
        .order('invoice_date', { ascending: false });
      if (error) throw error;
      return data as InvoiceWithDetails[];
    },
    enabled: !!selectedCompany?.id,
  });

  // Filter recent invoices
  const filteredInvoices = useMemo(() => {
    if (!recentInvoices) return [];
    return recentInvoices.filter(inv => {
      const invoiceNumMatch = !invoiceFilters.invoice_number || 
        inv.invoice_number?.toLowerCase().includes(invoiceFilters.invoice_number.toLowerCase());
      const dateMatch = !invoiceFilters.date || 
        format(new Date(inv.invoice_date), 'dd/MM/yyyy').includes(invoiceFilters.date);
      const consignorMatch = !invoiceFilters.consignor || 
        inv.consignor?.consignor_name?.toLowerCase().includes(invoiceFilters.consignor.toLowerCase());
      const amountMatch = !invoiceFilters.amount || 
        inv.total_amount?.toString().includes(invoiceFilters.amount);
      return invoiceNumMatch && dateMatch && consignorMatch && amountMatch;
    });
  }, [recentInvoices, invoiceFilters]);

  const handleInvoiceFilterChange = (key: string, value: string) => {
    setInvoiceFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearInvoiceFilters = () => {
    setInvoiceFilters({ invoice_number: '', date: '', consignor: '', amount: '' });
  };

  // Get selected consignor details
  const selectedConsignor = useMemo(() => {
    return consignors?.find(c => c.id === selectedConsignorId);
  }, [consignors, selectedConsignorId]);

  // Fetch TBB LRs for selected consignor
  const { data: tbbLRs, isLoading, refetch } = useQuery({
    queryKey: ['tbb-lrs-consignor', selectedCompany?.id, selectedConsignorId, fromDate, toDate, editingInvoiceId],
    queryFn: async () => {
      if (!selectedCompany?.id || !selectedConsignorId || !fromDate || !toDate) return [];
      
      // Get TBB LRs for this consignor in date range (only delivered ones)
      const { data: lrs, error } = await supabase
        .from('lrs')
        .select(`
          id,
          lr_number,
          lr_date,
          total_amount,
          total_packages,
          total_weight,
          consignor_id,
          from_town_id,
          to_town_id,
          destination,
          package_type,
          consignee:consignees(consignee_name),
          from_town:towns!lrs_from_town_id_fkey(town_name),
          to_town:towns!lrs_to_town_id_fkey(town_name)
        `)
        .eq('company_id', selectedCompany.id)
        .eq('consignor_id', selectedConsignorId)
        .eq('lr_type', 'tbb')
        .eq('is_cancelled', false)
        .eq('delivery_status', 'delivered')
        .gte('lr_date', format(fromDate, 'yyyy-MM-dd'))
        .lte('lr_date', format(toDate, 'yyyy-MM-dd'))
        .order('lr_date', { ascending: true });

      if (error) throw error;

      // Fetch rates from rate master for this consignor
      const { data: ratesData } = await supabase
        .from('rates')
        .select('*')
        .eq('company_id', selectedCompany.id)
        .eq('consignor_id', selectedConsignorId)
        .eq('is_active', true);

      // Get already invoiced LR IDs
      const { data: invoicedItems, error: invoiceError } = await supabase
        .from('invoice_items')
        .select('lr_id');

      if (invoiceError) throw invoiceError;

      const invoicedLrIds = new Set(invoicedItems?.map(item => item.lr_id) || []);

      // When editing, don't filter out LRs that belong to the current invoice
      let editingLrIds = new Set<string>();
      if (editingInvoiceId) {
        const { data: editItems } = await supabase
          .from('invoice_items')
          .select('lr_id')
          .eq('invoice_id', editingInvoiceId);
        editingLrIds = new Set(editItems?.map(item => item.lr_id) || []);
      }

      // Apply rate master rates strictly for TBB LRs
      const processedLrs = (lrs || []).filter(lr => !invoicedLrIds.has(lr.id) || editingLrIds.has(lr.id)).map(lr => {
        const lrData = lr as any;
        const pkgType = (lrData.package_type || 'Box').toLowerCase().trim();
        const packages = Number(lrData.total_packages || 0);
        const weight = Number(lrData.total_weight || 0);
        
        let matchedRate = 0;
        let calculatedAmount = 0;
        let rateSource: 'lr' | 'rate_master' | 'not_found' = 'not_found';

        if (ratesData && ratesData.length > 0) {
          // Get LR destination for text-based matching (use both town name and destination text)
          const lrToTownName = (lrData.to_town?.town_name || '').toLowerCase().trim();
          const lrDestination = (lrData.destination || '').toLowerCase().trim();
          const lrFromTown = (lrData.from_town?.town_name || '').toLowerCase().trim();

          // Helper: fuzzy text match (exact, startsWith, or one contains the other)
          const fuzzyMatch = (a: string, b: string): boolean => {
            if (!a || !b) return false;
            if (a === b) return true;
            if (a.startsWith(b) || b.startsWith(a)) return true;
            if (a.includes(b) || b.includes(a)) return true;
            return false;
          };
          
          // Find matching rate: Consignor (already filtered) + From Town + To Town
          const matchingRate = ratesData.find((r: any) => {
            const withinDate = new Date(r.effective_date) <= new Date(lrData.lr_date) && 
              (!r.end_date || new Date(r.end_date) >= new Date(lrData.lr_date));
            if (!withinDate) return false;
            
            // Match From Town
            let fromMatch = false;
            if (r.from_town_id && lrData.from_town_id) {
              fromMatch = r.from_town_id === lrData.from_town_id;
            } else if (r.from_location && lrFromTown) {
              fromMatch = fuzzyMatch(r.from_location.toLowerCase().trim(), lrFromTown);
            } else if (!r.from_town_id && !r.from_location) {
              fromMatch = true; // No from filter = matches all
            }
            if (!fromMatch) return false;
            
            // Match To Town - try town_id first, then text matching against both town name and destination
            let toMatch = false;
            if (r.to_town_id && lrData.to_town_id) {
              toMatch = r.to_town_id === lrData.to_town_id;
            } else if (r.to_location) {
              const rateToLoc = r.to_location.toLowerCase().trim();
              // Match against town name OR destination text with fuzzy matching
              toMatch = (lrToTownName && fuzzyMatch(rateToLoc, lrToTownName)) ||
                        (lrDestination && fuzzyMatch(rateToLoc, lrDestination));
            } else if (!r.to_town_id && !r.to_location) {
              toMatch = true; // No to filter = matches all
            }
            return toMatch;
          });

          if (matchingRate) {
            // Apply rate based on package type
            if (pkgType === 'bag' || pkgType === 'bags') {
              matchedRate = Number(matchingRate.rate_per_package || 0);
              calculatedAmount = packages * matchedRate;
            } else if (pkgType === 'box' || pkgType === 'boxes') {
              matchedRate = Number(matchingRate.rate_per_box || 0);
              calculatedAmount = packages * matchedRate;
            } else {
              // Other package types - use rate_per_kg
              matchedRate = Number(matchingRate.rate_per_kg || 0);
              calculatedAmount = weight * matchedRate;
            }
            rateSource = 'rate_master';
          }
        }

        return {
          ...lrData,
          package_type: lrData.package_type || 'Box',
          total_amount: calculatedAmount,
          rate_source: rateSource,
          matched_rate: matchedRate,
          calculated_amount: calculatedAmount,
        } as LRWithDetails;
      });

      return processedLrs;
    },
    enabled: false,
  });

  const handleSearch = () => {
    if (!selectedConsignorId) {
      toast.error('Please select a Bill To party first');
      return;
    }
    if (!fromDate || !toDate) {
      toast.error('Please select both From and To dates');
      return;
    }
    setHasSearched(true);
    setSelectedLrIds(new Set());
    setEditedRates({});
    setLrFilters({ lr_number: '', to_town: '', pkg_type: '' });
    refetch();
    refetch();
  };

  const toggleLRSelection = (lrId: string) => {
    setSelectedLrIds(prev => {
      const next = new Set(prev);
      if (next.has(lrId)) {
        next.delete(lrId);
      } else {
        next.add(lrId);
      }
      return next;
    });
  };

  const toggleAllLRs = () => {
    if (!tbbLRs) return;
    
    if (selectedLrIds.size === tbbLRs.length) {
      setSelectedLrIds(new Set());
    } else {
      setSelectedLrIds(new Set(tbbLRs.map(lr => lr.id)));
    }
  };

  // Get effective rate and amount for an LR (considering manual edits)
  const getEffectiveRateAndAmount = (lr: LRWithDetails) => {
    const editedRate = editedRates[lr.id];
    const rate = editedRate !== undefined ? editedRate : (lr.matched_rate || 0);
    const pkgType = (lr.package_type || 'Box').toLowerCase().trim();
    const packages = Number(lr.total_packages || 0);
    const weight = Number(lr.total_weight || 0);
    
    let amount: number;
    if (pkgType === 'bag' || pkgType === 'bags') {
      amount = packages * rate;
    } else if (pkgType === 'box' || pkgType === 'boxes') {
      amount = packages * rate;
    } else {
      amount = weight * rate;
    }
    return { rate, amount };
  };

  const handleRateEdit = (lrId: string, newRate: number) => {
    setEditedRates(prev => ({ ...prev, [lrId]: newRate }));
  };

  const filteredTbbLRs = useMemo(() => {
    if (!tbbLRs) return [];
    return tbbLRs.filter(lr => {
      const lrNumMatch = !lrFilters.lr_number || lr.lr_number?.toLowerCase().includes(lrFilters.lr_number.toLowerCase());
      const toMatch = !lrFilters.to_town || (lr.to_town?.town_name || lr.destination || '').toLowerCase().includes(lrFilters.to_town.toLowerCase());
      const pkgMatch = !lrFilters.pkg_type || (lr.package_type || 'Box').toLowerCase().includes(lrFilters.pkg_type.toLowerCase());
      return lrNumMatch && toMatch && pkgMatch;
    });
  }, [tbbLRs, lrFilters]);

  const selectedTotal = useMemo(() => {
    if (!tbbLRs) return 0;
    return tbbLRs
      .filter(lr => selectedLrIds.has(lr.id))
      .reduce((sum, lr) => sum + getEffectiveRateAndAmount(lr).amount, 0);
  }, [tbbLRs, selectedLrIds, editedRates]);

  const createInvoiceMutation = useMutation({
    mutationFn: async () => {
      if (!selectedCompany?.id || !fromDate || !toDate || !selectedConsignorId) {
        throw new Error('Missing required data');
      }

      if (selectedLrIds.size === 0) {
        throw new Error('No LRs selected');
      }

      const selectedLrs = tbbLRs?.filter(lr => selectedLrIds.has(lr.id)) || [];
      
      // Validate: check all selected LRs have rates
      const lrsWithoutRate = selectedLrs.filter(lr => {
        const { rate } = getEffectiveRateAndAmount(lr);
        return rate === 0 && lr.rate_source === 'not_found';
      });
      if (lrsWithoutRate.length > 0) {
        const missingLrs = lrsWithoutRate.map(lr => lr.lr_number).join(', ');
        throw new Error(`Rate not defined in Rate Master for: ${missingLrs}. Please define rates for the respective Consignor / Town / Package Type.`);
      }
      
      const totalAmount = selectedLrs.reduce((sum, lr) => sum + getEffectiveRateAndAmount(lr).amount, 0);

      // Check if invoice number already exists
      const { data: existingInvoice } = await supabase
        .from('invoices')
        .select('id')
        .eq('company_id', selectedCompany.id)
        .eq('invoice_number', invoiceNumber)
        .maybeSingle();

      let finalInvoiceNumber = invoiceNumber;
      if (existingInvoice) {
        // Generate a new invoice number
        const { data: newNumber } = await supabase
          .rpc('generate_invoice_number', { p_company_id: selectedCompany.id });
        if (newNumber) {
          finalInvoiceNumber = newNumber;
          setInvoiceNumber(newNumber);
        }
      }

      // Create invoice
      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert({
          company_id: selectedCompany.id,
          invoice_number: finalInvoiceNumber,
          invoice_date: format(invoiceDate || new Date(), 'yyyy-MM-dd'),
          consignor_id: selectedConsignorId,
          from_date: format(fromDate, 'yyyy-MM-dd'),
          to_date: format(toDate, 'yyyy-MM-dd'),
          total_amount: totalAmount,
          total_lrs: selectedLrs.length,
          created_by: user?.id,
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Create invoice items
      const invoiceItems = selectedLrs.map(lr => ({
        invoice_id: invoice.id,
        lr_id: lr.id,
        amount: getEffectiveRateAndAmount(lr).amount,
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(invoiceItems);

      if (itemsError) {
        // Rollback: delete the invoice if items failed
        await supabase.from('invoices').delete().eq('id', invoice.id);
        throw itemsError;
      }

      return { invoiceNumber: finalInvoiceNumber, totalAmount, lrCount: selectedLrs.length };
    },
    onSuccess: async (result) => {
      toast.success(`Invoice ${result.invoiceNumber} created with ${result.lrCount} LRs (₹${result.totalAmount.toLocaleString()})`);
      
      // Reset form
      setSelectedLrIds(new Set());
      setSelectedConsignorId('');
      setHasSearched(false);
      
      // Generate new invoice number
      const { data } = await supabase
        .rpc('generate_invoice_number', { p_company_id: selectedCompany?.id });
      if (data) setInvoiceNumber(data);
      
      queryClient.invalidateQueries({ queryKey: ['tbb-lrs-consignor'] });
      queryClient.invalidateQueries({ queryKey: ['recent-invoices'] });
      
      // Reset edit mode
      setIsEditMode(false);
      setEditingInvoiceId(null);
    },
    onError: (error) => {
      toast.error(`Failed to create invoice: ${error.message}`);
    },
  });

  // Handle print invoice
  const handlePrintInvoice = async (invoiceId: string) => {
    // Fetch invoice details with LRs
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select(`
        *,
        consignor:consignors(*)
      `)
      .eq('id', invoiceId)
      .single();

    if (invoiceError) {
      toast.error('Failed to fetch invoice details');
      return;
    }

    // Fetch company details
    const { data: companyData, error: companyError } = await supabase
      .from('companies')
      .select('*')
      .eq('id', invoice.company_id)
      .single();

    if (companyError) {
      toast.error('Failed to fetch company details');
      return;
    }

    // Fetch invoice items with LR details including package_type
    const { data: invoiceItems, error: itemsError } = await supabase
      .from('invoice_items')
      .select(`
        *,
        lr:lrs(
          lr_number,
          lr_date,
          total_packages,
          total_weight,
          total_amount,
          package_type,
          destination,
          to_town:towns!lrs_to_town_id_fkey(town_name)
        )
      `)
      .eq('invoice_id', invoiceId);

    if (itemsError) {
      toast.error('Failed to fetch invoice items');
      return;
    }

    // Build print data with all consignor and company details
    const printData = {
      invoice_number: invoice.invoice_number,
      invoice_date: invoice.invoice_date,
      consignor: invoice.consignor ? {
        name: invoice.consignor.consignor_name,
        code: invoice.consignor.consignor_code,
        address: invoice.consignor.address,
        city: invoice.consignor.city,
        state: invoice.consignor.state,
        pincode: invoice.consignor.pincode,
        gst_no: invoice.consignor.gst_no,
        mobile: invoice.consignor.mobile,
        mobile_2: invoice.consignor.mobile_2,
        mobile_3: invoice.consignor.mobile_3,
        email: invoice.consignor.email,
        contact_name: invoice.consignor.contact_name,
        contact_name_2: invoice.consignor.contact_name_2,
        contact_name_3: invoice.consignor.contact_name_3,
      } : null,
      items: invoiceItems?.map((item: any, idx: number) => ({
        sr_no: idx + 1,
        lr_number: item.lr?.lr_number || '-',
        lr_date: item.lr?.lr_date || '-',
        to_town: item.lr?.to_town?.town_name || item.lr?.destination || '-',
        quantity: item.lr?.total_packages || 0,
        package_type: item.lr?.package_type || 'Box',
        weight: item.lr?.total_weight || 0,
        rate: (() => {
          const amt = item.amount || 0;
          const pkgs = item.lr?.total_packages || 0;
          const wt = item.lr?.total_weight || 0;
          const pkgType = (item.lr?.package_type || 'Box').toLowerCase().trim();
          // For Bag/Box: rate = amount / packages; for Other: rate = amount / weight
          if ((pkgType === 'bag' || pkgType === 'bags' || pkgType === 'box' || pkgType === 'boxes') && pkgs > 0 && amt > 0) {
            return amt / pkgs;
          }
          if (wt > 0 && amt > 0) return amt / wt;
          return 0;
        })(),
        amount: item.amount || 0,
      })) || [],
      total_lrs: invoice.total_lrs || 0,
      total_amount: invoice.total_amount || 0,
      company: {
        name: companyData.company_name || '',
        address_line_1: companyData.address_line_1,
        address_line_2: companyData.address_line_2,
        address_line_3: companyData.address_line_3,
        city: companyData.city,
        state: companyData.state,
        pincode: companyData.pincode,
        gst_no: companyData.gst_no,
        cin_no: companyData.cin_no,
        mobile: companyData.mobile,
        mobile_2: companyData.mobile_2,
        mobile_3: companyData.mobile_3,
        email: companyData.email,
      },
    };

    setSelectedInvoiceForPrint(printData);
    setPrintDialogOpen(true);
  };

  // Handle edit invoice
  const handleEditInvoice = async (invoiceId: string) => {
    // Fetch invoice details
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select(`
        *,
        consignor:consignors(*)
      `)
      .eq('id', invoiceId)
      .single();

    if (invoiceError) {
      toast.error('Failed to fetch invoice details');
      return;
    }

    // Fetch existing invoice items with amounts AND LR details for rate back-calculation
    const { data: invoiceItems, error: itemsError } = await supabase
      .from('invoice_items')
      .select(`
        lr_id,
        amount,
        lr:lrs(total_packages, total_weight, package_type)
      `)
      .eq('invoice_id', invoiceId);

    if (itemsError) {
      toast.error('Failed to fetch invoice items');
      return;
    }

    // Back-calculate rates from saved amounts and populate editedRates
    const restoredRates: Record<string, number> = {};
    if (invoiceItems) {
      for (const item of invoiceItems) {
        const lr = (item as any).lr;
        const amount = item.amount || 0;
        if (lr && amount > 0) {
          const pkgType = (lr.package_type || 'Box').toLowerCase().trim();
          const packages = Number(lr.total_packages || 0);
          const weight = Number(lr.total_weight || 0);
          
          if ((pkgType === 'bag' || pkgType === 'bags' || pkgType === 'box' || pkgType === 'boxes') && packages > 0) {
            restoredRates[item.lr_id] = amount / packages;
          } else if (weight > 0) {
            restoredRates[item.lr_id] = amount / weight;
          }
        }
      }
    }

    // Set edit mode
    setIsEditMode(true);
    setEditingInvoiceId(invoiceId);
    setInvoiceNumber(invoice.invoice_number);
    setInvoiceDate(new Date(invoice.invoice_date));
    setSelectedConsignorId(invoice.consignor_id || '');
    setFromDate(new Date(invoice.from_date));
    setToDate(new Date(invoice.to_date));
    
    // Set saved rates BEFORE refetch so they take priority
    setEditedRates(restoredRates);
    
    // Set selected LR IDs
    const lrIds = new Set(invoiceItems?.map(item => item.lr_id) || []);
    setSelectedLrIds(lrIds);
    setHasSearched(true);
    
    // Refetch will be triggered by useEffect watching editingInvoiceId
    toast.info('Loading invoice for editing...');
  };

  // Auto-refetch when entering edit mode (state updates are async, so refetch here)
  useEffect(() => {
    if (isEditMode && editingInvoiceId && selectedConsignorId) {
      refetch();
    }
  }, [isEditMode, editingInvoiceId, selectedConsignorId]);

  // Update invoice mutation
  const updateInvoiceMutation = useMutation({
    mutationFn: async () => {
      if (!editingInvoiceId || !selectedCompany?.id || !fromDate || !toDate || !selectedConsignorId) {
        throw new Error('Missing required data');
      }

      if (selectedLrIds.size === 0) {
        throw new Error('No LRs selected');
      }

      const selectedLrs = tbbLRs?.filter(lr => selectedLrIds.has(lr.id)) || [];
      
      // Validate rates
      const lrsWithoutRate = selectedLrs.filter(lr => {
        const { rate } = getEffectiveRateAndAmount(lr);
        return rate === 0 && lr.rate_source === 'not_found';
      });
      if (lrsWithoutRate.length > 0) {
        const missingLrs = lrsWithoutRate.map(lr => lr.lr_number).join(', ');
        throw new Error(`Rate not defined in Rate Master for: ${missingLrs}`);
      }
      
      const totalAmount = selectedLrs.reduce((sum, lr) => sum + getEffectiveRateAndAmount(lr).amount, 0);

      // Update invoice
      const { error: invoiceError } = await supabase
        .from('invoices')
        .update({
          invoice_date: format(invoiceDate || new Date(), 'yyyy-MM-dd'),
          consignor_id: selectedConsignorId,
          from_date: format(fromDate, 'yyyy-MM-dd'),
          to_date: format(toDate, 'yyyy-MM-dd'),
          total_amount: totalAmount,
          total_lrs: selectedLrs.length,
        })
        .eq('id', editingInvoiceId);

      if (invoiceError) throw invoiceError;

      // Delete existing invoice items
      const { error: deleteError } = await supabase
        .from('invoice_items')
        .delete()
        .eq('invoice_id', editingInvoiceId);

      if (deleteError) throw deleteError;

      // Create new invoice items
      const invoiceItems = selectedLrs.map(lr => ({
        invoice_id: editingInvoiceId,
        lr_id: lr.id,
        amount: getEffectiveRateAndAmount(lr).amount,
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(invoiceItems);

      if (itemsError) throw itemsError;

      return { invoiceNumber, totalAmount, lrCount: selectedLrs.length };
    },
    onSuccess: async (result) => {
      toast.success(`Invoice ${result.invoiceNumber} updated with ${result.lrCount} LRs (₹${result.totalAmount.toLocaleString()})`);
      
      // Reset form
      setSelectedLrIds(new Set());
      setSelectedConsignorId('');
      setHasSearched(false);
      setIsEditMode(false);
      setEditingInvoiceId(null);
      
      // Generate new invoice number
      const { data } = await supabase
        .rpc('generate_invoice_number', { p_company_id: selectedCompany?.id });
      if (data) setInvoiceNumber(data);
      
      queryClient.invalidateQueries({ queryKey: ['tbb-lrs-consignor'] });
      queryClient.invalidateQueries({ queryKey: ['recent-invoices'] });
    },
    onError: (error) => {
      toast.error(`Failed to update invoice: ${error.message}`);
    },
  });

  // Cancel edit mode
  const handleCancelEdit = async () => {
    setIsEditMode(false);
    setEditingInvoiceId(null);
    setSelectedLrIds(new Set());
    setSelectedConsignorId('');
    setHasSearched(false);
    
    // Generate new invoice number
    const { data } = await supabase
      .rpc('generate_invoice_number', { p_company_id: selectedCompany?.id });
    if (data) setInvoiceNumber(data);
  };

  const formatAddress = (consignor: ConsignorDetails | undefined) => {
    if (!consignor) return '';
    const parts = [consignor.address, consignor.city, consignor.state, consignor.pincode].filter(Boolean);
    return parts.join(', ');
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              {isEditMode ? 'Edit Invoice' : 'Invoicing'}
            </h1>
            <p className="text-muted-foreground">
              {isEditMode ? `Editing invoice: ${invoiceNumber}` : 'Create invoices for To Be Billed LRs'}
            </p>
          </div>
          {isEditMode && (
            <Button variant="outline" onClick={handleCancelEdit}>
              Cancel Edit
            </Button>
          )}
        </div>

        {/* Invoice Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Invoice Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Invoice Number and Date Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Invoice No.</Label>
                <Input 
                  value={invoiceNumber} 
                  readOnly 
                  className="bg-muted font-medium"
                />
              </div>
              <div className="space-y-2">
                <Label>Invoice Date</Label>
                <DateInput
                  value={invoiceDate}
                  onChange={setInvoiceDate}
                  className="bg-muted"
                />
              </div>
            </div>

            <Separator />

            {/* Bill To Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-muted-foreground" />
                <Label className="text-base font-semibold">Bill To</Label>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Select Party (Consignor)</Label>
                  <Popover open={partyOpen} onOpenChange={setPartyOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={partyOpen}
                        className="w-full justify-between font-normal bg-background"
                      >
                        {selectedConsignor ? (
                          <span className="truncate">
                            {selectedConsignor.consignor_code} - {selectedConsignor.consignor_name}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Select consignor...</span>
                        )}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[350px] p-0 bg-popover z-50" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Search consignor..."
                          value={partySearch}
                          onValueChange={setPartySearch}
                        />
                        <CommandList className="max-h-[300px]">
                          {(() => {
                            const query = partySearch.toLowerCase().trim();
                            const filtered = !query
                              ? (consignors || []).sort((a, b) => a.consignor_name.localeCompare(b.consignor_name, 'hi'))
                              : (consignors || []).filter(c =>
                                  c.consignor_name.toLowerCase().includes(query) ||
                                  c.consignor_name.includes(partySearch) ||
                                  matchesHindiName(c.consignor_name, query)
                                ).sort((a, b) => a.consignor_name.localeCompare(b.consignor_name, 'hi'));
                            
                            if (filtered.length === 0) {
                              return (
                                <div className="py-6 text-center text-sm text-muted-foreground">
                                  No consignor found.
                                </div>
                              );
                            }
                            return (
                              <CommandGroup>
                                {filtered.map((consignor) => (
                                  <CommandItem
                                    key={consignor.id}
                                    value={consignor.id}
                                    onSelect={() => {
                                      setSelectedConsignorId(consignor.id);
                                      setPartyOpen(false);
                                      setPartySearch('');
                                    }}
                                    className="cursor-pointer"
                                  >
                                    <Check
                                      className={cn(
                                        'mr-2 h-4 w-4',
                                        selectedConsignorId === consignor.id ? 'opacity-100' : 'opacity-0'
                                      )}
                                    />
                                    <span className="font-medium text-primary mr-2">{consignor.consignor_code}</span>
                                    <span className="truncate flex-1 font-hindi">{consignor.consignor_name}</span>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            );
                          })()}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>GSTIN</Label>
                  <Input 
                    value={selectedConsignor?.gst_no || ''} 
                    readOnly 
                    placeholder="GST will appear here"
                    className="bg-muted"
                  />
                </div>
              </div>

              {selectedConsignor && (
                <div className="p-4 bg-muted/50 rounded-lg border">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Address:</span>
                      <p className="font-medium">{formatAddress(selectedConsignor) || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <div>
                        <span className="text-muted-foreground">Mobile: </span>
                        <span className="font-medium">{selectedConsignor.mobile || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Email: </span>
                        <span className="font-medium">{selectedConsignor.email || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Date Range Section */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">LR Date Range</Label>
              <div className="flex flex-wrap items-end gap-4">
                <div className="space-y-2">
                  <Label>From Date</Label>
                  <DateInput
                    value={fromDate}
                    onChange={setFromDate}
                    className="w-40"
                  />
                </div>
                <div className="space-y-2">
                  <Label>To Date</Label>
                  <DateInput
                    value={toDate}
                    onChange={setToDate}
                    className="w-40"
                  />
                </div>
                <Button onClick={handleSearch} disabled={isLoading || !selectedConsignorId}>
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Search className="h-4 w-4 mr-2" />
                  )}
                  Search LRs
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* LR Selection */}
        {hasSearched && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Select LRs for Invoice
                </CardTitle>
                {tbbLRs && tbbLRs.length > 0 && (
                  <div className="flex items-center gap-4">
                    <Badge variant="secondary" className="text-base px-3 py-1">
                      Selected: {selectedLrIds.size}/{tbbLRs.length} • ₹{selectedTotal.toLocaleString()}
                    </Badge>
                    {isEditMode ? (
                      <Button
                        onClick={() => updateInvoiceMutation.mutate()}
                        disabled={selectedLrIds.size === 0 || updateInvoiceMutation.isPending}
                      >
                        {updateInvoiceMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Pencil className="h-4 w-4 mr-2" />
                        )}
                        Update Invoice
                      </Button>
                    ) : (
                      <Button
                        onClick={() => createInvoiceMutation.mutate()}
                        disabled={selectedLrIds.size === 0 || createInvoiceMutation.isPending}
                      >
                        {createInvoiceMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Receipt className="h-4 w-4 mr-2" />
                        )}
                        Create Invoice
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : !tbbLRs || tbbLRs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No uninvoiced TBB LRs found for this consignor in the selected date range</p>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={selectedLrIds.size === tbbLRs.length}
                            onCheckedChange={toggleAllLRs}
                          />
                        </TableHead>
                        <TableHead>
                          LR No.
                          <ColumnFilter
                            value={lrFilters.lr_number}
                            onChange={(v) => setLrFilters(prev => ({ ...prev, lr_number: v }))}
                            placeholder="Filter..."
                            suggestions={[...new Set(tbbLRs?.map(lr => lr.lr_number).filter(Boolean) || [])]}
                          />
                        </TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>
                          To
                          <ColumnFilter
                            value={lrFilters.to_town}
                            onChange={(v) => setLrFilters(prev => ({ ...prev, to_town: v }))}
                            placeholder="Filter..."
                            suggestions={[...new Set(tbbLRs?.map(lr => lr.to_town?.town_name || lr.destination).filter(Boolean) as string[] || [])]}
                          />
                        </TableHead>
                        <TableHead>
                          Pkg Type
                          <ColumnFilter
                            value={lrFilters.pkg_type}
                            onChange={(v) => setLrFilters(prev => ({ ...prev, pkg_type: v }))}
                            placeholder="Filter..."
                            suggestions={[...new Set(tbbLRs?.map(lr => lr.package_type || 'Box').filter(Boolean) || [])]}
                          />
                        </TableHead>
                        <TableHead className="text-right">Pkgs</TableHead>
                        <TableHead className="text-right">Weight</TableHead>
                        <TableHead className="text-right">Rate</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="w-10"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTbbLRs.map((lr) => {
                        const { rate, amount } = getEffectiveRateAndAmount(lr);
                        const hasNoRate = lr.rate_source === 'not_found' && !(editedRates[lr.id] > 0);
                        return (
                          <TableRow 
                            key={lr.id} 
                            className={cn(
                              selectedLrIds.has(lr.id) ? 'bg-primary/5' : '',
                              hasNoRate ? 'bg-destructive/10' : ''
                            )}
                          >
                            <TableCell>
                              <Checkbox
                                checked={selectedLrIds.has(lr.id)}
                                onCheckedChange={() => toggleLRSelection(lr.id)}
                              />
                            </TableCell>
                            <TableCell className="font-medium">{lr.lr_number}</TableCell>
                            <TableCell>{format(new Date(lr.lr_date), 'dd/MM/yyyy')}</TableCell>
                            <TableCell>{lr.to_town?.town_name || lr.destination || '-'}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-xs">
                                {lr.package_type || 'Box'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">{lr.total_packages || 0}</TableCell>
                            <TableCell className="text-right">{lr.total_weight || 0}</TableCell>
                            <TableCell className="text-right">
                              <Input
                                type="number"
                                value={editedRates[lr.id] !== undefined ? editedRates[lr.id] : rate}
                                onChange={(e) => handleRateEdit(lr.id, Number(e.target.value) || 0)}
                                className="w-20 h-7 text-right text-sm ml-auto"
                                step="0.01"
                                min="0"
                              />
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </TableCell>
                            <TableCell>
                              {hasNoRate && (
                                <span className="text-destructive text-xs" title="Rate not defined in Rate Master for this Consignor / Town / Package Type">⚠</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}
        {/* Recent Invoices Section */}
        <Card className="flex flex-col flex-1 min-h-0">
          <CardHeader className="flex-shrink-0">
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="h-5 w-5" />
              Recent Invoices
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 min-h-0 overflow-hidden">
            {!recentInvoices || recentInvoices.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Receipt className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No invoices created yet</p>
              </div>
            ) : (
              <div className="min-h-[250px] max-h-[calc(100vh-450px)] overflow-y-scroll overflow-x-auto border rounded-lg">
                <Table>
                  <TableHeader className="sticky top-0 bg-background z-10">
                    <TableRow>
                      <TableHead className="min-w-[120px]">
                        Invoice No.
                        <ColumnFilter
                          value={invoiceFilters.invoice_number}
                          onChange={(v) => handleInvoiceFilterChange('invoice_number', v)}
                          placeholder="Filter..."
                          suggestions={[...new Set(recentInvoices?.map(inv => inv.invoice_number).filter(Boolean) || [])]}
                        />
                      </TableHead>
                      <TableHead className="min-w-[100px]">
                        Date
                        <ColumnFilter
                          value={invoiceFilters.date}
                          onChange={(v) => handleInvoiceFilterChange('date', v)}
                          placeholder="dd/mm/yyyy"
                        />
                      </TableHead>
                      <TableHead className="min-w-[180px]">
                        Consignor
                        <ColumnFilter
                          value={invoiceFilters.consignor}
                          onChange={(v) => handleInvoiceFilterChange('consignor', v)}
                          placeholder="Filter..."
                          suggestions={[...new Set(recentInvoices?.map(inv => inv.consignor?.consignor_name).filter(Boolean) || [])]}
                        />
                      </TableHead>
                      <TableHead className="text-right">LRs</TableHead>
                      <TableHead className="text-right min-w-[100px]">
                        Amount
                        <ColumnFilter
                          value={invoiceFilters.amount}
                          onChange={(v) => handleInvoiceFilterChange('amount', v)}
                          placeholder="Filter..."
                        />
                      </TableHead>
                      <TableHead className="w-24 text-center sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInvoices.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-medium">{inv.invoice_number}</TableCell>
                        <TableCell>{format(new Date(inv.invoice_date), 'dd/MM/yyyy')}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                              {inv.consignor?.consignor_code}
                            </Badge>
                            <span className="truncate">{inv.consignor?.consignor_name || '-'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{inv.total_lrs || 0}</TableCell>
                        <TableCell className="text-right font-medium">
                          ₹{(inv.total_amount || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-center sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditInvoice(inv.id)}
                              title="Edit Invoice"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handlePrintInvoice(inv.id)}
                              title="Print Invoice"
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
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
      </div>

      {/* Invoice Print Dialog */}
      <InvoicePrintDialog
        open={printDialogOpen}
        onOpenChange={setPrintDialogOpen}
        data={selectedInvoiceForPrint}
      />
    </MainLayout>
  );
}
