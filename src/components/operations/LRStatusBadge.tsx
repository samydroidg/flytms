import React from 'react';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Clock, 
  XCircle, 
  Truck, 
  FileText, 
  Package 
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type LRStatus = 'booked' | 'picked' | 'pending' | 'delivered' | 'invoiced' | 'cancelled' | 'partial';

interface LRStatusBadgeProps {
  deliveryStatus: 'pending' | 'delivered' | 'partial' | 'not_delivered';
  isCancelled?: boolean;
  isInvoiced?: boolean;
  isInManifest?: boolean;
  className?: string;
}

export function getLRLifecycleStatus(
  deliveryStatus: string,
  isCancelled: boolean,
  isInvoiced: boolean,
  isInManifest: boolean
): LRStatus {
  if (isCancelled) return 'cancelled';
  if (isInvoiced) return 'invoiced';
  if (deliveryStatus === 'delivered') return 'delivered';
  if (deliveryStatus === 'partial') return 'partial';
  if (isInManifest) return 'picked';
  return 'booked';
}

const statusConfig: Record<LRStatus, { label: string; icon: React.ElementType; className: string }> = {
  booked: {
    label: 'Booked',
    icon: FileText,
    className: 'bg-primary/10 text-primary border-primary/20',
  },
  picked: {
    label: 'Picked',
    icon: Package,
    className: 'bg-accent/10 text-accent border-accent/20',
  },
  pending: {
    label: 'Pending',
    icon: Clock,
    className: 'bg-warning/10 text-warning border-warning/20',
  },
  partial: {
    label: 'Partial',
    icon: Truck,
    className: 'bg-warning/10 text-warning border-warning/20',
  },
  delivered: {
    label: 'Delivered',
    icon: CheckCircle,
    className: 'bg-success/10 text-success border-success/20',
  },
  invoiced: {
    label: 'Invoiced',
    icon: FileText,
    className: 'bg-primary/10 text-primary border-primary/20',
  },
  cancelled: {
    label: 'Cancelled',
    icon: XCircle,
    className: 'bg-destructive/10 text-destructive border-destructive/20',
  },
};

export function LRStatusBadge({
  deliveryStatus,
  isCancelled = false,
  isInvoiced = false,
  isInManifest = false,
  className,
}: LRStatusBadgeProps) {
  const status = getLRLifecycleStatus(deliveryStatus, isCancelled, isInvoiced, isInManifest);
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border',
        config.className,
        className
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}

// Simple status badge for delivery views
export function DeliveryStatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; icon: React.ElementType; className: string }> = {
    pending: {
      label: 'Pending',
      icon: Clock,
      className: 'bg-warning/10 text-warning border-warning/20',
    },
    delivered: {
      label: 'Delivered',
      icon: CheckCircle,
      className: 'bg-success/10 text-success border-success/20',
    },
    partial: {
      label: 'Partial',
      icon: Truck,
      className: 'bg-warning/10 text-warning border-warning/20',
    },
    not_delivered: {
      label: 'Not Delivered',
      icon: XCircle,
      className: 'bg-destructive/10 text-destructive border-destructive/20',
    },
  };

  const statusInfo = config[status] || config.pending;
  const Icon = statusInfo.icon;

  return (
    <Badge
      variant="outline"
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium border',
        statusInfo.className
      )}
    >
      <Icon className="h-3 w-3" />
      {statusInfo.label}
    </Badge>
  );
}
