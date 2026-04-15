import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, X } from 'lucide-react';
import { LRPrintView } from './LRPrintView';
import { LRBackView } from './LRBackView';
import { SkyTransportLRPrintView } from './SkyTransportLRPrintView';
import { SkyCorporationLRPrintView } from './SkyCorporationLRPrintView';

interface LRPrintData {
  lr_number: string;
  lr_date: string;
  lr_type: string;
  consignor: {
    name: string;
    code: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    gst_no?: string;
    mobile?: string;
  } | null;
  consignee: {
    name: string;
    code: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    gst_no?: string;
    mobile?: string;
  } | null;
  items: {
    sr_no: number;
    material_description?: string;
    quantity: number;
    weight: number;
    rate: number;
    amount: number;
  }[];
  total_packages: number;
  total_weight: number;
  total_amount: number;
  other_charges_type?: string;
  other_charges?: number;
  invoice_no?: string;
  invoice_date?: string;
  invoice_amount?: number;
  eway_bill_no?: string;
  remarks?: string;
  destination?: string;
  vehicle_number?: string;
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
    bank_name?: string;
    bank_account_no?: string;
    bank_ifsc?: string;
    bank_branch?: string;
    upi_id?: string;
    upi_qr_path?: string;
  };
}

interface LRPrintDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: LRPrintData | null;
  podToken?: string;
}

type PrintFormat = 'default' | 'sky-transport' | 'sky-corporation';

const detectPrintFormat = (companyName: string): PrintFormat => {
  const lower = companyName.toLowerCase();
  // Sky Corporation gets its own format (check first, more specific)
  if (lower.includes('sky corporation')) return 'sky-corporation';
  // Sky Transport keeps existing format
  if (lower.includes('sky transport')) return 'sky-transport';
  return 'default';
};

export function LRPrintDialog({ open, onOpenChange, data, podToken }: LRPrintDialogProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const format = data ? detectPrintFormat(data.company.name) : 'default';
  const useTwoCopyLayout = format !== 'default';

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: data ? `LR-${data.lr_number}` : 'LR',
    pageStyle: useTwoCopyLayout
      ? `
        @page {
          size: A4 portrait;
          margin: 1.27mm;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `
      : `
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

  if (!data) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[250mm] max-h-[90vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Print LR - {data.lr_number}</span>
            <div className="flex gap-2">
              <Button onClick={() => handlePrint()} size="sm" className="gap-2">
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <div className="border rounded-lg overflow-auto bg-gray-50 p-4">
          <div ref={printRef}>
            {format === 'sky-corporation' ? (
              <>
                <div className="mx-auto shadow-lg mb-2 print:mb-0 print:shadow-none">
                  <SkyCorporationLRPrintView data={data} copyType="Original Copy" podToken={podToken} />
                </div>
                <div className="mx-auto shadow-lg print:shadow-none">
                  <SkyCorporationLRPrintView data={data} copyType="Duplicate Copy" podToken={podToken} />
                </div>
              </>
            ) : format === 'sky-transport' ? (
              <>
                <div className="mx-auto shadow-lg mb-2 print:mb-0 print:shadow-none">
                  <SkyTransportLRPrintView data={data} copyType="Original Copy" podToken={podToken} />
                </div>
                <div className="mx-auto shadow-lg print:shadow-none">
                  <SkyTransportLRPrintView data={data} copyType="Duplicate Copy" podToken={podToken} />
                </div>
              </>
            ) : (
              <>
                <div className="mx-auto shadow-lg mb-2 print:mb-0 print:shadow-none">
                  <LRPrintView data={data} copyType="Driver Copy" podToken={podToken} />
                </div>
                <div className="mx-auto shadow-lg mb-2 print:mb-0 print:shadow-none">
                  <LRPrintView data={data} copyType="Consignee Copy" podToken={podToken} />
                </div>
                <div className="mx-auto shadow-lg print:shadow-none">
                  <LRPrintView data={data} copyType="Acknowledgement Copy" podToken={podToken} />
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
