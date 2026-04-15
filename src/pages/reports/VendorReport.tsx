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
import { Search, Download, Loader2, Truck } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function VendorReport() {
  const { selectedCompany } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  const { data: vendors = [], isLoading } = useQuery({
    queryKey: ['vendor-report', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return [];
      const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .eq('company_id', selectedCompany.id)
        .order('vendor_name');
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedCompany?.id,
  });

  // Deduplicate vendors by vendor_name + mobile + vehicle_number (for Local Carting)
  const deduplicated = React.useMemo(() => {
    const seen = new Set<string>();
    return vendors.filter((v: any) => {
      const key = [
        (v.vendor_name || '').toLowerCase().trim(),
        (v.mobile || '').trim(),
        v.vendor_type === 'Local Carting' ? (v.vehicle_number || '').toUpperCase().trim() : '',
      ].join('|');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [vendors]);

  const filtered = deduplicated.filter((v: any) =>
    v.vendor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.vendor_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.gst_no?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.vendor_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.vehicle_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.pan_no?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExport = () => {
    const wsData = filtered.map((v: any) => ({
      'Vendor Code': v.vendor_code,
      'Vendor Name': v.vendor_name,
      'Vendor Type': v.vendor_type || '',
      'Vehicle Number': v.vehicle_number || '',
      'Vehicle Type': v.vehicle_type || '',
      'City': v.city || '',
      'State': v.state || '',
      'Contact Name': v.contact_name || '',
      'Mobile': v.mobile || '',
      'Contact Name 2': v.contact_name_2 || '',
      'Mobile 2': v.mobile_2 || '',
      'PAN': v.pan_no || '',
      'GST': v.gst_no || '',
      'Bank Name': v.bank_name || '',
      'Account No': v.bank_account_no || '',
      'IFSC': v.bank_ifsc || '',
      'Branch': v.bank_branch || '',
      'Status': v.is_active ? 'Active' : 'Inactive',
    }));
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Vendors');
    XLSX.writeFile(wb, `vendor-report-${selectedCompany?.company_name || 'export'}.xlsx`);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
              <Truck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Vendor Report</h1>
              <p className="text-muted-foreground">{selectedCompany?.company_name} - {filtered.length} vendors</p>
            </div>
          </div>
          <Button onClick={handleExport} disabled={filtered.length === 0}>
            <Download className="h-4 w-4 mr-2" /> Export Excel
          </Button>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search vendors..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>

            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No vendors found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Vendor Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Vehicle No.</TableHead>
                      <TableHead>Vehicle Type</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Mobile</TableHead>
                      <TableHead>PAN</TableHead>
                      <TableHead>GST</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((v: any) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-mono">{v.vendor_code}</TableCell>
                        <TableCell className="font-medium">{v.vendor_name}</TableCell>
                        <TableCell>
                          {v.vendor_type ? (
                            <Badge variant="outline">{v.vendor_type}</Badge>
                          ) : '-'}
                        </TableCell>
                        <TableCell className="font-mono">{v.vehicle_number || '-'}</TableCell>
                        <TableCell>{v.vehicle_type || '-'}</TableCell>
                        <TableCell>{v.city || '-'}</TableCell>
                        <TableCell>{v.state || '-'}</TableCell>
                        <TableCell>{v.contact_name || '-'}</TableCell>
                        <TableCell>{v.mobile || '-'}</TableCell>
                        <TableCell>{v.pan_no || '-'}</TableCell>
                        <TableCell>{v.gst_no || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={v.is_active ? 'default' : 'secondary'}>
                            {v.is_active ? 'Active' : 'Inactive'}
                          </Badge>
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
    </MainLayout>
  );
}
