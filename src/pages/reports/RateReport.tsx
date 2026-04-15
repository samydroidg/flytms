import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { Search, Download, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function RateReport() {
  const { selectedCompany } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  const { data: rates = [], isLoading } = useQuery({
    queryKey: ['report-rates', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const { data, error } = await supabase
        .from('rates')
        .select(`
          *,
          consignors:consignor_id(consignor_name, consignor_code),
          from_town:from_town_id(town_name),
          to_town:to_town_id(town_name),
          products:product_id(product_name)
        `)
        .eq('company_id', selectedCompany.id)
        .order('effective_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany?.id,
  });

  const filtered = rates.filter((r: any) =>
    r.consignors?.consignor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.from_town?.town_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.to_town?.town_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.from_location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.to_location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.products?.product_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExport = () => {
    const rows = filtered.map((r: any) => ({
      'Consignor': r.consignors?.consignor_name || '',
      'From Town': r.from_town?.town_name || r.from_location || '',
      'To Town': r.to_town?.town_name || r.to_location || '',
      'Product': r.products?.product_name || '',
      'Rate Type': r.rate_type || '',
      'Rate/Kg': r.rate_per_kg || '',
      'Rate/Box': r.rate_per_box || '',
      'Rate/Package': r.rate_per_package || '',
      'OD Charges': r.od_charges || '',
      'Region': r.region || '',
      'Effective Date': r.effective_date ? format(new Date(r.effective_date), 'dd/MM/yyyy') : '',
      'End Date': r.end_date ? format(new Date(r.end_date), 'dd/MM/yyyy') : '',
      'Status': r.is_active ? 'Active' : 'Inactive',
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Rates');
    XLSX.writeFile(wb, `Rate-Report-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Rate Report</h1>
            <p className="text-muted-foreground">Rate master for {selectedCompany?.company_name}</p>
          </div>
          <Button onClick={handleExport} disabled={filtered.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Download Excel
          </Button>
        </div>

        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{rates.length}</div><p className="text-sm text-muted-foreground">Total Rates</p></CardContent></Card>

        <Card>
          <CardContent className="pt-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by consignor, town, product..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No rates found</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Consignor</TableHead><TableHead>From</TableHead><TableHead>To</TableHead><TableHead>Product</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Rate/Kg</TableHead><TableHead className="text-right">Rate/Box</TableHead><TableHead className="text-right">Rate/Pkg</TableHead><TableHead>Effective</TableHead><TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.consignors?.consignor_name || '-'}</TableCell>
                        <TableCell>{r.from_town?.town_name || r.from_location || '-'}</TableCell>
                        <TableCell>{r.to_town?.town_name || r.to_location || '-'}</TableCell>
                        <TableCell>{r.products?.product_name || '-'}</TableCell>
                        <TableCell>{r.rate_type || '-'}</TableCell>
                        <TableCell className="text-right">{r.rate_per_kg || '-'}</TableCell>
                        <TableCell className="text-right">{r.rate_per_box || '-'}</TableCell>
                        <TableCell className="text-right">{r.rate_per_package || '-'}</TableCell>
                        <TableCell>{r.effective_date ? format(new Date(r.effective_date), 'dd/MM/yyyy') : '-'}</TableCell>
                        <TableCell><Badge variant={r.is_active ? 'default' : 'secondary'}>{r.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
