import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { CalendarIcon, Search, Download, Loader2, Package, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TablePagination } from '@/components/ui/table-pagination';
import { ExportProgressBar } from '@/components/reports/ExportProgressBar';

export default function ManifestRegister() {
  const { selectedCompany } = useAuth();
  const [fromDate, setFromDate] = useState<Date>(startOfMonth(new Date()));
  const [toDate, setToDate] = useState<Date>(endOfMonth(new Date()));
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedManifests, setExpandedManifests] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportRecords, setExportRecords] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);

  const handleFilterChange = (setter: (v: any) => void) => (value: any) => {
    setter(value);
    setCurrentPage(1);
  };

  const { data: totalCount = 0 } = useQuery({
    queryKey: ['manifest-register-count', selectedCompany?.id, fromDate, toDate, searchTerm],
    queryFn: async () => {
      if (!selectedCompany?.id) return 0;
      let query = supabase
        .from('manifests')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', selectedCompany.id)
        .gte('manifest_date', format(fromDate, 'yyyy-MM-dd'))
        .lte('manifest_date', format(toDate, 'yyyy-MM-dd'));

      if (searchTerm.trim()) {
        query = query.or(`manifest_number.ilike.%${searchTerm.trim()}%,vehicle_number.ilike.%${searchTerm.trim()}%,destination.ilike.%${searchTerm.trim()}%`);
      }

      const { count, error } = await query;
      if (error) throw error;
      return count || 0;
    },
    enabled: !!selectedCompany?.id,
  });

  const totalPages = Math.ceil(totalCount / pageSize);

  const { data: manifests = [], isLoading } = useQuery({
    queryKey: ['manifest-register', selectedCompany?.id, fromDate, toDate, searchTerm, currentPage, pageSize],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      let query = supabase
        .from('manifests')
        .select(`
          *,
          manifest_items(
            id,
            lr_id,
            lrs:lr_id(lr_number, total_packages, total_weight, total_amount, claim_amount)
          )
        `)
        .eq('company_id', selectedCompany.id)
        .gte('manifest_date', format(fromDate, 'yyyy-MM-dd'))
        .lte('manifest_date', format(toDate, 'yyyy-MM-dd'))
        .order('manifest_date', { ascending: false });

      if (searchTerm.trim()) {
        query = query.or(`manifest_number.ilike.%${searchTerm.trim()}%,vehicle_number.ilike.%${searchTerm.trim()}%,destination.ilike.%${searchTerm.trim()}%`);
      }

      const from = (currentPage - 1) * pageSize;
      query = query.range(from, from + pageSize - 1);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany?.id,
  });

  const toggleManifest = (id: string) => {
    setExpandedManifests(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const handleExport = async () => {
    if (!selectedCompany?.id) return;
    setIsExporting(true);
    setExportProgress(0);
    setExportRecords(0);
    try {
      const allManifests: any[] = [];
      let from = 0;
      const batchSize = 1000;
      while (true) {
        let query = supabase
          .from('manifests')
          .select(`*, manifest_items(id, lr_id, lrs:lr_id(lr_number, total_packages, total_weight, total_amount))`)
          .eq('company_id', selectedCompany.id)
          .gte('manifest_date', format(fromDate, 'yyyy-MM-dd'))
          .lte('manifest_date', format(toDate, 'yyyy-MM-dd'))
          .order('manifest_date', { ascending: false })
          .range(from, from + batchSize - 1);

        if (searchTerm.trim()) {
          query = query.or(`manifest_number.ilike.%${searchTerm.trim()}%,vehicle_number.ilike.%${searchTerm.trim()}%,destination.ilike.%${searchTerm.trim()}%`);
        }

        const { data, error } = await query;
        if (error) break;
        allManifests.push(...(data || []));
        setExportRecords(allManifests.length);
        setExportProgress(totalCount > 0 ? Math.min((allManifests.length / totalCount) * 90, 90) : 50);
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }

      setExportProgress(95);
      const headers = ['Manifest No', 'Date', 'Vehicle', 'Driver', 'Destination', 'Distance', 'Trip Cost', 'LR Count', 'Total Packages', 'Total Weight', 'Total Amount'];
      const rows = allManifests.map(manifest => {
        const items = manifest.manifest_items || [];
        const totals = items.reduce((acc: any, item: any) => ({
          packages: acc.packages + (item.lrs?.total_packages || 0),
          weight: acc.weight + Number(item.lrs?.total_weight || 0),
          amount: acc.amount + Number(item.lrs?.total_amount || 0),
        }), { packages: 0, weight: 0, amount: 0 });

        return [
          manifest.manifest_number,
          format(new Date(manifest.manifest_date), 'dd/MM/yyyy'),
          manifest.vehicle_number || '-', manifest.driver_name || '-',
          manifest.destination || '-', manifest.total_distance || 0,
          manifest.trip_cost || 0, items.length, totals.packages, totals.weight, totals.amount,
        ];
      });
      
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `manifest-register-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setExportProgress(100);
    } finally {
      setTimeout(() => setIsExporting(false), 1000);
    }
  };

  const grandTotals = manifests.reduce((acc, manifest) => {
    const items = manifest.manifest_items || [];
    const manifestTotals = items.reduce((itemAcc: any, item: any) => ({
      packages: itemAcc.packages + (item.lrs?.total_packages || 0),
      weight: itemAcc.weight + Number(item.lrs?.total_weight || 0),
      amount: itemAcc.amount + Number(item.lrs?.total_amount || 0),
    }), { packages: 0, weight: 0, amount: 0 });

    return {
      manifests: acc.manifests + 1,
      lrs: acc.lrs + items.length,
      packages: acc.packages + manifestTotals.packages,
      weight: acc.weight + manifestTotals.weight,
      amount: acc.amount + manifestTotals.amount,
      tripCost: acc.tripCost + Number(manifest.trip_cost || 0),
    };
  }, { manifests: 0, lrs: 0, packages: 0, weight: 0, amount: 0, tripCost: 0 });

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Manifest Register</h1>
            <p className="text-muted-foreground">View and export manifest records for {selectedCompany?.company_name}</p>
          </div>
          <Button onClick={handleExport} disabled={totalCount === 0 || isExporting}>
            <Download className="h-4 w-4 mr-2" />
            Download All ({totalCount.toLocaleString()})
          </Button>
        </div>

        <ExportProgressBar isExporting={isExporting} progress={exportProgress} recordsFetched={exportRecords} totalRecords={totalCount} />

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>From Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(fromDate, 'dd/MM/yyyy')}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar mode="single" selected={fromDate} onSelect={(d) => d && handleFilterChange(setFromDate)(d)} />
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
                  <PopoverContent className="w-auto p-0">
                    <Calendar mode="single" selected={toDate} onSelect={(d) => d && handleFilterChange(setToDate)(d)} />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Manifest No, Vehicle..."
                    value={searchTerm}
                    onChange={(e) => handleFilterChange(setSearchTerm)(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{totalCount}</div>
              <p className="text-sm text-muted-foreground">Total Manifests</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{grandTotals.lrs}</div>
              <p className="text-sm text-muted-foreground">Page LRs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{grandTotals.packages}</div>
              <p className="text-sm text-muted-foreground">Page Packages</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{grandTotals.weight.toFixed(2)} kg</div>
              <p className="text-sm text-muted-foreground">Page Weight</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">₹{grandTotals.amount.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Page Amount</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">₹{grandTotals.tripCost.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Page Trip Cost</p>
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
            ) : manifests.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No manifests found for the selected criteria</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10"></TableHead>
                      <TableHead>Manifest No</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Destination</TableHead>
                      <TableHead className="text-right">LRs</TableHead>
                      <TableHead className="text-right">Weight</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Trip Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {manifests.map((manifest) => {
                      const items = manifest.manifest_items || [];
                      const totals = items.reduce((acc: any, item: any) => ({
                        packages: acc.packages + (item.lrs?.total_packages || 0),
                        weight: acc.weight + Number(item.lrs?.total_weight || 0),
                        amount: acc.amount + Number(item.lrs?.total_amount || 0),
                      }), { packages: 0, weight: 0, amount: 0 });
                      const isExpanded = expandedManifests.includes(manifest.id);
                      const tripCost = Number(manifest.trip_cost || 0);

                      return (
                        <React.Fragment key={manifest.id}>
                          <TableRow className="cursor-pointer hover:bg-muted/50" onClick={() => toggleManifest(manifest.id)}>
                            <TableCell>
                              {items.length > 0 && (
                                isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
                              )}
                            </TableCell>
                            <TableCell className="font-mono font-medium">{manifest.manifest_number}</TableCell>
                            <TableCell>{format(new Date(manifest.manifest_date), 'dd/MM/yyyy')}</TableCell>
                            <TableCell>{manifest.vehicle_number || '-'}</TableCell>
                            <TableCell>{manifest.destination || '-'}</TableCell>
                            <TableCell className="text-right">{items.length}</TableCell>
                            <TableCell className="text-right">{totals.weight.toFixed(2)} kg</TableCell>
                            <TableCell className="text-right">₹{totals.amount.toLocaleString()}</TableCell>
                            <TableCell className="text-right">₹{tripCost.toLocaleString()}</TableCell>
                          </TableRow>
                          {isExpanded && items.length > 0 && (
                            <TableRow>
                              <TableCell colSpan={9} className="bg-muted/30 p-4">
                                <div className="text-sm font-medium mb-2">LRs in this Manifest:</div>
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead>LR No</TableHead>
                                      <TableHead className="text-right">Pkgs</TableHead>
                                      <TableHead className="text-right">Weight</TableHead>
                                      <TableHead className="text-right">Amount</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {items.map((item: any) => (
                                      <TableRow key={item.id}>
                                        <TableCell className="font-mono">{item.lrs?.lr_number}</TableCell>
                                        <TableCell className="text-right">{item.lrs?.total_packages}</TableCell>
                                        <TableCell className="text-right">{item.lrs?.total_weight} kg</TableCell>
                                        <TableCell className="text-right">₹{Number(item.lrs?.total_amount || 0).toLocaleString()}</TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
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
