import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Search, Download, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function CompanyReport() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: companies = [], isLoading } = useQuery({
    queryKey: ['report-companies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .order('company_name');
      if (error) throw error;
      return data || [];
    },
  });

  const filtered = companies.filter((c) =>
    c.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.company_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExport = () => {
    const rows = filtered.map((c) => ({
      'Code': c.company_code,
      'Name': c.company_name,
      'GST No': c.gst_no || '',
      'CIN No': c.cin_no || '',
      'Address Line 1': c.address_line_1,
      'Address Line 2': c.address_line_2 || '',
      'City': c.city || '',
      'State': c.state || '',
      'Pincode': c.pincode,
      'Contact Person': c.contact_person,
      'Mobile': c.mobile,
      'Email': c.email || '',
      'Bank Name': c.bank_name || '',
      'Account No': c.bank_account_no || '',
      'IFSC': c.bank_ifsc || '',
      'UPI ID': c.upi_id || '',
      'Status': c.is_active ? 'Active' : 'Inactive',
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Companies');
    XLSX.writeFile(wb, `Company-Report-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Company Report</h1>
            <p className="text-muted-foreground">All registered companies</p>
          </div>
          <Button onClick={handleExport} disabled={filtered.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Download Excel
          </Button>
        </div>

        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{companies.length}</div><p className="text-sm text-muted-foreground">Total Companies</p></CardContent></Card>

        <Card>
          <CardContent className="pt-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name, code, city..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No companies found</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>City</TableHead><TableHead>State</TableHead><TableHead>GST No</TableHead><TableHead>Contact</TableHead><TableHead>Mobile</TableHead><TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono">{c.company_code}</TableCell>
                      <TableCell className="font-medium">{c.company_name}</TableCell>
                      <TableCell>{c.city || '-'}</TableCell>
                      <TableCell>{c.state || '-'}</TableCell>
                      <TableCell>{c.gst_no || '-'}</TableCell>
                      <TableCell>{c.contact_person}</TableCell>
                      <TableCell>{c.mobile}</TableCell>
                      <TableCell><Badge variant={c.is_active ? 'default' : 'secondary'}>{c.is_active ? 'Active' : 'Inactive'}</Badge></TableCell>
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
