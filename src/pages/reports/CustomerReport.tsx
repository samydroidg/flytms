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
import { Search, Download, Loader2, Users } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function CustomerReport() {
  const { selectedCompany } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  const { data: consignors = [], isLoading: loadingConsignors } = useQuery({
    queryKey: ['report-consignors', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const allRows: any[] = [];
      const batchSize = 1000;
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from('consignors')
          .select('*')
          .eq('company_id', selectedCompany.id)
          .order('consignor_name')
          .range(from, from + batchSize - 1);
        if (error) throw error;
        allRows.push(...(data || []));
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }
      return allRows;
    },
    enabled: !!selectedCompany?.id,
  });

  const { data: consignees = [], isLoading: loadingConsignees } = useQuery({
    queryKey: ['report-consignees', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const allRows: any[] = [];
      const batchSize = 1000;
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from('consignees')
          .select('*')
          .eq('company_id', selectedCompany.id)
          .order('consignee_name')
          .range(from, from + batchSize - 1);
        if (error) throw error;
        allRows.push(...(data || []));
        if (!data || data.length < batchSize) break;
        from += batchSize;
      }
      return allRows;
    },
    enabled: !!selectedCompany?.id,
  });

  const filteredConsignors = consignors.filter((c) =>
    c.consignor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.consignor_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredConsignees = consignees.filter((c) =>
    c.consignee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.consignee_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExport = () => {
    const wb = XLSX.utils.book_new();

    const consignorRows = filteredConsignors.map((c) => ({
      'Code': c.consignor_code,
      'Name': c.consignor_name,
      'City': c.city || '',
      'State': c.state || '',
      'Pincode': c.pincode || '',
      'GST No': c.gst_no || '',
      'Contact': c.contact_name || '',
      'Mobile': c.mobile || '',
      'Email': c.email || '',
      'Address': c.address || '',
      'Status': c.is_active ? 'Active' : 'Inactive',
    }));
    const ws1 = XLSX.utils.json_to_sheet(consignorRows);
    XLSX.utils.book_append_sheet(wb, ws1, 'Consignors');

    const consigneeRows = filteredConsignees.map((c) => ({
      'Code': c.consignee_code,
      'Name': c.consignee_name,
      'City': c.city || '',
      'State': c.state || '',
      'Pincode': c.pincode || '',
      'GST No': c.gst_no || '',
      'Contact': c.contact_name || '',
      'Mobile': c.mobile || '',
      'Email': c.email || '',
      'Address': c.address || '',
      'Status': c.is_active ? 'Active' : 'Inactive',
    }));
    const ws2 = XLSX.utils.json_to_sheet(consigneeRows);
    XLSX.utils.book_append_sheet(wb, ws2, 'Consignees');

    XLSX.writeFile(wb, `Customer-Report-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const isLoading = loadingConsignors || loadingConsignees;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Customer Report</h1>
            <p className="text-muted-foreground">Consignors & Consignees for {selectedCompany?.company_name}</p>
          </div>
          <Button onClick={handleExport} disabled={filteredConsignors.length === 0 && filteredConsignees.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Download Excel
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{consignors.length}</div><p className="text-sm text-muted-foreground">Total Consignors</p></CardContent></Card>
          <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{consignees.length}</div><p className="text-sm text-muted-foreground">Total Consignees</p></CardContent></Card>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name, code, city..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
        ) : (
          <>
            <Card>
              <CardContent className="p-0">
                <div className="p-4 border-b"><h3 className="font-semibold">Consignors ({filteredConsignors.length})</h3></div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>City</TableHead><TableHead>State</TableHead><TableHead>GST No</TableHead><TableHead>Contact</TableHead><TableHead>Mobile</TableHead><TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredConsignors.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono">{c.consignor_code}</TableCell>
                        <TableCell className="font-medium">{c.consignor_name}</TableCell>
                        <TableCell>{c.city || '-'}</TableCell>
                        <TableCell>{c.state || '-'}</TableCell>
                        <TableCell>{c.gst_no || '-'}</TableCell>
                        <TableCell>{c.contact_name || '-'}</TableCell>
                        <TableCell>{c.mobile || '-'}</TableCell>
                        <TableCell><Badge variant={c.is_active ? 'default' : 'secondary'}>{c.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                      </TableRow>
                    ))}
                    {filteredConsignors.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No consignors found</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <div className="p-4 border-b"><h3 className="font-semibold">Consignees ({filteredConsignees.length})</h3></div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>City</TableHead><TableHead>State</TableHead><TableHead>GST No</TableHead><TableHead>Contact</TableHead><TableHead>Mobile</TableHead><TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredConsignees.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono">{c.consignee_code}</TableCell>
                        <TableCell className="font-medium">{c.consignee_name}</TableCell>
                        <TableCell>{c.city || '-'}</TableCell>
                        <TableCell>{c.state || '-'}</TableCell>
                        <TableCell>{c.gst_no || '-'}</TableCell>
                        <TableCell>{c.contact_name || '-'}</TableCell>
                        <TableCell>{c.mobile || '-'}</TableCell>
                        <TableCell><Badge variant={c.is_active ? 'default' : 'secondary'}>{c.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
                      </TableRow>
                    ))}
                    {filteredConsignees.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No consignees found</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </MainLayout>
  );
}
