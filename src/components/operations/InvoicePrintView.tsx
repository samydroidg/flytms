import React, { forwardRef } from 'react';
import { format, parseISO } from 'date-fns';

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
  items: {
    sr_no: number;
    lr_number: string;
    lr_date: string;
    to_town: string;
    quantity: number;
    package_type: string;
    weight: number;
    rate: number;
    amount: number;
  }[];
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
  currentPage?: number;
  totalPages?: number;
  isLastPage?: boolean;
}

interface InvoicePrintViewProps {
  data: InvoicePrintData;
}

// Generate company initials
const getCompanyInitials = (name: string): string => {
  if (!name) return '';
  const words = name.split(/\s+/).filter(word => 
    !['pvt', 'ltd', 'private', 'limited', 'co', 'company', 'inc', 'llp', 'llc', '&', 'and'].includes(word.toLowerCase())
  );
  if (words.length === 1) {
    return words[0].substring(0, 3).toUpperCase();
  }
  return words.map(word => word[0]).join('').toUpperCase().substring(0, 4);
};

// Generate unique logo style based on company name
const getLogoStyle = (companyName: string) => {
  let hash = 0;
  for (let i = 0; i < companyName.length; i++) {
    const char = companyName.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  const absHash = Math.abs(hash);

  const colorPalettes = [
    { from: '#dc2626', to: '#991b1b', text: '#dc2626', accent: '#ef4444' },
    { from: '#2563eb', to: '#1d4ed8', text: '#2563eb', accent: '#3b82f6' },
    { from: '#16a34a', to: '#15803d', text: '#16a34a', accent: '#22c55e' },
    { from: '#9333ea', to: '#7e22ce', text: '#9333ea', accent: '#a855f7' },
    { from: '#ea580c', to: '#c2410c', text: '#ea580c', accent: '#f97316' },
    { from: '#0891b2', to: '#0e7490', text: '#0891b2', accent: '#06b6d4' },
    { from: '#4f46e5', to: '#4338ca', text: '#4f46e5', accent: '#6366f1' },
    { from: '#be185d', to: '#9d174d', text: '#be185d', accent: '#ec4899' },
    { from: '#854d0e', to: '#713f12', text: '#854d0e', accent: '#ca8a04' },
    { from: '#0d9488', to: '#0f766e', text: '#0d9488', accent: '#14b8a6' },
  ];

  const shapes = ['rounded-lg', 'rounded-full', 'rounded-none', 'rounded-xl'];

  const palette = colorPalettes[absHash % colorPalettes.length];
  const shape = shapes[(absHash >> 4) % shapes.length];
  const gradientAngle = ((absHash >> 22) % 4) * 45;

  return { palette, shape, gradientAngle };
};

// Format date
const formatDate = (dateStr: string): string => {
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split('-').map(Number);
      return `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`;
    }
    const date = parseISO(dateStr);
    return format(date, 'dd-MM-yyyy');
  } catch {
    return dateStr;
  }
};

// Convert number to words
const numberToWords = (num: number): string => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (num === 0) return 'Zero';
  if (num < 0) return 'Minus ' + numberToWords(-num);

  let words = '';

  // Handle Crores (10,000,000)
  if (Math.floor(num / 10000000) > 0) {
    words += numberToWords(Math.floor(num / 10000000)) + ' Crore ';
    num %= 10000000;
  }

  // Handle Lakhs (100,000)
  if (Math.floor(num / 100000) > 0) {
    words += numberToWords(Math.floor(num / 100000)) + ' Lakh ';
    num %= 100000;
  }

  // Handle Thousands
  if (Math.floor(num / 1000) > 0) {
    words += numberToWords(Math.floor(num / 1000)) + ' Thousand ';
    num %= 1000;
  }

  // Handle Hundreds
  if (Math.floor(num / 100) > 0) {
    words += numberToWords(Math.floor(num / 100)) + ' Hundred ';
    num %= 100;
  }

  if (num > 0) {
    if (num < 20) {
      words += ones[num];
    } else {
      words += tens[Math.floor(num / 10)];
      if (num % 10 > 0) {
        words += ' ' + ones[num % 10];
      }
    }
  }

  return words.trim();
};

// Helper to format all mobile numbers
const formatAllMobiles = (mobile?: string, mobile_2?: string, mobile_3?: string): string => {
  return [mobile, mobile_2, mobile_3].filter(Boolean).join(', ') || '-';
};

export const InvoicePrintView = forwardRef<HTMLDivElement, InvoicePrintViewProps>(({ data }, ref) => {
  const companyInitials = getCompanyInitials(data.company.name);
  const logoStyle = getLogoStyle(data.company.name);

  const companyAddress = [
    data.company.address_line_1,
    data.company.address_line_2,
    data.company.address_line_3,
    data.company.city,
    data.company.state,
    data.company.pincode,
  ].filter(Boolean).join(', ');

  const billToAddress = [
    data.consignor?.address,
    data.consignor?.city,
    data.consignor?.state,
    data.consignor?.pincode,
  ].filter(Boolean).join(', ');

  const amountInWords = numberToWords(Math.floor(data.total_amount)) + ' Rupees Only';

  // Calculate totals
  const totalQty = data.items.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const totalWeight = data.items.reduce((sum, item) => sum + (item.weight || 0), 0);

  // Consignor contact info
  const consignorMobiles = formatAllMobiles(
    data.consignor?.mobile,
    data.consignor?.mobile_2,
    data.consignor?.mobile_3
  );

  // Company contact info
  const companyMobiles = formatAllMobiles(
    data.company.mobile,
    data.company.mobile_2,
    data.company.mobile_3
  );

  return (
    <div
      ref={ref}
      className="bg-white text-black font-sans"
      style={{
        width: '210mm',
        minHeight: '297mm',
        padding: '10mm',
        fontSize: '11px',
        lineHeight: '1.4',
        position: 'relative',
      }}
    >
      {/* GST Tax Invoice Header */}
      <div className="text-center border-2 border-black py-1 mb-2">
        <span className="font-bold text-base">TAX INVOICE</span>
      </div>

      {/* Header Section */}
      <div className="border-2 border-black border-t-0 mb-4">
        <div className="flex items-center p-3 border-b border-black">
          {/* Logo */}
          <div className="w-20 flex items-center justify-center mr-4">
            <div 
              className="relative flex items-center justify-center"
              style={{ width: '60px', height: '60px' }}
            >
              <div 
                className={`absolute inset-0 ${logoStyle.shape}`}
                style={{ 
                  background: `linear-gradient(${logoStyle.gradientAngle}deg, ${logoStyle.palette.from}, ${logoStyle.palette.to})`,
                  boxShadow: '2px 2px 4px rgba(0,0,0,0.3)',
                }}
              />
              <div 
                className={`absolute bg-white ${logoStyle.shape === 'rounded-full' ? 'rounded-full' : logoStyle.shape === 'rounded-none' ? 'rounded-none' : 'rounded-md'}`}
                style={{ inset: '4px' }}
              />
              <span 
                className="relative font-black z-10"
                style={{
                  fontSize: companyInitials.length > 3 ? '18px' : '22px',
                  letterSpacing: '-1px',
                  color: logoStyle.palette.text,
                }}
              >
                {companyInitials}
              </span>
            </div>
          </div>

          {/* Company Info */}
          <div className="flex-1 text-center">
            <h1 
              className="font-black text-xl mb-1"
              style={{ color: logoStyle.palette.text, letterSpacing: '0.5px' }}
            >
              {data.company.name}
            </h1>
            <p className="text-[10px] text-gray-600 mb-1">FLEET OWNER & TRANSPORT CONTRACTOR</p>
            <p className="text-[10px]">{companyAddress}</p>
            <p className="text-[10px]">
              Tel: {companyMobiles} | Email: {data.company.email || '-'}
            </p>
            {data.company.gst_no && (
              <p className="text-[11px] font-bold mt-1">GSTIN: {data.company.gst_no}</p>
            )}
          </div>
        </div>
      </div>

      {/* Bill To & Invoice Info Section - GST Format */}
      <div className="flex border-2 border-black mb-4">
        {/* Bill To */}
        <div className="flex-1 p-3 border-r border-black">
          <div className="font-bold text-sm mb-2 pb-1 border-b border-gray-300" style={{ color: logoStyle.palette.text }}>
            Bill To (Consignor)
          </div>
          <div className="font-semibold text-base mb-1 font-hindi">{data.consignor?.name || '-'}
          </div>
          <div className="font-semibold text-base mb-1">{data.consignor?.name || '-'}</div>
          
          {/* Full address */}
          <div className="text-[10px] mb-2">{billToAddress || '-'}</div>
          
          {/* GST Number - Prominent */}
          {data.consignor?.gst_no && (
            <div className="text-[11px] mb-1 font-semibold bg-gray-100 px-2 py-1 inline-block rounded">
              <span className="text-gray-600">GSTIN:</span> {data.consignor.gst_no}
            </div>
          )}
          
          {/* Contact Details in a grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2 text-[10px]">
            <div>
              <span className="font-semibold text-gray-600">Contact:</span> {data.consignor?.contact_name || '-'}
            </div>
            <div>
              <span className="font-semibold text-gray-600">Mobile:</span> {consignorMobiles}
            </div>
            {data.consignor?.email && (
              <div className="col-span-2">
                <span className="font-semibold text-gray-600">Email:</span> {data.consignor.email}
              </div>
            )}
          </div>
        </div>

        {/* Invoice Details - Right Side */}
        <div className="w-52 p-3">
          <div className="space-y-2">
            <div className="flex justify-between border-b border-gray-200 pb-1">
              <span className="font-bold text-[11px]">Invoice No.:</span>
              <span className="font-bold text-[12px]" style={{ color: logoStyle.palette.text }}>
                {data.invoice_number}
              </span>
            </div>
            <div className="flex justify-between border-b border-gray-200 pb-1">
              <span className="font-bold text-[11px]">Date:</span>
              <span className="text-[11px]">{formatDate(data.invoice_date)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-[11px]">State:</span>
              <span className="text-[11px]">{data.consignor?.state || '-'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="border-2 border-black mb-4">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-black px-2 py-2 text-center font-bold w-10">Sr.</th>
              <th className="border border-black px-2 py-2 text-center font-bold w-24">Date</th>
              <th className="border border-black px-2 py-2 text-center font-bold w-28">LR No.</th>
              <th className="border border-black px-2 py-2 text-left font-bold">Destination</th>
              <th className="border border-black px-2 py-2 text-center font-bold w-14">Qty</th>
              <th className="border border-black px-2 py-2 text-center font-bold w-16">Pkg Type</th>
              <th className="border border-black px-2 py-2 text-center font-bold w-16">Weight</th>
              <th className="border border-black px-2 py-2 text-right font-bold w-16">Rate</th>
              <th className="border border-black px-2 py-2 text-right font-bold w-24">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, index) => (
              <tr key={index}>
                <td className="border border-black px-2 py-1.5 text-center">{item.sr_no}</td>
                <td className="border border-black px-2 py-1.5 text-center">{formatDate(item.lr_date)}</td>
                <td className="border border-black px-2 py-1.5 text-center font-medium">{item.lr_number}</td>
                <td className="border border-black px-2 py-1.5 font-hindi">{item.to_town}</td>
                <td className="border border-black px-2 py-1.5 text-center">{item.quantity}</td>
                <td className="border border-black px-2 py-1.5 text-center">{item.package_type || 'Box'}</td>
                <td className="border border-black px-2 py-1.5 text-center">{item.weight.toFixed(1)}</td>
                <td className="border border-black px-2 py-1.5 text-right">{item.rate.toFixed(2)}</td>
                <td className="border border-black px-2 py-1.5 text-right font-medium">
                  {item.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
            {/* Totals Row - only on last page */}
            {data.isLastPage !== false && (
            <tr className="bg-gray-100 font-bold">
              <td className="border border-black px-2 py-2 text-center" colSpan={5}>
                Total ({data.total_lrs} LRs)
              </td>
              <td className="border border-black px-2 py-2 text-center">-</td>
              <td className="border border-black px-2 py-2 text-center">{totalWeight.toFixed(1)}</td>
              <td className="border border-black px-2 py-2 text-right">-</td>
              <td className="border border-black px-2 py-2 text-right text-base" style={{ color: logoStyle.palette.text }}>
                ₹{data.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </td>
            </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Amount in Words, Terms, Footer - only on last page */}
      {data.isLastPage !== false && (
        <>
          {/* Amount in Words */}
          <div className="border-2 border-black p-3 mb-4">
            <span className="font-bold">Amount in Words: </span>
            <span className="italic">{amountInWords}</span>
          </div>

          {/* Bank Details & Terms Section */}
          <div className="flex border-2 border-black mb-4">
            <div className="flex-1 p-3 border-r border-black text-[9px]">
              <div className="font-bold mb-1">Terms & Conditions:</div>
              <ol className="list-decimal list-inside space-y-0.5 text-gray-700">
                <li>Payment due within 30 days of invoice date</li>
                <li>Interest @ 18% p.a. on delayed payments</li>
                <li>Subject to Indore Jurisdiction only</li>
                <li>E. & O.E.</li>
              </ol>
            </div>
            <div className="w-48 p-3 text-[9px]">
              <div className="font-bold mb-1">Payment Details:</div>
              <p className="text-gray-600">As per agreement</p>
            </div>
          </div>

          {/* Footer Section */}
          <div className="flex justify-between mt-6">
            <div className="text-[10px] text-gray-600">
              <p className="font-semibold">Declaration:</p>
              <p>We declare that this invoice shows the actual price of the services described and that all particulars are true and correct.</p>
            </div>
            <div className="text-right">
              <p className="font-bold mb-10" style={{ color: logoStyle.palette.text }}>
                For {data.company.name}
              </p>
              <p className="border-t border-black pt-1 text-[10px]">Authorized Signatory</p>
            </div>
          </div>
        </>
      )}

      {/* Page Number - only show if multiple pages */}
      {data.totalPages && data.totalPages > 1 && (
        <div 
          className="absolute bottom-6 right-10 text-[10px] text-gray-600"
        >
          Page {data.currentPage} of {data.totalPages}
        </div>
      )}
    </div>
  );
});

InvoicePrintView.displayName = 'InvoicePrintView';
