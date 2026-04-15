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
import { CalendarIcon, Search, Download, Loader2, Truck, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { displayName } from '@/utils/displayName';
import { ExportProgressBar } from '@/components/reports/ExportProgressBar';

export default function TripCostReport() {
  const { selectedCompany } = useAuth();
  const [fromDate, setFromDate] = useState<Date>(startOfMonth(new Date()));
  const [toDate, setToDate] = useState<Date>(endOfMonth(new Date()));
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedManifests, setExpandedManifests] = useState<string[]>([]);

  const { data: manifests = [], isLoading } = useQuery({
    queryKey: ['trip-cost-report', selectedCompany?.id, fromDate, toDate],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const { data, error } = await supabase
        .from('manifests')
        .select(`
          *,
          manifest_items(
            id,
            lr_id,
            lrs:lr_id(
              lr_number,
              total_packages,
              total_weight,
              total_amount,
              claim_amount,
              consignors:consignor_id(consignor_name, name_hi),
              consignees:consignee_id(consignee_name, name_hi)
            )
          )
        `)
        .eq('company_id', selectedCompany.id)
        .gte('manifest_date', format(fromDate, 'yyyy-MM-dd'))
        .lte('manifest_date', format(toDate, 'yyyy-MM-dd'))
        .order('manifest_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany?.id,
  });

  const filteredManifests = manifests.filter((manifest) => {
    return manifest.manifest_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      manifest.vehicle_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      manifest.destination?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const toggleManifest = (id: string) => {
    setExpandedManifests(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  // Calculate allocated cost per LR based on weight
  const calculateLRAllocatedCost = (lr: any, tripCost: number, allLRs: any[]) => {
    const totalWeight = allLRs.reduce((sum, item) => sum + Number(item.lrs?.total_weight || 0), 0);
    if (totalWeight === 0) return 0;
    const lrWeight = Number(lr.lrs?.total_weight || 0);
    return (lrWeight / totalWeight) * tripCost;
  };

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const handleExport = () => {
    setIsExporting(true);
    setExportProgress(0);
    try {
      setExportProgress(30);
      const headers = ['Manifest No', 'Date', 'Vehicle', 'Driver', 'Destination', 'Distance (km)', 'Fuel Cost', 'Driver Allowance', 'Toll', 'Other', 'Total Trip Cost', 'LR Count', 'Total Amount', 'Profit/Loss'];
      const rows = filteredManifests.map(manifest => {
        const items = manifest.manifest_items || [];
        const totalAmount = items.reduce((sum: number, item: any) => sum + Number(item.lrs?.total_amount || 0), 0);
        const tripCost = Number(manifest.trip_cost || 0);
        const profitLoss = totalAmount - tripCost;

        return [
          manifest.manifest_number,
          format(new Date(manifest.manifest_date), 'dd/MM/yyyy'),
          manifest.vehicle_number || '-', manifest.driver_name || '-',
          manifest.destination || '-', manifest.total_distance || 0,
          manifest.fuel_cost || 0, manifest.driver_allowance || 0,
          manifest.toll_charges || 0, manifest.other_charges || 0,
          tripCost, items.length, totalAmount, profitLoss,
        ];
      });
      
      setExportProgress(70);
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trip-cost-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setExportProgress(100);
    } finally {
      setTimeout(() => setIsExporting(false), 1000);
    }
  };

  const grandTotals = filteredManifests.reduce((acc, manifest) => {
    const items = manifest.manifest_items || [];
    const totalAmount = items.reduce((sum: number, item: any) => sum + Number(item.lrs?.total_amount || 0), 0);
    const tripCost = Number(manifest.trip_cost || 0);

    return {
      manifests: acc.manifests + 1,
      distance: acc.distance + Number(manifest.total_distance || 0),
      fuelCost: acc.fuelCost + Number(manifest.fuel_cost || 0),
      driverAllowance: acc.driverAllowance + Number(manifest.driver_allowance || 0),
      tollCharges: acc.tollCharges + Number(manifest.toll_charges || 0),
      otherCharges: acc.otherCharges + Number(manifest.other_charges || 0),
      tripCost: acc.tripCost + tripCost,
      amount: acc.amount + totalAmount,
      profitLoss: acc.profitLoss + (totalAmount - tripCost),
    };
  }, { manifests: 0, distance: 0, fuelCost: 0, driverAllowance: 0, tollCharges: 0, otherCharges: 0, tripCost: 0, amount: 0, profitLoss: 0 });

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Trip Cost Report</h1>
            <p className="text-muted-foreground">Analyze trip costs and profitability for {selectedCompany?.company_name}</p>
          </div>
          <Button onClick={handleExport} disabled={filteredManifests.length === 0 || isExporting}>
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
        </div>

        <ExportProgressBar isExporting={isExporting} progress={exportProgress} recordsFetched={filteredManifests.length} />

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
                    <Calendar mode="single" selected={fromDate} onSelect={(d) => d && setFromDate(d)} />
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
                    <Calendar mode="single" selected={toDate} onSelect={(d) => d && setToDate(d)} />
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
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{grandTotals.manifests}</div>
              <p className="text-sm text-muted-foreground">Total Trips</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{grandTotals.distance.toFixed(0)} km</div>
              <p className="text-sm text-muted-foreground">Total Distance</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">₹{grandTotals.tripCost.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Total Trip Cost</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">₹{grandTotals.amount.toLocaleString()}</div>
              <p className="text-sm text-muted-foreground">Total Amount</p>
            </CardContent>
          </Card>
          <Card className={grandTotals.profitLoss >= 0 ? 'border-green-500/50' : 'border-destructive/50'}>
            <CardContent className="pt-6">
              <div className={cn("text-2xl font-bold", grandTotals.profitLoss >= 0 ? 'text-green-600' : 'text-destructive')}>
                ₹{grandTotals.profitLoss.toLocaleString()}
              </div>
              <p className="text-sm text-muted-foreground">Net Profit/Loss</p>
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
            ) : filteredManifests.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No trip data found for the selected criteria</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10"></TableHead>
                    <TableHead>Manifest No</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Destination</TableHead>
                    <TableHead className="text-right">Distance</TableHead>
                    <TableHead className="text-right">Trip Cost</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Profit/Loss</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredManifests.map((manifest) => {
                    const items = manifest.manifest_items || [];
                    const totalAmount = items.reduce((sum: number, item: any) => sum + Number(item.lrs?.total_amount || 0), 0);
                    const tripCost = Number(manifest.trip_cost || 0);
                    const profitLoss = totalAmount - tripCost;
                    const isExpanded = expandedManifests.includes(manifest.id);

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
                          <TableCell className="text-right">{manifest.total_distance || 0} km</TableCell>
                          <TableCell className="text-right">₹{tripCost.toLocaleString()}</TableCell>
                          <TableCell className="text-right">₹{totalAmount.toLocaleString()}</TableCell>
                          <TableCell className={cn("text-right font-medium", profitLoss >= 0 ? 'text-green-600' : 'text-destructive')}>
                            ₹{profitLoss.toLocaleString()}
                          </TableCell>
                        </TableRow>
                        {isExpanded && items.length > 0 && (
                          <TableRow>
                            <TableCell colSpan={9} className="bg-muted/30 p-4">
                              <div className="space-y-4">
                                {/* Cost Breakdown */}
                                <div className="grid grid-cols-4 gap-4 text-sm">
                                  <div className="bg-background p-3 rounded border">
                                    <div className="text-muted-foreground">Fuel Cost</div>
                                    <div className="font-semibold">₹{Number(manifest.fuel_cost || 0).toLocaleString()}</div>
                                  </div>
                                  <div className="bg-background p-3 rounded border">
                                    <div className="text-muted-foreground">Driver Allowance</div>
                                    <div className="font-semibold">₹{Number(manifest.driver_allowance || 0).toLocaleString()}</div>
                                  </div>
                                  <div className="bg-background p-3 rounded border">
                                    <div className="text-muted-foreground">Toll Charges</div>
                                    <div className="font-semibold">₹{Number(manifest.toll_charges || 0).toLocaleString()}</div>
                                  </div>
                                  <div className="bg-background p-3 rounded border">
                                    <div className="text-muted-foreground">Other Charges</div>
                                    <div className="font-semibold">₹{Number(manifest.other_charges || 0).toLocaleString()}</div>
                                  </div>
                                </div>
                                
                                {/* LR Details with Allocated Cost */}
                                <div>
                                  <div className="text-sm font-medium mb-2">LRs with Allocated Cost (based on weight):</div>
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead>LR No</TableHead>
                                        <TableHead>Consignor</TableHead>
                                        <TableHead>Consignee</TableHead>
                                        <TableHead className="text-right">Weight</TableHead>
                                        <TableHead className="text-right">Amount</TableHead>
                                        <TableHead className="text-right">Allocated Cost</TableHead>
                                        <TableHead className="text-right">LR P/L</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {items.map((item: any) => {
                                        const allocatedCost = calculateLRAllocatedCost(item, tripCost, items);
                                        const lrAmount = Number(item.lrs?.total_amount || 0);
                                        const lrPL = lrAmount - allocatedCost;
                                        return (
                                          <TableRow key={item.id}>
                                            <TableCell className="font-mono">{item.lrs?.lr_number}</TableCell>
                                            <TableCell className="font-hindi">{displayName(item.lrs?.consignors?.consignor_name || '-', (item.lrs?.consignors as any)?.name_hi)}</TableCell>
                                            <TableCell className="font-hindi">{displayName(item.lrs?.consignees?.consignee_name || '-', (item.lrs?.consignees as any)?.name_hi)}</TableCell>
                                            <TableCell className="text-right">{item.lrs?.total_weight} kg</TableCell>
                                            <TableCell className="text-right">₹{lrAmount.toLocaleString()}</TableCell>
                                            <TableCell className="text-right">₹{allocatedCost.toFixed(2)}</TableCell>
                                            <TableCell className={cn("text-right font-medium", lrPL >= 0 ? 'text-green-600' : 'text-destructive')}>
                                              ₹{lrPL.toFixed(2)}
                                            </TableCell>
                                          </TableRow>
                                        );
                                      })}
                                    </TableBody>
                                  </Table>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
