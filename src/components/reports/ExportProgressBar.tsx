import React from 'react';
import { Progress } from '@/components/ui/progress';
import { Loader2 } from 'lucide-react';

interface ExportProgressBarProps {
  isExporting: boolean;
  progress: number;
  recordsFetched: number;
  totalRecords?: number;
}

export function ExportProgressBar({ isExporting, progress, recordsFetched, totalRecords }: ExportProgressBarProps) {
  if (!isExporting) return null;

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Downloading report…</span>
        <span className="ml-auto text-muted-foreground">
          {recordsFetched.toLocaleString()}
          {totalRecords ? ` / ${totalRecords.toLocaleString()}` : ''} records
        </span>
      </div>
      <Progress value={progress} className="h-2" />
      <p className="text-xs text-muted-foreground text-right">{Math.round(progress)}%</p>
    </div>
  );
}
