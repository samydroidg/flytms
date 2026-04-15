import React, { useRef, useMemo, useState, useCallback } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Printer, X, Pencil, Eye } from 'lucide-react';
import { InvoicePrintView } from './InvoicePrintView';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface InvoiceItem {
  sr_no: number;
  lr_number: string;
  lr_date: string;
  to_town: string;
  quantity: number;
  package_type: string;
  weight: number;
  rate: number;
  amount: number;
}

interface InvoicePrintData {
  invoice_number: string;
  invoice_date: string;
  consignor: {
    name: string;
    code: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    gst_no?: string;
    mobile?: string;
    mobile_2?: string;
    mobile_3?: string;
    email?: string;
    contact_name?: string;
    contact_name_2?: string;
    contact_name_3?: string;
  } | null;
  items: InvoiceItem[];
  total_lrs: number;
  total_amount: number;
  company: {
    name: string;
    address_line_1?: string;
    address_line_2?: string;
    address_line_3?: string;
    city?: string;
    state?: string;
    pincode?: string;
    gst_no?: string;
    cin_no?: string;
    mobile?: string;
    mobile_2?: string;
    mobile_3?: string;
    email?: string;
  };
}

interface InvoicePrintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: InvoicePrintData | null;
}

const ITEMS_PER_PAGE = 20;

export function InvoicePrintDialog({ open, onOpenChange, data }: InvoicePrintDialogProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [editedRates, setEditedRates] = useState<Record<number, number>>({});
  const [activeTab, setActiveTab] = useState<string>('preview');

  // Reset edited rates when dialog opens with new data
  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (!newOpen) {
      setEditedRates({});
      setActiveTab('preview');
    }
    onOpenChange(newOpen);
  }, [onOpenChange]);

  // Compute items with edited rates applied
  const effectiveItems = useMemo(() => {
    if (!data) return [];
    return data.items.map((item, idx) => {
      const editedRate = editedRates[idx];
      if (editedRate !== undefined && editedRate !== item.rate) {
        const pkgType = (item.package_type || 'Box').toLowerCase().trim();
        let newAmount: number;
        if (pkgType === 'bag' || pkgType === 'bags' || pkgType === 'box' || pkgType === 'boxes') {
          newAmount = item.quantity * editedRate;
        } else {
          newAmount = item.weight * editedRate;
        }
        return { ...item, rate: editedRate, amount: newAmount };
      }
      return item;
    });
  }, [data, editedRates]);

  const effectiveTotalAmount = useMemo(() => {
    return effectiveItems.reduce((sum, item) => sum + item.amount, 0);
  }, [effectiveItems]);

  const effectiveData = useMemo(() => {
    if (!data) return null;
    return { ...data, items: effectiveItems, total_amount: effectiveTotalAmount };
  }, [data, effectiveItems, effectiveTotalAmount]);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: data ? `Invoice-${data.invoice_number}` : 'Invoice',
    pageStyle: `
      @page {
        size: A4 portrait;
        margin: 5mm;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    `,
  });

  // Split items into pages if more than ITEMS_PER_PAGE
  const pages = useMemo(() => {
    if (!effectiveData) return [];
    
    const totalPages = Math.ceil(effectiveData.items.length / ITEMS_PER_PAGE);
    const pageArray = [];
    
    for (let i = 0; i < totalPages; i++) {
      const startIdx = i * ITEMS_PER_PAGE;
      const endIdx = startIdx + ITEMS_PER_PAGE;
      const pageItems = effectiveData.items.slice(startIdx, endIdx);
      
      const itemsWithSrNo = pageItems.map((item, idx) => ({
        ...item,
        sr_no: startIdx + idx + 1,
      }));
      
      pageArray.push({
        ...effectiveData,
        items: itemsWithSrNo,
        currentPage: i + 1,
        totalPages,
        isLastPage: i === totalPages - 1,
      });
    }
    
    return pageArray;
  }, [effectiveData]);

  if (!data) return null;

  const hasEdits = Object.keys(editedRates).length > 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[230mm] max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Invoice - {data.invoice_number}</span>
            <div className="flex gap-2">
              {hasEdits && (
                <Button variant="outline" size="sm" onClick={() => setEditedRates({})}>
                  Reset Rates
                </Button>
              )}
              <Button onClick={() => handlePrint()} size="sm" className="gap-2">
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <Button variant="ghost" size="icon" onClick={() => handleOpenChange(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-2">
            <TabsTrigger value="preview" className="gap-1">
              <Eye className="h-3.5 w-3.5" />
              Print Preview
            </TabsTrigger>
            <TabsTrigger value="edit" className="gap-1">
              <Pencil className="h-3.5 w-3.5" />
              Edit Rates
            </TabsTrigger>
          </TabsList>

          <TabsContent value="edit" className="mt-0">
            <div className="border rounded-lg overflow-auto max-h-[65vh]">
              <Table>
                <TableHeader className="sticky top-0 bg-background z-10">
                  <TableRow>
                    <TableHead className="w-10">Sr.</TableHead>
                    <TableHead>LR No.</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Destination</TableHead>
                    <TableHead>Pkg Type</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Weight</TableHead>
                    <TableHead className="text-right w-28">Rate</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {effectiveItems.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{idx + 1}</TableCell>
                      <TableCell className="font-medium">{item.lr_number}</TableCell>
                      <TableCell>{item.lr_date}</TableCell>
                      <TableCell>{item.to_town}</TableCell>
                      <TableCell>{item.package_type || 'Box'}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">{item.weight}</TableCell>
                      <TableCell className="text-right">
                        <Input
                          type="number"
                          value={editedRates[idx] !== undefined ? editedRates[idx] : item.rate}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setEditedRates(prev => ({ ...prev, [idx]: val }));
                          }}
                          className="w-24 h-7 text-right text-sm ml-auto"
                          step="0.01"
                          min="0"
                        />
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ₹{item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted font-bold">
                    <TableCell colSpan={8} className="text-right">Total:</TableCell>
                    <TableCell className="text-right">
                      ₹{effectiveTotalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Edit rates here — changes apply to print only and do NOT update the Rate Master.
            </p>
          </TabsContent>

          <TabsContent value="preview" className="mt-0">
            <div className="border rounded-lg overflow-auto bg-muted/30 p-4">
              <div ref={printRef}>
                {pages.map((pageData, index) => (
                  <div 
                    key={index} 
                    className="mx-auto shadow-lg mb-4 print:mb-0 print:shadow-none"
                    style={{ pageBreakAfter: index < pages.length - 1 ? 'always' : 'auto' }}
                  >
                    <InvoicePrintView data={pageData} />
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
