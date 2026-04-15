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
import { Search, Download, Loader2, Upload, FileImage, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { displayName } from '@/utils/displayName';
import { TablePagination } from '@/components/ui/table-pagination';
import { ExportProgressBar } from '@/components/reports/ExportProgressBar';

export default function PODPending() {
  const { selectedCompany } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportRecords, setExportRecords] = useState(0);
  const navigate = useNavigate();

  // This query fetches delivered LRs that have no POD uploads
  // We use a two-step approach: get delivered LRs, then filter out those with PODs
  const { data: result = { lrs: [], total: 0 }, isLoading } = useQuery({
    queryKey: ['pod-pending', selectedCompany?.id, searchTerm, currentPage, pageSize],
    queryFn: async () => {
      if (!selectedCompany?.id) return { lrs: [], total: 0 };
      
      // Get all delivered LRs (with batching to get all)
      const allLRs: any[] = [];
      let from = 0;
      const batchSize = 1000;
      while (true) {
        let query = supabase
          .from('lrs')
          .select(`
            id, lr_number, lr_date, delivery_status, total_packages,
            consignors:consignor_id(consignor_name, consignor_code, name_hi),
            consignees:consignee_id(consignee_name, consignee_code, name_hi),
            deliveries(id, delivery_date, receiver_name)
          `)
          .eq('company_id', selectedCompany.id)
          .eq('is_cancelled', false)
          .eq('delivery_status', 'delivered')
          .order('lr_date', { ascending: false })
          .range(from, from + batchSize - 1);
        
        const { data, error } = await query;
        if (error) throw error;
        allLRs.push(...(data || []));
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }

      // Get all POD uploads (just lr_ids)
      const { data: pods } = await supabase
        .from('pod_uploads')
        .select('lr_id');
      
      const lrsWithPOD = new Set(pods?.map(p => p.lr_id) || []);

      // Filter to only LRs without POD
      let filtered = allLRs.filter(lr => !lrsWithPOD.has(lr.id));

      // Apply search filter
      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        filtered = filtered.filter(lr =>
          lr.lr_number?.toLowerCase().includes(term) ||
          lr.consignors?.consignor_name?.toLowerCase().includes(term) ||
          lr.consignees?.consignee_name?.toLowerCase().includes(term)
        );
      }

      const total = filtered.length;
      const start = (currentPage - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);

      return { lrs: paged, total };
    },
    enabled: !!selectedCompany?.id,
  });

  const { lrs: deliveredLRs, total: totalCount } = result;
  const totalPages = Math.ceil(totalCount / pageSize);

  const getAgingBadge = (delivery: any) => {
    if (!delivery?.delivery_date) return <Badge variant="outline">-</Badge>;
    const days = differenceInDays(new Date(), new Date(delivery.delivery_date));
    if (days > 7) {
      return <Badge variant="destructive">{days} days</Badge>;
    } else if (days > 3) {
      return <Badge variant="secondary">{days} days</Badge>;
    }
    return <Badge variant="outline">{days} days</Badge>;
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
          .select(`id, lr_number, lr_date, consignors:consignor_id(consignor_name), consignees:consignee_id(consignee_name), deliveries(delivery_date, receiver_name)`)
          .eq('company_id', selectedCompany.id)
          .eq('is_cancelled', false)
          .eq('delivery_status', 'delivered')
          .order('lr_date', { ascending: false })
          .range(from, from + batchSize - 1);
        if (error) break;
        allLRs.push(...(data || []));
        setExportRecords(allLRs.length);
        setExportProgress(totalCount > 0 ? Math.min((allLRs.length / totalCount) * 70, 70) : 50);
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }

      setExportProgress(80);
      const { data: pods } = await supabase.from('pod_uploads').select('lr_id');
      const lrsWithPOD = new Set(pods?.map(p => p.lr_id) || []);
      const filtered = allLRs.filter(lr => !lrsWithPOD.has(lr.id));
      setExportRecords(filtered.length);
      setExportProgress(90);

      const headers = ['LR No', 'LR Date', 'Consignor', 'Consignee', 'Delivery Date', 'Receiver', 'Days Since Delivery'];
      const rows = filtered.map(lr => {
        const delivery = lr.deliveries?.[0];
        const daysSince = delivery?.delivery_date 
          ? differenceInDays(new Date(), new Date(delivery.delivery_date))
          : '-';
        return [
          lr.lr_number,
          format(new Date(lr.lr_date), 'dd/MM/yyyy'),
          lr.consignors?.consignor_name || '-',
          lr.consignees?.consignee_name || '-',
          delivery?.delivery_date ? format(new Date(delivery.delivery_date), 'dd/MM/yyyy') : '-',
          delivery?.receiver_name || '-',
          daysSince,
        ];
      });
      
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pod-pending-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setExportProgress(100);
    } finally {
      setTimeout(() => setIsExporting(false), 1000);
    }
  };

  const overduePODs = deliveredLRs.filter(lr => {
    const delivery = lr.deliveries?.[0];
    if (!delivery?.delivery_date) return false;
    return differenceInDays(new Date(), new Date(delivery.delivery_date)) > 7;
  });

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">POD Pending</h1>
            <p className="text-muted-foreground">Delivered LRs awaiting POD upload for {selectedCompany?.company_name}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/operations/delivery')}>
              <Upload className="h-4 w-4 mr-2" />
              Upload POD
            </Button>
            <Button onClick={handleExport} disabled={totalCount === 0 || isExporting}>
              <Download className="h-4 w-4 mr-2" />
              Download All
            </Button>
          </div>
        </div>

        <ExportProgressBar isExporting={isExporting} progress={exportProgress} recordsFetched={exportRecords} totalRecords={totalCount} />

        {overduePODs.length > 0 && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <div>
              <p className="font-medium text-destructive">Attention Required</p>
              <p className="text-sm text-muted-foreground">
                {overduePODs.length} delivered LR(s) on this page are pending POD for more than 7 days
              </p>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{totalCount.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">POD Pending</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-600">{overduePODs.length}</div>
              <p className="text-sm text-muted-foreground">Page Overdue (&gt;7 days)</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">
                {deliveredLRs.filter(lr => lr.deliveries?.[0]?.delivery_date).length}
              </div>
              <p className="text-sm text-muted-foreground">Page With Delivery Date</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by LR No, Consignor, Consignee..."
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
            ) : deliveredLRs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileImage className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>All delivered LRs have POD uploaded</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>LR No</TableHead>
                      <TableHead>LR Date</TableHead>
                      <TableHead>Consignor</TableHead>
                      <TableHead>Consignee</TableHead>
                      <TableHead>Delivery Date</TableHead>
                      <TableHead>Receiver</TableHead>
                      <TableHead>POD Age</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliveredLRs.map((lr) => {
                      const delivery = lr.deliveries?.[0];
                      
                      return (
                        <TableRow key={lr.id}>
                          <TableCell className="font-mono font-medium">{lr.lr_number}</TableCell>
                          <TableCell>{format(new Date(lr.lr_date), 'dd/MM/yyyy')}</TableCell>
                          <TableCell className="font-hindi">{displayName(lr.consignors?.consignor_name || '-', (lr.consignors as any)?.name_hi)}</TableCell>
                          <TableCell className="font-hindi">{displayName(lr.consignees?.consignee_name || '-', (lr.consignees as any)?.name_hi)}</TableCell>
                          <TableCell>
                            {delivery?.delivery_date 
                              ? format(new Date(delivery.delivery_date), 'dd/MM/yyyy') 
                              : '-'}
                          </TableCell>
                          <TableCell>{delivery?.receiver_name || '-'}</TableCell>
                          <TableCell>{getAgingBadge(delivery)}</TableCell>
                          <TableCell>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => navigate('/operations/delivery')}
                            >
                              <Upload className="h-4 w-4 mr-1" />
                              Upload
                            </Button>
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
