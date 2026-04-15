import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, differenceInDays } from 'date-fns';
import { Search, Download, Loader2, Truck, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { displayName } from '@/utils/displayName';
import { TablePagination } from '@/components/ui/table-pagination';
import { ExportProgressBar } from '@/components/reports/ExportProgressBar';

export default function PendingDelivery() {
  const { selectedCompany } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportRecords, setExportRecords] = useState(0);
  const navigate = useNavigate();

  const { data: totalCount = 0 } = useQuery({
    queryKey: ['pending-delivery-count', selectedCompany?.id, searchTerm],
    queryFn: async () => {
      if (!selectedCompany?.id) return 0;
      let query = supabase
        .from('lrs')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', selectedCompany.id)
        .eq('is_cancelled', false)
        .in('delivery_status', ['pending', 'partial']);

      if (searchTerm.trim()) {
        query = query.ilike('lr_number', `%${searchTerm.trim()}%`);
      }

      const { count, error } = await query;
      if (error) throw error;
      return count || 0;
    },
    enabled: !!selectedCompany?.id,
  });

  const totalPages = Math.ceil(totalCount / pageSize);

  const { data: pendingLRs = [], isLoading } = useQuery({
    queryKey: ['pending-delivery', selectedCompany?.id, searchTerm, currentPage, pageSize],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      let query = supabase
        .from('lrs')
        .select(`
          *,
          consignors:consignor_id(consignor_name, consignor_code, name_hi),
          consignees:consignee_id(consignee_name, consignee_code, name_hi),
          deliveries(delivered_qty)
        `)
        .eq('company_id', selectedCompany.id)
        .eq('is_cancelled', false)
        .in('delivery_status', ['pending', 'partial'])
        .order('lr_date', { ascending: true });

      if (searchTerm.trim()) {
        query = query.ilike('lr_number', `%${searchTerm.trim()}%`);
      }

      const from = (currentPage - 1) * pageSize;
      query = query.range(from, from + pageSize - 1);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany?.id,
  });

  const getAgingBadge = (lrDate: string) => {
    const days = differenceInDays(new Date(), new Date(lrDate));
    if (days > 7) {
      return <Badge variant="destructive">{days} days</Badge>;
    } else if (days > 3) {
      return <Badge variant="secondary">{days} days</Badge>;
    }
    return <Badge variant="outline">{days} days</Badge>;
  };

  const getPendingQty = (lr: any) => {
    const deliveredQty = lr.deliveries?.reduce((sum: number, d: any) => sum + (d.delivered_qty || 0), 0) || 0;
    return (lr.total_packages || 0) - deliveredQty;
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
        const { data, error } = await supabase
          .from('lrs')
          .select(`*, consignors:consignor_id(consignor_name), consignees:consignee_id(consignee_name), deliveries(delivered_qty)`)
          .eq('company_id', selectedCompany.id)
          .eq('is_cancelled', false)
          .in('delivery_status', ['pending', 'partial'])
          .order('lr_date', { ascending: true })
          .range(from, from + batchSize - 1);
        if (error) break;
        allLRs.push(...(data || []));
        setExportRecords(allLRs.length);
        setExportProgress(totalCount > 0 ? Math.min((allLRs.length / totalCount) * 90, 90) : 50);
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }

      setExportProgress(95);
      const headers = ['LR No', 'Date', 'Age (Days)', 'Consignor', 'Consignee', 'Total Pkgs', 'Delivered', 'Pending', 'Status'];
      const rows = allLRs.map(lr => {
        const deliveredQty = lr.deliveries?.reduce((sum: number, d: any) => sum + (d.delivered_qty || 0), 0) || 0;
        const pendingQty = (lr.total_packages || 0) - deliveredQty;
        return [
          lr.lr_number,
          format(new Date(lr.lr_date), 'dd/MM/yyyy'),
          differenceInDays(new Date(), new Date(lr.lr_date)),
          lr.consignors?.consignor_name || '-',
          lr.consignees?.consignee_name || '-',
          lr.total_packages, deliveredQty, pendingQty, lr.delivery_status,
        ];
      });
      
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pending-delivery-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setExportProgress(100);
    } finally {
      setTimeout(() => setIsExporting(false), 1000);
    }
  };

  const overdueLRs = pendingLRs.filter(lr => differenceInDays(new Date(), new Date(lr.lr_date)) > 7);

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Pending Delivery</h1>
            <p className="text-muted-foreground">LRs awaiting delivery for {selectedCompany?.company_name}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/operations/delivery')}>
              <Truck className="h-4 w-4 mr-2" />
              Update Delivery
            </Button>
            <Button onClick={handleExport} disabled={totalCount === 0 || isExporting}>
              <Download className="h-4 w-4 mr-2" />
              Download All
            </Button>
          </div>
        </div>

        <ExportProgressBar isExporting={isExporting} progress={exportProgress} recordsFetched={exportRecords} totalRecords={totalCount} />

        {overdueLRs.length > 0 && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <div>
              <p className="font-medium text-destructive">Attention Required</p>
              <p className="text-sm text-muted-foreground">
                {overdueLRs.length} LR(s) on this page are pending for more than 7 days
              </p>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{totalCount.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Pending LRs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">
                {pendingLRs.reduce((sum, lr) => sum + getPendingQty(lr), 0)}
              </div>
              <p className="text-sm text-muted-foreground">Page Pending Pkgs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-600">{overdueLRs.length}</div>
              <p className="text-sm text-muted-foreground">Page Overdue (&gt;7 days)</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">
                {pendingLRs.filter(lr => lr.delivery_status === 'partial').length}
              </div>
              <p className="text-sm text-muted-foreground">Page Partial</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by LR No..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Data Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : pendingLRs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No pending deliveries found</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>LR No</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Consignor</TableHead>
                      <TableHead>Consignee</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Delivered</TableHead>
                      <TableHead className="text-right">Pending</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingLRs.map((lr) => {
                      const deliveredQty = lr.deliveries?.reduce((sum: number, d: any) => sum + (d.delivered_qty || 0), 0) || 0;
                      const pendingQty = (lr.total_packages || 0) - deliveredQty;
                      
                      return (
                        <TableRow key={lr.id}>
                          <TableCell className="font-mono font-medium">{lr.lr_number}</TableCell>
                          <TableCell>{format(new Date(lr.lr_date), 'dd/MM/yyyy')}</TableCell>
                          <TableCell>{getAgingBadge(lr.lr_date)}</TableCell>
                          <TableCell className="font-hindi">{displayName(lr.consignors?.consignor_name || '-', (lr.consignors as any)?.name_hi)}</TableCell>
                          <TableCell className="font-hindi">{displayName(lr.consignees?.consignee_name || '-', (lr.consignees as any)?.name_hi)}</TableCell>
                          <TableCell className="text-right">{lr.total_packages}</TableCell>
                          <TableCell className="text-right">{deliveredQty}</TableCell>
                          <TableCell className="text-right font-medium">{pendingQty}</TableCell>
                          <TableCell>
                            <Badge variant={lr.delivery_status === 'partial' ? 'outline' : 'secondary'}>
                              {lr.delivery_status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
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
