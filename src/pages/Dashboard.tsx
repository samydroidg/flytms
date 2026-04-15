import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import {
  FileText,
  Package,
  Truck,
  Upload,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export default function Dashboard() {
  const { selectedCompany, isGoogleUser, user } = useAuth();
  const navigate = useNavigate();
  const today = format(new Date(), 'yyyy-MM-dd');

  // Fetch LRs raised today
  const { data: lrsToday = 0 } = useQuery({
    queryKey: ['lrs-today', selectedCompany?.id, today],
    queryFn: async () => {
      if (!selectedCompany?.id) return 0;
      const { count } = await supabase
        .from('lrs')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', selectedCompany.id)
        .eq('lr_date', today);
      return count || 0;
    },
    enabled: !!selectedCompany?.id && !isGoogleUser,
  });

  // Fetch manifests created today
  const { data: manifestsToday = 0 } = useQuery({
    queryKey: ['manifests-today', selectedCompany?.id, today],
    queryFn: async () => {
      if (!selectedCompany?.id) return 0;
      const { count } = await supabase
        .from('manifests')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', selectedCompany.id)
        .eq('manifest_date', today);
      return count || 0;
    },
    enabled: !!selectedCompany?.id && !isGoogleUser,
  });

  // Fetch pending deliveries
  const { data: pendingDeliveries = 0 } = useQuery({
    queryKey: ['pending-deliveries', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return 0;
      const { count } = await supabase
        .from('lrs')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', selectedCompany.id)
        .eq('delivery_status', 'pending')
        .eq('is_cancelled', false);
      return count || 0;
    },
    enabled: !!selectedCompany?.id && !isGoogleUser,
  });

  // Fetch POD pending
  const { data: podPending = 0 } = useQuery({
    queryKey: ['pod-pending', selectedCompany?.id],
    queryFn: async () => {
      if (!selectedCompany?.id) return 0;
      // LRs that are delivered but don't have POD
      const { data: deliveredLrs } = await supabase
        .from('lrs')
        .select('id')
        .eq('company_id', selectedCompany.id)
        .eq('delivery_status', 'delivered');

      if (!deliveredLrs || deliveredLrs.length === 0) return 0;

      const lrIds = deliveredLrs.map((lr) => lr.id);
      const { data: podsUploaded } = await supabase
        .from('pod_uploads')
        .select('lr_id')
        .in('lr_id', lrIds);

      const uploadedLrIds = new Set(podsUploaded?.map((p) => p.lr_id) || []);
      return lrIds.filter((id) => !uploadedLrIds.has(id)).length;
    },
    enabled: !!selectedCompany?.id && !isGoogleUser,
  });

  // If Google user, show limited dashboard
  if (isGoogleUser) {
    return (
      <MainLayout>
        <div className="space-y-6 animate-fade-in">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Welcome to FLY TMS</h1>
            <p className="text-muted-foreground">
              Hello, {user?.user_metadata?.full_name || user?.email || 'User'}!
            </p>
          </div>

          <div className="dashboard-card">
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-2">Limited Access</h2>
              <p className="text-muted-foreground max-w-md mx-auto">
                You signed in with Google. To access full transport management features, 
                please contact your administrator to get proper company access assigned to your account.
              </p>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  const metrics = [
    {
      title: 'LR Raised Today',
      value: lrsToday,
      icon: FileText,
      color: 'blue' as const,
      bgClass: 'bg-dashboard-blue/10',
      iconClass: 'text-dashboard-blue',
    },
    {
      title: 'Manifest Created Today',
      value: manifestsToday,
      icon: Package,
      color: 'teal' as const,
      bgClass: 'bg-dashboard-teal/10',
      iconClass: 'text-dashboard-teal',
    },
    {
      title: 'Delivery Pending',
      value: pendingDeliveries,
      icon: Clock,
      color: 'orange' as const,
      bgClass: 'bg-dashboard-orange/10',
      iconClass: 'text-dashboard-orange',
    },
    {
      title: 'POD Pending',
      value: podPending,
      icon: AlertCircle,
      color: 'green' as const,
      bgClass: 'bg-dashboard-green/10',
      iconClass: 'text-dashboard-green',
    },
  ];

  const quickActions = [
    {
      title: 'Create LR',
      icon: FileText,
      path: '/operations/lr-entry',
      description: 'Create new Lorry Receipt',
    },
    {
      title: 'Create Manifest',
      icon: Package,
      path: '/operations/manifest',
      description: 'Create shipping manifest',
    },
    {
      title: 'Update Delivery',
      icon: Truck,
      path: '/operations/delivery',
      description: 'Update delivery status',
    },
  ];

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Page Title */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your transport operations</p>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.title}
                className={`dashboard-card-metric ${metric.color}`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{metric.title}</p>
                    <p className="text-3xl font-bold text-foreground">{metric.value}</p>
                  </div>
                  <div className={`p-3 rounded-lg ${metric.bgClass} border border-border`}>
                    <Icon className={`h-6 w-6 ${metric.iconClass}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.title}
                  onClick={() => navigate(action.path)}
                  className="quick-action-btn"
                >
                  <Icon className="h-8 w-8 quick-action-icon" />
                  <span className="font-medium text-foreground">{action.title}</span>
                  <span className="text-xs text-muted-foreground mt-1">
                    {action.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="dashboard-card">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Recent LRs
            </h3>
            <RecentLRs companyId={selectedCompany?.id} />
          </div>

          <div className="dashboard-card">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-success" />
              Recent Deliveries
            </h3>
            <RecentDeliveries companyId={selectedCompany?.id} />
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

import { LRStatusBadge, DeliveryStatusBadge } from '@/components/operations/LRStatusBadge';

const RecentLRs = React.forwardRef<HTMLDivElement, { companyId?: string }>(
  function RecentLRs({ companyId }, ref) {
  const { data: lrs = [], isLoading } = useQuery({
    queryKey: ['recent-lrs', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      // Get recent LRs including cancelled ones
      const { data: lrData } = await supabase
        .from('lrs')
        .select(`
          id,
          lr_number,
          lr_date,
          lr_type,
          delivery_status,
          is_cancelled,
          consignors(consignor_name),
          consignees(consignee_name)
        `)
        .eq('company_id', companyId)
        .order('created_at', { ascending: false })
        .limit(5);
      
      if (!lrData || lrData.length === 0) return [];

      // Check which LRs are invoiced
      const lrIds = lrData.map(lr => lr.id);
      const { data: invoicedItems } = await supabase
        .from('invoice_items')
        .select('lr_id')
        .in('lr_id', lrIds);

      // Check which LRs are in a manifest
      const { data: manifestItems } = await supabase
        .from('manifest_items')
        .select('lr_id')
        .in('lr_id', lrIds);

      const invoicedLrIds = new Set(invoicedItems?.map(item => item.lr_id) || []);
      const manifestLrIds = new Set(manifestItems?.map(item => item.lr_id) || []);

      return lrData.map(lr => ({
        ...lr,
        is_invoiced: invoicedLrIds.has(lr.id),
        is_in_manifest: manifestLrIds.has(lr.id),
      }));
    },
    enabled: !!companyId,
  });

  if (isLoading) {
    return <p className="text-muted-foreground text-sm">Loading...</p>;
  }

  if (lrs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No LRs created yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {lrs.map((lr: any) => (
        <div
          key={lr.id}
          className="flex items-center justify-between py-3 px-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
        >
          <div>
            <p className="font-medium text-foreground">{lr.lr_number}</p>
            <p className="text-xs text-muted-foreground">
              {lr.consignors?.consignor_name} → {lr.consignees?.consignee_name}
            </p>
          </div>
          <LRStatusBadge
            deliveryStatus={lr.delivery_status || 'pending'}
            isCancelled={lr.is_cancelled}
            isInvoiced={lr.is_invoiced}
            isInManifest={lr.is_in_manifest}
          />
        </div>
      ))}
    </div>
  );
});

RecentLRs.displayName = 'RecentLRs';

const RecentDeliveries = React.forwardRef<HTMLDivElement, { companyId?: string }>(
  function RecentDeliveries({ companyId }, ref) {
  const { data: deliveries = [], isLoading } = useQuery({
    queryKey: ['recent-deliveries', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data } = await supabase
        .from('deliveries')
        .select(`
          id,
          delivery_date,
          receiver_name,
          status,
          lrs!inner(lr_number, company_id)
        `)
        .eq('lrs.company_id', companyId)
        .order('updated_at', { ascending: false })
        .limit(5);
      return data || [];
    },
    enabled: !!companyId,
  });

  if (isLoading) {
    return <p className="text-muted-foreground text-sm">Loading...</p>;
  }

  if (deliveries.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Truck className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No deliveries recorded yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {deliveries.map((delivery: any) => (
        <div
          key={delivery.id}
          className="flex items-center justify-between py-3 px-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
        >
          <div>
            <p className="font-medium text-foreground">{delivery.lrs?.lr_number}</p>
            <p className="text-xs text-muted-foreground">
              Receiver: {delivery.receiver_name || 'N/A'}
            </p>
          </div>
          <DeliveryStatusBadge status={delivery.status} />
        </div>
      ))}
    </div>
  );
});

RecentDeliveries.displayName = 'RecentDeliveries';
