import React, { useState, useEffect, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { DeliveryForm } from '@/components/operations/DeliveryForm';
import { BulkDeliveryForm } from '@/components/operations/BulkDeliveryForm';
import { ColumnFilter } from '@/components/operations/ColumnFilter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { Package, Eye, Download, FileImage, CheckSquare, Share2, Link, Loader2, Upload } from 'lucide-react';
import { StandalonePodUpload } from '@/components/operations/StandalonePodUpload';
import { DeliveryStatusBadge } from '@/components/operations/LRStatusBadge';
import { useToast } from '@/hooks/use-toast';
import { TablePagination } from '@/components/ui/table-pagination';

interface PodUpload {
  id: string;
  file_path: string;
  file_name: string | null;
  file_type: string | null;
  uploaded_at: string | null;
}

interface DeliveryRecord {
  id: string;
  delivery_date: string;
  delivered_qty: number | null;
  receiver_name: string | null;
  status: 'pending' | 'delivered' | 'partial' | 'not_delivered';
  lr_id: string;
  lr: {
    lr_number: string;
    consignee: {
      consignee_name: string;
    } | null;
  };
}

interface Consignor {
  id: string;
  consignor_name: string;
}

export default function DeliveryEntry() {
  const { selectedCompany } = useAuth();
  const { toast } = useToast();
  const [recentDeliveries, setRecentDeliveries] = useState<DeliveryRecord[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedPods, setSelectedPods] = useState<PodUpload[]>([]);
  const [podDialogOpen, setPodDialogOpen] = useState(false);
  const [loadingPods, setLoadingPods] = useState(false);

  // Delivery filter state
  const [deliveryFilters, setDeliveryFilters] = useState<Record<string, string>>({
    lr_number: '',
    consignee: '',
    status: '',
  });
  const [deliveryPage, setDeliveryPage] = useState(1);
  const deliveryPageSize = 50;

  // POD Share Link state
  const [consignors, setConsignors] = useState<Consignor[]>([]);
  const [selectedConsignorId, setSelectedConsignorId] = useState<string>('');
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [generatingLink, setGeneratingLink] = useState(false);

  useEffect(() => {
    if (!selectedCompany?.id) return;
    // Fetch consignors for share link
    supabase
      .from('consignors')
      .select('id, consignor_name')
      .eq('company_id', selectedCompany.id)
      .eq('is_active', true)
      .order('consignor_name')
      .then(({ data }) => setConsignors(data || []));
  }, [selectedCompany]);

  const generateShareLink = async () => {
    if (!selectedConsignorId || !selectedCompany?.id) return;
    setGeneratingLink(true);
    setShareLink(null);
    try {
      const { data: existing } = await supabase
        .from('consignor_share_tokens' as any)
        .select('token')
        .eq('consignor_id', selectedConsignorId)
        .eq('company_id', selectedCompany.id)
        .eq('is_active', true)
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();

      let token = (existing as any)?.token;
      if (!token) {
        const { data: created, error } = await supabase
          .from('consignor_share_tokens' as any)
          .insert({ consignor_id: selectedConsignorId, company_id: selectedCompany.id })
          .select('token')
          .single();
        if (error) throw error;
        token = (created as any).token;
      }
      setShareLink(`${window.location.origin}/track/${token}`);
    } catch (e: any) {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    } finally {
      setGeneratingLink(false);
    }
  };

  useEffect(() => {
    async function fetchRecentDeliveries() {
      if (!selectedCompany) return;

      const { data, error } = await supabase
        .from('deliveries')
        .select(`
          id,
          delivery_date,
          delivered_qty,
          receiver_name,
          status,
          lr_id,
          lr:lrs(
            lr_number,
            consignee:consignees(consignee_name)
          )
        `)
        .order('created_at', { ascending: false });

      if (!error && data) {
        // Filter deliveries by company (through LR)
        const filtered = data.filter((d: any) => d.lr !== null);
        setRecentDeliveries(filtered as unknown as DeliveryRecord[]);
      }
    }

    fetchRecentDeliveries();
  }, [selectedCompany, refreshKey]);

  // Filter deliveries
  const filteredDeliveries = useMemo(() => {
    return recentDeliveries.filter((d) => {
      const matchLR = !deliveryFilters.lr_number || 
        d.lr?.lr_number?.toLowerCase().includes(deliveryFilters.lr_number.toLowerCase());
      const matchConsignee = !deliveryFilters.consignee || 
        d.lr?.consignee?.consignee_name?.toLowerCase().includes(deliveryFilters.consignee.toLowerCase());
      const matchStatus = !deliveryFilters.status || d.status === deliveryFilters.status;
      return matchLR && matchConsignee && matchStatus;
    });
  }, [recentDeliveries, deliveryFilters]);

  const totalDeliveryPages = Math.ceil(filteredDeliveries.length / deliveryPageSize);
  const pagedDeliveries = filteredDeliveries.slice(
    (deliveryPage - 1) * deliveryPageSize,
    deliveryPage * deliveryPageSize
  );

  const handleDeliveryFilterChange = (key: string, value: string) => {
    setDeliveryFilters(prev => ({ ...prev, [key]: value }));
    setDeliveryPage(1);
  };

  // Status badge is now handled by the DeliveryStatusBadge component

  const viewPods = async (lrId: string) => {
    setLoadingPods(true);
    setPodDialogOpen(true);
    
    const { data } = await supabase
      .from('pod_uploads')
      .select('*')
      .eq('lr_id', lrId)
      .order('uploaded_at', { ascending: false });
    
    setSelectedPods(data || []);
    setLoadingPods(false);
  };

  const downloadPod = async (filePath: string, fileName: string | null) => {
    const { data } = await supabase.storage
      .from('pod-uploads')
      .download(filePath);
    
    if (data) {
      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'pod-file';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const getPodUrl = (filePath: string) => {
    const { data } = supabase.storage.from('pod-uploads').getPublicUrl(filePath);
    return data.publicUrl;
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Delivery Update & POD Upload</h1>
          <p className="text-muted-foreground mt-1">
            Update delivery status and upload proof of delivery documents
          </p>
        </div>

        {/* Delivery Form with Tabs */}
        <Card>
          <CardContent className="pt-6">
            <Tabs defaultValue="single">
              <TabsList className="mb-4">
                <TabsTrigger value="single" className="gap-2">
                  <Package className="h-4 w-4" />
                  Single LR
                </TabsTrigger>
                <TabsTrigger value="bulk" className="gap-2">
                  <CheckSquare className="h-4 w-4" />
                  Bulk Delivery
                </TabsTrigger>
                <TabsTrigger value="pod-upload" className="gap-2">
                  <Upload className="h-4 w-4" />
                  Upload POD
                </TabsTrigger>
              </TabsList>
              <TabsContent value="single">
                <DeliveryForm onSuccess={() => setRefreshKey(k => k + 1)} />
              </TabsContent>
              <TabsContent value="bulk">
                <BulkDeliveryForm onSuccess={() => setRefreshKey(k => k + 1)} />
              </TabsContent>
              <TabsContent value="pod-upload">
                <StandalonePodUpload onSuccess={() => setRefreshKey(k => k + 1)} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Consignor POD Share Link */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Share2 className="h-4 w-4 text-primary" />
              Share POD Tracking Link with Consignor
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="text-sm font-medium mb-1.5 block text-muted-foreground">Select Consignor</label>
                <Select
                  value={selectedConsignorId}
                  onValueChange={(v) => { setSelectedConsignorId(v); setShareLink(null); }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a consignor..." />
                  </SelectTrigger>
                  <SelectContent>
                    {consignors.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.consignor_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={generateShareLink}
                disabled={!selectedConsignorId || generatingLink}
                className="gap-2 shrink-0"
              >
                {generatingLink ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link className="h-4 w-4" />}
                Generate Link
              </Button>
            </div>

            {shareLink && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-2 p-3 bg-muted rounded-lg text-xs break-all font-mono border">
                  <Link className="h-4 w-4 shrink-0 text-primary" />
                  {shareLink}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Button
                    size="sm"
                    onClick={() => { navigator.clipboard.writeText(shareLink); toast({ title: 'Copied!', description: 'Link copied to clipboard' }); }}
                  >
                    Copy Link
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`Track your shipments & PODs: ${shareLink}`)}`, '_blank')}
                  >
                    <span>📱</span> WhatsApp
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => {
                      const consignorName = consignors.find(c => c.id === selectedConsignorId)?.consignor_name || 'Consignor';
                      window.open(`mailto:?subject=Track your shipments - ${consignorName}&body=${encodeURIComponent(`Dear ${consignorName},\n\nPlease use the link below to track your shipments and download your Proof of Delivery (POD) documents:\n\n${shareLink}\n\nThis link does not require any login.`)}`, '_blank');
                    }}
                  >
                    <span>✉️</span> Email
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">This link gives read-only access — no login required. Valid for 365 days.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Deliveries */}
        <Card>
          <CardHeader>
            <CardTitle>All Deliveries</CardTitle>
          </CardHeader>
          <CardContent>
            {recentDeliveries.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No recent deliveries found
              </div>
            ) : (
              <>
              <div className="overflow-x-scroll overflow-y-auto max-h-[calc(100vh-450px)] border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      LR Number
                      <ColumnFilter
                        value={deliveryFilters.lr_number}
                        onChange={(v) => handleDeliveryFilterChange('lr_number', v)}
                        placeholder="Filter..."
                        suggestions={[...new Set(recentDeliveries.map(d => d.lr?.lr_number).filter(Boolean) as string[])]}
                      />
                    </TableHead>
                    <TableHead>
                      Consignee
                      <ColumnFilter
                        value={deliveryFilters.consignee}
                        onChange={(v) => handleDeliveryFilterChange('consignee', v)}
                        placeholder="Filter..."
                        suggestions={[...new Set(recentDeliveries.map(d => d.lr?.consignee?.consignee_name).filter(Boolean) as string[])]}
                      />
                    </TableHead>
                    <TableHead>Delivery Date</TableHead>
                    <TableHead>Qty Delivered</TableHead>
                    <TableHead>Receiver</TableHead>
                    <TableHead>
                      Status
                      <ColumnFilter
                        value={deliveryFilters.status}
                        onChange={(v) => handleDeliveryFilterChange('status', v)}
                        placeholder="Filter..."
                        suggestions={['pending', 'delivered', 'partial', 'not_delivered']}
                      />
                    </TableHead>
                    <TableHead className="sticky right-0 bg-background z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">POD</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedDeliveries.map((delivery) => (
                    <TableRow key={delivery.id}>
                      <TableCell className="font-medium">
                        {delivery.lr?.lr_number || 'N/A'}
                      </TableCell>
                      <TableCell>
                        {delivery.lr?.consignee?.consignee_name || 'N/A'}
                      </TableCell>
                      <TableCell>
                        {delivery.delivery_date
                          ? format(new Date(delivery.delivery_date), 'dd/MM/yyyy')
                          : '-'}
                      </TableCell>
                      <TableCell>{delivery.delivered_qty ?? '-'}</TableCell>
                      <TableCell>{delivery.receiver_name || '-'}</TableCell>
                      <TableCell>
                        <DeliveryStatusBadge status={delivery.status} />
                      </TableCell>
                       <TableCell className="sticky right-0 bg-card z-10 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => viewPods(delivery.lr_id)}
                          className="gap-1"
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
              {filteredDeliveries.length > deliveryPageSize && (
                <TablePagination
                  currentPage={deliveryPage}
                  totalPages={totalDeliveryPages}
                  totalRows={filteredDeliveries.length}
                  pageSize={deliveryPageSize}
                  onPageChange={setDeliveryPage}
                />
              )}
              </>
            )}
          </CardContent>
        </Card>

        {/* POD Viewer Dialog */}
        <Dialog open={podDialogOpen} onOpenChange={setPodDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileImage className="h-5 w-5" />
                Proof of Delivery Files
              </DialogTitle>
            </DialogHeader>
            
            {loadingPods ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : selectedPods.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No POD files uploaded for this delivery
              </div>
            ) : (
              <div className="grid gap-4">
                {selectedPods.map((pod) => (
                  <div key={pod.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{pod.file_name || 'POD File'}</p>
                        <p className="text-xs text-muted-foreground">
                          {pod.uploaded_at 
                            ? format(new Date(pod.uploaded_at), 'dd/MM/yyyy hh:mm a')
                            : '-'}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadPod(pod.file_path, pod.file_name)}
                        className="gap-1"
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </Button>
                    </div>
                    
                    {pod.file_type?.startsWith('image/') && (
                      <div className="border rounded overflow-hidden">
                        <img 
                          src={getPodUrl(pod.file_path)} 
                          alt={pod.file_name || 'POD'}
                          className="w-full max-h-96 object-contain bg-muted"
                        />
                      </div>
                    )}
                    
                    {pod.file_type === 'application/pdf' && (
                      <div className="border rounded p-4 text-center bg-muted">
                        <p className="text-sm text-muted-foreground">PDF Document</p>
                        <Button
                          variant="link"
                          size="sm"
                          onClick={() => window.open(getPodUrl(pod.file_path), '_blank')}
                        >
                          Open in new tab
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
