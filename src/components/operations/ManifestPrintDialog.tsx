import React, { useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, X } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { ManifestPrintView } from './ManifestPrintView';

interface ManifestPrintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: any;
}

export function ManifestPrintDialog({ open, onOpenChange, data }: ManifestPrintDialogProps) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: data ? `Manifest_${data.manifest_number}` : 'Manifest',
  });

  if (!data) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[900px] max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Manifest Preview - {data.manifest_number}</DialogTitle>
            <div className="flex items-center gap-2">
              <Button onClick={() => handlePrint()} className="gap-2">
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="overflow-auto border rounded-lg bg-gray-100 p-4">
          <div className="mx-auto shadow-lg">
            <ManifestPrintView ref={printRef} data={data} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
