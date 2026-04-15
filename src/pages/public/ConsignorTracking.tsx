import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, Package, CheckCircle, Clock, AlertCircle, Search, Truck, Download, Image } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface LRRow {
  id: string;
  lr_number: string;
  lr_date: string;
  lr_type: string;
  delivery_status: string | null;
  total_packages: number | null;
  total_amount: number | null;
  destination: string | null;
  consignee_name: string | null;
  to_town_name: string | null;
  pod_count: number;
  pod_files: { file_path: string; file_name: string | null; signed_url: string }[];
  is_cancelled: boolean | null;
}

interface ConsignorInfo {
  consignor_name: string;
  company_name: string;
  city: string | null;
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  pending: { label: 'In Transit', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: <Truck className="h-3 w-3" /> },
  delivered: { label: 'Delivered', color: 'bg-green-100 text-green-800 border-green-200', icon: <CheckCircle className="h-3 w-3" /> },
  partial: { label: 'Partial', color: 'bg-orange-100 text-orange-800 border-orange-200', icon: <AlertCircle className="h-3 w-3" /> },
  not_delivered: { label: 'Not Delivered', color: 'bg-red-100 text-red-800 border-red-200', icon: <AlertCircle className="h-3 w-3" /> },
};

const ConsignorTracking = () => {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [consignorInfo, setConsignorInfo] = useState<ConsignorInfo | null>(null);
  const [lrs, setLrs] = useState<LRRow[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!token) { setError('Invalid tracking link.'); setLoading(false); return; }
    loadData();
  }, [token]);

  const loadData = async () => {
    try {
      // Validate token
      const { data: tokenData, error: tokenErr } = await supabase
        .from('consignor_share_tokens' as any)
        .select('consignor_id, company_id')
        .eq('token', token)
        .eq('is_active', true)
        .gte('expires_at', new Date().toISOString())
        .single();

      if (tokenErr || !tokenData) {
        setError('This tracking link is invalid or has expired.');
        return;
      }

      const { consignor_id, company_id } = tokenData as any;

      // Fetch consignor + company info
      const [{ data: consignor }, { data: company }] = await Promise.all([
        supabase.from('consignors').select('consignor_name, city').eq('id', consignor_id).single(),
        supabase.from('companies').select('company_name').eq('id', company_id).single(),
      ]);

      if (!consignor || !company) { setError('Data not found.'); return; }

      setConsignorInfo({
        consignor_name: consignor.consignor_name,
        company_name: company.company_name,
        city: consignor.city,
      });

      // Fetch all LRs for this consignor
      const { data: lrData, error: lrErr } = await supabase
        .from('lrs')
        .select(`
          id, lr_number, lr_date, lr_type, delivery_status,
          total_packages, total_amount, destination, is_cancelled,
          consignees!consignee_id(consignee_name),
          towns!to_town_id(town_name)
        `)
        .eq('consignor_id', consignor_id)
        .eq('company_id', company_id)
        .order('lr_date', { ascending: false })
        .order('lr_number', { ascending: false });

      if (lrErr) throw lrErr;

      // Fetch POD counts
      const lrIds = lrData?.map(l => l.id) || [];
      const { data: podData } = lrIds.length > 0
        ? await supabase.from('pod_uploads').select('lr_id, file_path, file_name').in('lr_id', lrIds)
        : { data: [] };

      const podCountMap: Record<string, number> = {};
      const podFileMap: Record<string, { file_path: string; file_name: string | null; signed_url: string }[]> = {};
      
      // Generate signed URLs for POD files
      for (const p of (podData || [])) {
        podCountMap[p.lr_id] = (podCountMap[p.lr_id] || 0) + 1;
        if (!podFileMap[p.lr_id]) podFileMap[p.lr_id] = [];
        const { data: signedData } = await supabase.storage.from('pod-uploads').createSignedUrl(p.file_path, 3600);
        podFileMap[p.lr_id].push({
          file_path: p.file_path,
          file_name: p.file_name,
          signed_url: signedData?.signedUrl || '',
        });
      }

      setLrs((lrData || []).map(l => ({
        id: l.id,
        lr_number: l.lr_number,
        lr_date: l.lr_date,
        lr_type: l.lr_type,
        delivery_status: l.delivery_status,
        total_packages: l.total_packages,
        total_amount: l.total_amount,
        destination: l.destination,
        is_cancelled: l.is_cancelled,
        consignee_name: (l.consignees as any)?.consignee_name ?? null,
        to_town_name: (l.towns as any)?.town_name ?? null,
        pod_count: podCountMap[l.id] || 0,
        pod_files: podFileMap[l.id] || [],
      })));
    } catch (e: any) {
      setError(e.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  const filtered = lrs.filter(lr =>
    lr.lr_number.toLowerCase().includes(search.toLowerCase()) ||
    (lr.consignee_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (lr.to_town_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (lr.destination || '').toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: lrs.filter(l => !l.is_cancelled).length,
    delivered: lrs.filter(l => l.delivery_status === 'delivered').length,
    pending: lrs.filter(l => l.delivery_status === 'pending' && !l.is_cancelled).length,
    withPOD: lrs.filter(l => l.pod_count > 0).length,
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 text-center">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-3" />
          <h2 className="text-lg font-semibold mb-2">Invalid Link</h2>
          <p className="text-muted-foreground">{error}</p>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Package className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-xl font-bold">{consignorInfo?.consignor_name}</h1>
              <p className="text-sm text-muted-foreground">Shipment Tracking — {consignorInfo?.company_name}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total LRs', value: stats.total, color: 'text-primary' },
            { label: 'Delivered', value: stats.delivered, color: 'text-green-600' },
            { label: 'In Transit', value: stats.pending, color: 'text-yellow-600' },
            { label: 'POD Available', value: stats.withPOD, color: 'text-blue-600' },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="pt-4 pb-3 text-center">
                <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by LR number, consignee, destination..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10 bg-white"
          />
        </div>

        {/* LR Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Shipment List ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b">
                    <th className="px-3 py-2 text-left font-medium text-xs">LR No.</th>
                    <th className="px-3 py-2 text-left font-medium text-xs">Date</th>
                    <th className="px-3 py-2 text-left font-medium text-xs">Consignee</th>
                    <th className="px-3 py-2 text-left font-medium text-xs">Destination</th>
                    <th className="px-3 py-2 text-left font-medium text-xs">Pkgs</th>
                    <th className="px-3 py-2 text-left font-medium text-xs">Type</th>
                    <th className="px-3 py-2 text-left font-medium text-xs">Status</th>
                    <th className="px-3 py-2 text-left font-medium text-xs">POD</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(lr => {
                    const statusKey = lr.is_cancelled ? 'cancelled' : (lr.delivery_status || 'pending');
                    const statusCfg = statusConfig[statusKey] || statusConfig['pending'];
                    return (
                      <tr key={lr.id} className={`border-b hover:bg-muted/20 transition-colors ${lr.is_cancelled ? 'opacity-50' : ''}`}>
                        <td className="px-3 py-2 font-mono font-medium text-primary">{lr.lr_number}</td>
                        <td className="px-3 py-2 text-muted-foreground">{lr.lr_date}</td>
                        <td className="px-3 py-2">{lr.consignee_name || lr.destination || '-'}</td>
                        <td className="px-3 py-2">{lr.to_town_name || lr.destination || '-'}</td>
                        <td className="px-3 py-2 text-center">{lr.total_packages ?? '-'}</td>
                        <td className="px-3 py-2">
                          <span className="uppercase text-xs font-medium">{lr.lr_type?.replace('_', ' ')}</span>
                        </td>
                        <td className="px-3 py-2">
                          {lr.is_cancelled ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border bg-gray-100 text-gray-600">Cancelled</span>
                          ) : (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border ${statusCfg.color}`}>
                              {statusCfg.icon}{statusCfg.label}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {lr.pod_count > 0
                            ? <div className="flex items-center gap-1">
                                <span className="inline-flex items-center gap-1 text-xs text-green-700 font-medium"><CheckCircle className="h-3 w-3" />{lr.pod_count}</span>
                                {lr.pod_files.map((pod, idx) => (
                                    <a
                                      key={idx}
                                      href={pod.signed_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center text-xs text-blue-600 hover:text-blue-800"
                                      title={pod.file_name || 'View POD'}
                                      download
                                    >
                                      <Image className="h-3 w-3" />
                                    </a>
                                ))}
                              </div>
                            : <span className="text-xs text-muted-foreground">-</span>}
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-muted-foreground">No shipments found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Powered by {consignorInfo?.company_name} · Data is read-only
        </p>
      </div>
    </div>
  );
};

export default ConsignorTracking;
