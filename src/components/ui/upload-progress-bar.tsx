import React from 'react';
import { cn } from '@/lib/utils';

interface UploadProgressBarProps {
  current: number;
  total: number;
  className?: string;
}

export function UploadProgressBar({ current, total, className }: UploadProgressBarProps) {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
  
  // Opacity increases from 0.3 to 1.0 as progress increases
  const barOpacity = 0.3 + (percentage / 100) * 0.7;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground font-medium">
          Uploading: <span className="text-foreground font-semibold">{current}</span> / {total}
        </span>
        <span className="text-foreground font-bold text-base">{percentage}%</span>
      </div>
      <div className="relative h-6 w-full overflow-hidden rounded-md bg-muted border border-border">
        <div
          className="h-full rounded-md bg-primary transition-all duration-300 ease-out"
          style={{
            width: `${percentage}%`,
            opacity: barOpacity,
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn(
            "text-xs font-bold transition-colors duration-300",
            percentage > 50 ? "text-primary-foreground" : "text-foreground"
          )}>
            {current} of {total} records
          </span>
        </div>
      </div>
    </div>
  );
}
