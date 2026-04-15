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
import { Search, Download, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function TownReport() {
  const { selectedCompany } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  const { data: towns = [], isLoading } = useQuery({
    queryKey: ['report-towns', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const { data, error } = await supabase
        .from('towns')
        .select('*')
        .eq('company_id', selectedCompany.id)
        .order('town_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany?.id,
  });

  const filtered = towns.filter((t) =>
    t.town_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.state?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.district?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.pincode?.includes(searchTerm)
  );

  const handleExport = () => {
    const rows = filtered.map((t) => ({
      'Town Name': t.town_name,
      'District': t.district || '',
      'State': t.state || '',
      'Pincode': t.pincode || '',
      'Region': t.region || '',
      'Status': t.is_active ? 'Active' : 'Inactive',
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Towns');
    XLSX.writeFile(wb, `Town-Report-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Town Report</h1>
            <p className="text-muted-foreground">Towns for {selectedCompany?.company_name}</p>
          </div>
          <Button onClick={handleExport} disabled={filtered.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Download Excel
          </Button>
        </div>

        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{towns.length}</div><p className="text-sm text-muted-foreground">Total Towns</p></CardContent></Card>

        <Card>
          <CardContent className="pt-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by town, state, district, pincode..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No towns found</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Town Name</TableHead><TableHead>District</TableHead><TableHead>State</TableHead><TableHead>Pincode</TableHead><TableHead>Region</TableHead><TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.town_name}</TableCell>
                      <TableCell>{t.district || '-'}</TableCell>
                      <TableCell>{t.state || '-'}</TableCell>
                      <TableCell>{t.pincode || '-'}</TableCell>
                      <TableCell>{t.region || '-'}</TableCell>
                      <TableCell><Badge variant={t.is_active ? 'default' : 'secondary'}>{t.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
