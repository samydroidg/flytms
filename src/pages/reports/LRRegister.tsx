import React, { useMemo, useState, useCallback } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, startOfMonth, endOfMonth, subMonths, addDays } from 'date-fns';
import { CalendarIcon, Search, Download, Loader2, FileText, CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { displayName } from '@/utils/displayName';
import { TablePagination } from '@/components/ui/table-pagination';
import { ExportProgressBar } from '@/components/reports/ExportProgressBar';

type RelatedNameRecord = {
  id: string;
  consignor_name?: string | null;
  consignee_name?: string | null;
  town_name?: string | null;
  vendor_name?: string | null;
  name_hi?: string | null;
};

const getDefaultFromDate = () => startOfMonth(subMonths(new Date(), 11));
const getDefaultToDate = () => endOfMonth(new Date());

const applyRegisterFilters = (
  query: any,
  {
    companyId,
    fromDate,
    toDate,
    statusFilter,
    typeFilter,
    searchTerm,
  }: {
    companyId: string;
    fromDate: Date;
    toDate: Date;
    statusFilter: string;
    typeFilter: string;
    searchTerm: string;
  }
) => {
  let nextQuery: any = query
    .eq('company_id', companyId)
    .eq('is_cancelled', false)
    .gte('lr_date', format(fromDate, 'yyyy-MM-dd'))
    .lte('lr_date', format(toDate, 'yyyy-MM-dd'));

  if (statusFilter !== 'all') nextQuery = nextQuery.eq('delivery_status', statusFilter as any);
  if (typeFilter !== 'all') nextQuery = nextQuery.eq('lr_type', typeFilter as any);
  if (searchTerm.trim()) nextQuery = nextQuery.ilike('lr_number', `%${searchTerm.trim()}%`);

  return nextQuery;
};

// Batch .in() queries to avoid Supabase 1000-row limit
const batchIn = async <T,>(
  table: string,
  column: string,
  ids: string[],
  selectStr: string
): Promise<T[]> => {
  if (ids.length === 0) return [];
  const results: T[] = [];
  const BATCH = 500;
  for (let i = 0; i < ids.length; i += BATCH) {
    const batch = ids.slice(i, i + BATCH);
    const { data, error } = await supabase.from(table as any).select(selectStr).in(column, batch);
    if (error) { console.error(`Batch query error on ${table}:`, error); continue; }
    results.push(...(data as T[] || []));
  }
  return results;
};

const fetchManifestInfoByLrId = async (lrIds: string[]) => {
  if (lrIds.length === 0) return { vehicleMap: new Map<string, string>(), manifestVendorMap: new Map<string, string>() };

  const data = await batchIn<any>('manifest_items', 'lr_id', lrIds, 'lr_id, manifests:manifest_id(vehicle_number, vendor_id)');

  const vehicleMap = new Map<string, string>();
  const manifestVendorIdMap = new Map<string, string>();

  for (const item of data) {
    const manifest = Array.isArray(item.manifests) ? item.manifests[0] : item.manifests;
    if (!vehicleMap.has(item.lr_id) && manifest?.vehicle_number) {
      vehicleMap.set(item.lr_id, manifest.vehicle_number);
    }
    if (!manifestVendorIdMap.has(item.lr_id) && manifest?.vendor_id) {
      manifestVendorIdMap.set(item.lr_id, manifest.vendor_id);
    }
  }

  // Fetch vendor names for manifest vendors
  const vendorIds = [...new Set(manifestVendorIdMap.values())];
  const vendorsData = await batchIn<any>('vendors', 'id', vendorIds, 'id, vendor_name');
  const vendorNameMap = new Map(vendorsData.map((v: any) => [v.id, v.vendor_name]));

  const manifestVendorMap = new Map<string, string>();
  for (const [lrId, vendorId] of manifestVendorIdMap) {
    const name = vendorNameMap.get(vendorId);
    if (name) manifestVendorMap.set(lrId, name);
  }

  return { vehicleMap, manifestVendorMap };
};

const fetchRelatedRecords = async (lrs: any[]) => {
  const consignorIds = [...new Set(lrs.map((lr) => lr.consignor_id).filter(Boolean))];
  const consigneeIds = [...new Set(lrs.map((lr) => lr.consignee_id).filter(Boolean))];
  const townIds = [...new Set(lrs.flatMap((lr) => [lr.from_town_id, lr.to_town_id]).filter(Boolean))];
  const vendorIds = [...new Set(lrs.map((lr) => lr.local_carting_agent_id).filter(Boolean))];
  const lrIds = lrs.map((lr) => lr.id).filter(Boolean);

  const [consignorsData, consigneesData, townsData, vendorsData, podUploadsData, manifestInfo, deliveriesData, tatData] = await Promise.all([
    batchIn<RelatedNameRecord>('consignors', 'id', consignorIds, 'id, consignor_name, name_hi, city, pincode, state'),
    batchIn<RelatedNameRecord>('consignees', 'id', consigneeIds, 'id, consignee_name, name_hi, city, pincode, state'),
    batchIn<RelatedNameRecord>('towns', 'id', townIds, 'id, town_name, name_hi'),
    batchIn<RelatedNameRecord>('vendors', 'id', vendorIds, 'id, vendor_name'),
    batchIn<any>('pod_uploads', 'lr_id', lrIds, 'lr_id'),
    fetchManifestInfoByLrId(lrIds),
    batchIn<any>('deliveries', 'lr_id', lrIds, 'lr_id, delivery_date, status'),
    // Fetch TAT records for matching - get all for the company
    (async () => {
      if (lrs.length === 0) return [];
      const companyId = lrs[0]?.company_id;
      if (!companyId) return [];
      const { data } = await supabase.from('tat_master' as any).select('*').eq('company_id', companyId);
      return data || [];
    })(),
  ]);

  const toMap = (rows: RelatedNameRecord[]) =>
    new Map(rows.map((row) => [row.id, row]));

  const consignorMap = toMap(consignorsData);
  const consigneeMap = toMap(consigneesData);
  const townMap = toMap(townsData);
  const vendorMap = toMap(vendorsData);
  const podSet = new Set(podUploadsData.map((row: any) => row.lr_id));
  
  // Build delivery map (lr_id -> delivery_date)
  const deliveryMap = new Map<string, string>();
  for (const d of deliveriesData) {
    if (d.delivery_date && (d.status === 'delivered' || d.status === 'partial')) {
      deliveryMap.set(d.lr_id, d.delivery_date);
    }
  }

  // Build TAT lookup function
  const findTatDays = (lr: any): number | null => {
    for (const tat of tatData as any[]) {
      const consignorMatch = !tat.consignor_id || tat.consignor_id === lr.consignor_id;
      const townMatch = !tat.to_town_id || tat.to_town_id === lr.to_town_id;
      const loadMatch = !tat.load_type || tat.load_type === lr.load_type;
      if (consignorMatch && townMatch && loadMatch) return tat.target_days;
    }
    return null;
  };

  return lrs.map((lr) => {
    const tatDays = findTatDays(lr);
    const targetDeliveryDate = tatDays ? format(addDays(new Date(lr.lr_date), tatDays), 'dd/MM/yyyy') : null;
    const actualDeliveryDate = deliveryMap.get(lr.id) ? format(new Date(deliveryMap.get(lr.id)!), 'dd/MM/yyyy') : null;
    
    return {
      ...lr,
      consignors: lr.consignor_id ? consignorMap.get(lr.consignor_id) || null : null,
      consignees: lr.consignee_id ? consigneeMap.get(lr.consignee_id) || null : null,
      from_town: lr.from_town_id ? townMap.get(lr.from_town_id) || null : null,
      to_town: lr.to_town_id ? townMap.get(lr.to_town_id) || null : null,
      local_carting: lr.local_carting_agent_id ? vendorMap.get(lr.local_carting_agent_id) || null : null,
      pod_uploads: podSet.has(lr.id) ? [{ id: lr.id }] : [],
      vehicle_number: manifestInfo.vehicleMap.get(lr.id) || lr.vehicle_number || null,
      manifest_vendor_name: manifestInfo.manifestVendorMap.get(lr.id) || null,
      target_delivery_date: targetDeliveryDate,
      actual_delivery_date: actualDeliveryDate,
    };
  });
};

export default function LRRegister() {
  const { selectedCompany } = useAuth();
  const [fromDate, setFromDate] = useState<Date>(getDefaultFromDate());
  const [toDate, setToDate] = useState<Date>(getDefaultToDate());
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportRecords, setExportRecords] = useState(0);

  const defaultFromDate = useMemo(() => getDefaultFromDate(), []);
  const defaultToDate = useMemo(() => getDefaultToDate(), []);

  const handleFilterChange = (setter: (v: any) => void) => (value: any) => {
    setter(value);
    setCurrentPage(1);
  };

  const resetDateRange = () => {
    setFromDate(defaultFromDate);
    setToDate(defaultToDate);
    setCurrentPage(1);
  };

  const handleFromDateChange = (date: Date) => {
    setFromDate(date);
    if (date.getTime() > toDate.getTime()) {
      setToDate(date);
    }
    setCurrentPage(1);
  };

  const handleToDateChange = (date: Date) => {
    setToDate(date);
    if (date.getTime() < fromDate.getTime()) {
      setFromDate(date);
    }
    setCurrentPage(1);
  };

  const { data: companyTotalCount = 0 } = useQuery({
    queryKey: ['lr-register-company-total', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return 0;

      const { count, error } = await supabase
        .from('lrs')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', selectedCompany.id)
        .eq('is_cancelled', false);

      if (error) throw error;
      return count || 0;
    },
    enabled: !!selectedCompany?.id,
  });

  const { data: totalCount = 0 } = useQuery({
    queryKey: ['lr-register-count', selectedCompany?.id, fromDate, toDate, statusFilter, typeFilter, searchTerm],
    queryFn: async () => {
      if (!selectedCompany?.id) return 0;
      const query = applyRegisterFilters(
        supabase.from('lrs').select('id', { count: 'exact', head: true }),
        {
          companyId: selectedCompany.id,
          fromDate,
          toDate,
          statusFilter,
          typeFilter,
          searchTerm,
        }
      );

      const { count, error } = await query;
      if (error) throw error;
      return count || 0;
    },
    enabled: !!selectedCompany?.id,
  });

  const totalPages = Math.ceil(totalCount / pageSize);

  const { data: lrs = [], isLoading } = useQuery({
    queryKey: ['lr-register', selectedCompany?.id, fromDate, toDate, statusFilter, typeFilter, searchTerm, currentPage, pageSize],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      let query = applyRegisterFilters(
        supabase
          .from('lrs')
          .select('*'),
        {
          companyId: selectedCompany.id,
          fromDate,
          toDate,
          statusFilter,
          typeFilter,
          searchTerm,
        }
      ).order('lr_date', { ascending: false });

      const from = (currentPage - 1) * pageSize;
      query = query.range(from, from + pageSize - 1);

      const { data, error } = await query;
      if (error) {
        console.error('LR Register query error:', error);
        throw error;
      }

      return fetchRelatedRecords(data || []);
    },
    enabled: !!selectedCompany?.id,
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      pending: 'secondary',
      delivered: 'default',
      partial: 'outline',
      not_delivered: 'destructive',
    };
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>;
  };

  const getTypeBadge = (type: string) => {
    const labels: Record<string, string> = { to_pay: 'To Pay', paid: 'Paid', tbb: 'TBB' };
    return <Badge variant="outline">{labels[type] || type}</Badge>;
  };

  const handleExport = async () => {
    if (!selectedCompany?.id) return;
    setIsExporting(true);
    setExportProgress(0);
    setExportRecords(0);
    try {
      const allLRs: any[] = [];
      let from = 0;
      const batchSize = 1000;
      while (true) {
        let query = applyRegisterFilters(
          supabase.from('lrs').select('*'),
          { companyId: selectedCompany.id, fromDate, toDate, statusFilter, typeFilter, searchTerm }
        ).order('lr_date', { ascending: false });

        query = query.range(from, from + batchSize - 1);
        const { data, error } = await query;
        if (error) break;
        allLRs.push(...(data || []));
        setExportRecords(allLRs.length);
        setExportProgress(totalCount > 0 ? Math.min((allLRs.length / totalCount) * 80, 80) : 50);
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }

      setExportProgress(85);
      const enrichedLRs = await fetchRelatedRecords(allLRs);
      setExportProgress(95);

      const headers = ['Date', 'LR No', 'Type', 'Private Marka', 'Consignor', 'Consignor City', 'Consignor Pincode', 'Consignor State', 'Consignee', 'Consignee City', 'Consignee Pincode', 'Consignee State', 'Qty', 'Weight', 'Invoice No', 'Invoice Amt', 'Amount', 'Load Type', 'Vendor', 'Local Carting Agent', 'Vehicle No', 'Target Delivery', 'Actual Delivery', 'Status', 'POD'];
      const rows = enrichedLRs.map(lr => [
        format(new Date(lr.lr_date), 'dd/MM/yyyy'),
        lr.lr_number, lr.lr_type, lr.private_marka || '',
        lr.consignors?.consignor_name || '-', (lr.consignors as any)?.city || '-', (lr.consignors as any)?.pincode || '-', (lr.consignors as any)?.state || '-',
        lr.consignees?.consignee_name || '-', (lr.consignees as any)?.city || '-', (lr.consignees as any)?.pincode || '-', (lr.consignees as any)?.state || '-',
        lr.total_packages, lr.total_weight, lr.invoice_no || '', lr.invoice_amount || 0,
        lr.total_amount, lr.load_type || '', (lr as any).manifest_vendor_name || '-', (lr.local_carting as any)?.vendor_name || '-',
        lr.vehicle_number || '', (lr as any).target_delivery_date || '', (lr as any).actual_delivery_date || '',
        lr.delivery_status, lr.pod_uploads?.length > 0 ? 'Yes' : 'No',
      ]);

      const csvContent = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lr-register-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setExportProgress(100);
    } finally {
      setTimeout(() => setIsExporting(false), 1000);
    }
  };

  const totals = lrs.reduce((acc, lr) => ({
    packages: acc.packages + (lr.total_packages || 0),
    weight: acc.weight + Number(lr.total_weight || 0),
    amount: acc.amount + Number(lr.total_amount || 0),
  }), { packages: 0, weight: 0, amount: 0 });

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">LR Register</h1>
            <p className="text-muted-foreground">
              Showing {totalCount.toLocaleString()} of {companyTotalCount.toLocaleString()} LRs for {selectedCompany?.company_name}
            </p>
          </div>
          <Button onClick={handleExport} disabled={totalCount === 0 || isExporting}>
            <Download className="h-4 w-4 mr-2" />
            Download All ({totalCount.toLocaleString()})
          </Button>
        </div>

        <ExportProgressBar isExporting={isExporting} progress={exportProgress} recordsFetched={exportRecords} totalRecords={totalCount} />

        {/* Filters */}
        <Card>
          <CardHeader><CardTitle className="text-lg">Filters</CardTitle></CardHeader>
          <CardContent>
            <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <p className="text-sm text-muted-foreground">
                Default range shows the last 12 months so older LRs are not hidden.
              </p>
              <Button variant="outline" size="sm" onClick={resetDateRange}>
                Show Last 12 Months
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label>From Date</Label>
                  <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(fromDate, 'dd/MM/yyyy')}
                    </Button>
                  </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={fromDate}
                        onSelect={(d) => d && handleFromDateChange(d)}
                        disabled={(date) => date.getTime() > toDate.getTime()}
                        initialFocus
                      />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>To Date</Label>
                  <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(toDate, 'dd/MM/yyyy')}
                    </Button>
                  </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={toDate}
                        onSelect={(d) => d && handleToDateChange(d)}
                        disabled={(date) => date.getTime() < fromDate.getTime()}
                        initialFocus
                      />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={statusFilter} onValueChange={handleFilterChange(setStatusFilter)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="not_delivered">Not Delivered</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={typeFilter} onValueChange={handleFilterChange(setTypeFilter)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="to_pay">To Pay</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="tbb">TBB</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="LR No..." value={searchTerm} onChange={(e) => handleFilterChange(setSearchTerm)(e.target.value)} className="pl-10" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{totalCount.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Total LRs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{totals.packages}</div>
              <p className="text-sm text-muted-foreground">Page Packages</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{totals.weight.toFixed(2)} kg</div>
              <p className="text-sm text-muted-foreground">Page Weight</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">₹{totals.amount.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Page Amount</p>
            </CardContent>
          </Card>
        </div>

        {/* Data Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : lrs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No LRs found for the selected criteria</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                     <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>LR No</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Private Marka</TableHead>
                        <TableHead>Consignor</TableHead>
                        <TableHead>Consignor City</TableHead>
                        <TableHead>Consignor Pincode</TableHead>
                        <TableHead>Consignor State</TableHead>
                        <TableHead>Consignee</TableHead>
                        <TableHead>Consignee City</TableHead>
                        <TableHead>Consignee Pincode</TableHead>
                        <TableHead>Consignee State</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Weight</TableHead>
                        <TableHead>Invoice No</TableHead>
                        <TableHead className="text-right">Inv Amt</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Load Type</TableHead>
                        <TableHead>Vendor</TableHead>
                        <TableHead>Local Carting</TableHead>
                        <TableHead>Vehicle No</TableHead>
                        <TableHead>Target Delivery</TableHead>
                        <TableHead>Actual Delivery</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>POD</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lrs.map((lr) => {
                        const hasPOD = (lr as any).pod_uploads?.length > 0;
                        return (
                          <TableRow key={lr.id}>
                            <TableCell className="whitespace-nowrap">{format(new Date(lr.lr_date), 'dd/MM/yyyy')}</TableCell>
                            <TableCell className="font-mono font-medium">{lr.lr_number}</TableCell>
                            <TableCell>{getTypeBadge(lr.lr_type)}</TableCell>
                            <TableCell>{lr.private_marka || '-'}</TableCell>
                            <TableCell className="font-hindi">{displayName(lr.consignors?.consignor_name || '-', (lr.consignors as any)?.name_hi)}</TableCell>
                            <TableCell>{(lr.consignors as any)?.city || '-'}</TableCell>
                            <TableCell>{(lr.consignors as any)?.pincode || '-'}</TableCell>
                            <TableCell>{(lr.consignors as any)?.state || '-'}</TableCell>
                            <TableCell className="font-hindi">{displayName(lr.consignees?.consignee_name || '-', (lr.consignees as any)?.name_hi)}</TableCell>
                            <TableCell>{(lr.consignees as any)?.city || '-'}</TableCell>
                            <TableCell>{(lr.consignees as any)?.pincode || '-'}</TableCell>
                            <TableCell>{(lr.consignees as any)?.state || '-'}</TableCell>
                            <TableCell className="text-right">{lr.total_packages}</TableCell>
                            <TableCell className="text-right">{lr.total_weight}</TableCell>
                            <TableCell>{lr.invoice_no || '-'}</TableCell>
                            <TableCell className="text-right">₹{Number(lr.invoice_amount || 0).toLocaleString()}</TableCell>
                            <TableCell className="text-right">₹{Number(lr.total_amount).toLocaleString()}</TableCell>
                            <TableCell>{lr.load_type || '-'}</TableCell>
                            <TableCell>{(lr as any).manifest_vendor_name || '-'}</TableCell>
                            <TableCell>{(lr as any).local_carting?.vendor_name || '-'}</TableCell>
                            <TableCell>{(lr as any).vehicle_number || '-'}</TableCell>
                            <TableCell className="whitespace-nowrap">{(lr as any).target_delivery_date || '-'}</TableCell>
                            <TableCell className="whitespace-nowrap">{(lr as any).actual_delivery_date || '-'}</TableCell>
                            <TableCell>{getStatusBadge(lr.delivery_status)}</TableCell>
                            <TableCell>
                              {hasPOD ? (
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                              ) : (
                                <XCircle className="h-4 w-4 text-muted-foreground opacity-40" />
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
                <TablePagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalRows={totalCount}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
                />
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
