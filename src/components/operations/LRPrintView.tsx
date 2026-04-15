import React, { forwardRef } from 'react';
import { format, parseISO } from 'date-fns';
import { QRCodeSVG } from 'qrcode.react';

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
    id?: string;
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

// Generate UPI payment URL with amount - manual construction to avoid encoding issues
const generateUPIUrl = (upiId: string, name: string, amount: number): string => {
  const cleanName = name.substring(0, 50).replace(/[&=?#]/g, '');
  return `upi://pay?pa=${upiId}&pn=${cleanName}&am=${amount.toFixed(2)}&cu=INR`;
};

interface LRPrintViewProps {
  data: LRPrintData;
  copyType?: 'Driver Copy' | 'Consignee Copy' | 'Acknowledgement Copy';
  podUploadBaseUrl?: string;
  podToken?: string;
}

// Generate company initials/short form from company name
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
  const rotations = [0, 3, -3, 6, -6, 12, -12];
  const borderStyles = ['solid', 'double', 'dashed'];

  const palette = colorPalettes[absHash % colorPalettes.length];
  const shape = shapes[(absHash >> 4) % shapes.length];
  const rotation = rotations[(absHash >> 8) % rotations.length];
  const borderStyle = borderStyles[(absHash >> 12) % borderStyles.length];
  
  const hasSpeedLines = (absHash >> 16) % 3 !== 0;
  const hasDots = (absHash >> 18) % 4 === 0;
  const hasCornerAccent = (absHash >> 20) % 3 === 0;
  const gradientAngle = ((absHash >> 22) % 4) * 45;

  return {
    palette,
    shape,
    rotation,
    borderStyle,
    hasSpeedLines,
    hasDots,
    hasCornerAccent,
    gradientAngle,
  };
};

// Format date correctly - handle both ISO string and date object
const formatLRDate = (dateStr: string): string => {
  try {
    // If it's already in YYYY-MM-DD format, parse directly
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split('-').map(Number);
      return `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`;
    }
    // Otherwise try to parse as ISO
    const date = parseISO(dateStr);
    return format(date, 'dd-MM-yyyy');
  } catch {
    return dateStr;
  }
};

export const LRPrintView = forwardRef<HTMLDivElement, LRPrintViewProps>(
  ({ data, copyType = 'Driver Copy', podUploadBaseUrl = 'https://flytms.lovable.app', podToken }, ref) => {
    const lrTypeLabels: Record<string, string> = {
      to_pay: 'TO PAY',
      paid: 'PAID',
      tbb: 'TBB',
    };

    const companyInitials = getCompanyInitials(data.company.name);
    const logoStyle = getLogoStyle(data.company.name);

    const companyAddress = [
      data.company.address_line_1,
      data.company.address_line_2,
      data.company.city,
      data.company.pincode,
    ].filter(Boolean).join(', ');

    // Merge all product descriptions into one
    const mergedDescription = data.items
      .filter(item => item.material_description)
      .map(item => item.material_description)
      .join(', ');

    // Show amount only for to_pay, otherwise show lr_type label
    const showAmount = data.lr_type === 'to_pay';
    const lrTypeLabel = lrTypeLabels[data.lr_type] || data.lr_type.toUpperCase();

    // Calculate grand total (freight + other charges) for payment
    const grandTotal = (data.total_amount || 0) + (data.other_charges || 0);
    
    // Generate dynamic UPI URL with grand total for to_pay LRs
    const upiPaymentUrl = data.company.upi_id && showAmount && grandTotal > 0
      ? generateUPIUrl(data.company.upi_id, data.company.name, grandTotal)
      : null;

    // Generate POD upload URL
    const podUploadUrl = podToken 
      ? `${podUploadBaseUrl}/pod-upload?lr=${encodeURIComponent(data.lr_number)}&token=${encodeURIComponent(podToken)}`
      : `${podUploadBaseUrl}/pod-upload?lr=${encodeURIComponent(data.lr_number)}`;

    return (
      <div
        ref={ref}
        className="bg-white text-black font-sans"
        style={{
          width: '210mm',
          minHeight: '92mm',
          fontSize: '9px',
          lineHeight: '1.15',
          padding: '1mm',
        }}
      >
        {/* Outer Border */}
        <div className="border-2 border-black h-full">
          {/* Header Section with Logo - Compact */}
          <div className="border-b-2 border-black">
            {/* Top Info Row */}
            <div className="flex text-[7px] border-b border-black">
              <div className="flex-1 px-1 py-0.5 italic">Subject to Indore Jurisdiction</div>
              <div className="px-2 py-0.5 font-bold text-[8px]">|| श्री गणेशाय नमः ||</div>
              <div className="w-28 px-1 py-0.5 border-l border-black text-center font-bold bg-gray-100 text-[8px]">{copyType}</div>
            </div>
            
            {/* Main Header with Logo */}
            <div className="flex">
              {/* Logo Section - Compact */}
              <div className="w-12 border-r border-black flex items-center justify-center p-0.5">
                <div 
                  className="relative flex items-center justify-center"
                  style={{ width: '32px', height: '32px' }}
                >
                  <div 
                    className={`absolute inset-0 ${logoStyle.shape}`}
                    style={{ 
                      background: `linear-gradient(${logoStyle.gradientAngle}deg, ${logoStyle.palette.from}, ${logoStyle.palette.to})`,
                      boxShadow: '1px 1px 3px rgba(0,0,0,0.3)',
                      transform: `rotate(${logoStyle.rotation}deg)`,
                    }}
                  />
                  <div 
                    className={`absolute bg-white ${logoStyle.shape === 'rounded-full' ? 'rounded-full' : logoStyle.shape === 'rounded-none' ? 'rounded-none' : 'rounded-md'}`}
                    style={{ inset: '2px', transform: `rotate(${logoStyle.rotation}deg)` }}
                  />
                  <span 
                    className="relative font-black z-10"
                    style={{
                      fontSize: companyInitials.length > 3 ? '10px' : '12px',
                      letterSpacing: '-0.5px',
                      color: logoStyle.palette.text,
                    }}
                  >
                    {companyInitials}
                  </span>
                </div>
              </div>

              {/* Company Details - Larger fonts to fill space */}
              <div className="flex-1 text-center py-1 px-1 border-r border-black">
                <h1 className="font-black" style={{ fontSize: '18px', letterSpacing: '1px', color: logoStyle.palette.text }}>
                  {data.company.name}
                </h1>
                <p className="text-[8px] font-bold text-gray-600">FLEET OWNER & TRANSPORT CONTRACTOR</p>
                <p className="text-[8px] leading-tight">{companyAddress}</p>
                {data.company.gst_no && (
                  <p className="text-[8px] font-bold">GSTIN: {data.company.gst_no}</p>
                )}
                <p className="text-[8px]">
                  Ph: {[data.company.mobile, data.company.mobile_2, data.company.mobile_3].filter(Boolean).join(', ') || '-'}
                </p>
              </div>

              {/* Right Info Section */}
              <div className="w-28">
                <div className="flex border-b border-black text-[7px]">
                  <div className="w-12 bg-gray-100 px-1 py-0.5 border-r border-black font-bold">GST</div>
                  <div className="flex-1 px-1 py-0.5 text-[6px]">{data.company.gst_no || '-'}</div>
                </div>
                <div className="flex border-b border-black text-[9px]">
                  <div className="w-12 bg-gray-100 px-1 py-0.5 border-r border-black font-bold">Date</div>
                  <div className="flex-1 px-1 py-0.5">{formatLRDate(data.lr_date)}</div>
                </div>
                <div className="flex border-b border-black text-[9px]">
                  <div className="w-12 bg-gray-100 px-1 py-0.5 border-r border-black font-bold">LR No.</div>
                  <div className="flex-1 px-1 py-0.5 font-bold" style={{ color: logoStyle.palette.text }}>{data.lr_number}</div>
                </div>
              <div className="flex text-[9px]">
                  <div className="w-12 bg-gray-100 px-1 py-0.5 border-r border-black font-bold text-[9px] font-hindi">{data.consignor?.city || '-'}</div>
                  <div className="flex-1 px-1 py-0.5 font-bold text-[9px] font-hindi">→ {data.consignee?.city || '-'}</div>
                </div>
                {data.destination && (
                  <div className="flex text-[8px] border-t border-black">
                    <div className="w-12 bg-gray-100 px-1 py-0.5 border-r border-black font-bold">Dest.</div>
                    <div className="flex-1 px-1 py-0.5 font-hindi font-bold">{data.destination}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Consignor & Consignee Section - Increased font */}
          <div className="flex border-b border-black">
            {/* Left side - Consignor/Consignee */}
            <div className="flex-1 border-r border-black">
              {/* Consignor Row */}
              <div className="flex border-b border-black text-[9px]">
                <div className="w-16 bg-gray-100 px-1 py-0.5 border-r border-black font-bold text-[10px]">Consignor</div>
                <div className="flex-1 px-1 py-0.5">
                  <div className="font-bold text-[10px] font-hindi">{data.consignor?.name || '-'}</div>
                  {data.consignor?.address && (
                    <div className="text-[9px]">{data.consignor.address}, <span className="font-hindi">{data.consignor.city}</span> {data.consignor.pincode}</div>
                  )}
                </div>
                <div className="w-32 px-1 py-0.5 border-l border-black text-[9px]">
                  {data.consignor?.gst_no && <div><span className="font-bold">GST:</span> {data.consignor.gst_no}</div>}
                  {data.consignor?.mobile && <div><span className="font-bold">Ph:</span> {data.consignor.mobile}</div>}
                </div>
              </div>
              {/* Consignee Row */}
              <div className="flex text-[9px]">
                <div className="w-16 bg-gray-100 px-1 py-0.5 border-r border-black font-bold text-[10px]">Consignee</div>
                <div className="flex-1 px-1 py-0.5">
                  <div className="font-bold text-[10px] font-hindi">{data.consignee?.name || '-'}</div>
                  {data.consignee?.address && (
                    <div className="text-[9px]">{data.consignee.address}, <span className="font-hindi">{data.consignee.city}</span> {data.consignee.pincode}</div>
                  )}
                </div>
                <div className="w-32 px-1 py-0.5 border-l border-black text-[9px]">
                  {data.consignee?.gst_no && <div><span className="font-bold">GST:</span> {data.consignee.gst_no}</div>}
                  {data.consignee?.mobile && <div><span className="font-bold">Ph:</span> {data.consignee.mobile}</div>}
                </div>
              </div>
            </div>

            {/* Right side - E-Way Bill */}
            <div className="w-24">
              <div className="border-b border-black text-[8px]">
                <div className="bg-gray-100 px-1 py-0.5 font-bold text-center">E-Way Bill</div>
              </div>
              <div className="px-1 py-0.5 text-[8px] text-center font-mono">{data.eway_bill_no || '-'}</div>
            </div>
          </div>

          {/* Items Section - Merged Description */}
          <div className="flex border-b border-black">
            {/* Left - Packages & Description */}
            <div className="flex-1 border-r border-black">
              <div className="flex border-b border-black bg-gray-100 text-[9px] font-bold">
                <div className="w-10 px-1 py-0.5 border-r border-black text-center">Pkgs</div>
                <div className="flex-1 px-1 py-0.5 text-center">Material Description</div>
              </div>
              <div className="flex text-[9px]" style={{ minHeight: '16px' }}>
                <div className="w-10 px-1 py-0.5 border-r border-black text-center font-bold text-[10px]">
                  {data.total_packages}
                </div>
                <div className="flex-1 px-1 py-0.5 text-[9px]">{mergedDescription || '-'}</div>
              </div>
            </div>

            {/* Middle - Weight & Rate */}
            <div className="w-24 border-r border-black">
              <div className="flex border-b border-black bg-gray-100 text-[9px] font-bold">
                <div className="w-10 px-1 py-0.5 border-r border-black text-center">Wt</div>
                <div className="flex-1 px-1 py-0.5 text-center">
                  <span className="font-bold text-[10px]" style={{ color: logoStyle.palette.text }}>{lrTypeLabel}</span>
                </div>
              </div>
              <div className="text-[8px]">
                <div className="flex border-b border-black">
                  <div className="w-10 px-1 py-0.5 border-r border-black text-center font-bold text-[9px]">{data.total_weight.toFixed(1)}</div>
                  <div className="flex-1 px-1 py-0.5 text-[9px]">Freight</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="w-10 px-1 py-0.5 border-r border-black"></div>
                  <div className="flex-1 px-1 py-0.5 text-[9px]">{data.other_charges_type || 'Other'}</div>
                </div>
                <div className="flex bg-gray-100">
                  <div className="w-10 px-1 py-0.5 border-r border-black"></div>
                  <div className="flex-1 px-1 py-0.5 font-bold text-[9px]">Total</div>
                </div>
              </div>
            </div>

            {/* Right - Amount */}
            <div className="w-16">
              <div className="border-b border-black bg-gray-100 text-[9px] font-bold px-1 py-0.5 text-center">₹</div>
              <div className="text-[9px]">
                <div className="border-b border-black px-1 py-0.5 text-right">
                  {showAmount && data.total_amount > 0 ? data.total_amount.toFixed(0) : ''}
                </div>
                <div className="border-b border-black px-1 py-0.5 text-right">
                  {showAmount && (data.other_charges || 0) > 0 ? data.other_charges?.toFixed(0) : ''}
                </div>
                <div className="bg-gray-100 px-1 py-0.5 text-center font-bold text-[10px]">
                  {showAmount ? (((data.total_amount || 0) + (data.other_charges || 0)) > 0 ? `₹${((data.total_amount || 0) + (data.other_charges || 0)).toFixed(0)}` : '') : lrTypeLabel}
                </div>
              </div>
            </div>
          </div>

          {/* Invoice & Remarks Row */}
          <div className="flex border-b border-black text-[7px]">
            <div className="w-12 bg-gray-100 px-1 py-0.5 border-r border-black font-bold">Inv.</div>
            <div className="w-20 px-1 py-0.5 border-r border-black">{data.invoice_no || '-'}</div>
            <div className="w-10 bg-gray-100 px-1 py-0.5 border-r border-black font-bold">Val.</div>
            <div className="w-16 px-1 py-0.5 border-r border-black">{data.invoice_amount ? `₹${data.invoice_amount.toLocaleString('en-IN')}` : '-'}</div>
            <div className="flex-1 px-1 py-0.5">
              <span className="font-bold">Rmks:</span> {data.remarks || '-'}
            </div>
          </div>

          {/* Vehicle Number & Disclaimer */}
          <div className="flex border-b border-black">
            {data.vehicle_number && (
              <div className="px-1 py-0.5 text-[8px] border-r border-black">
                <span className="font-bold">Vehicle No:</span> {data.vehicle_number}
              </div>
            )}
            <div className="flex-1 px-1 py-0.5 text-[7px] font-bold text-center" style={{ color: logoStyle.palette.text }}>
              माल चेक नहीं किया गया है. माल मालिक की जिम्मेदारी पर बुक किया है।
            </div>
          </div>

          {/* Payment Details Section - Bank, Signature & POD QR */}
          <div className="flex border-b border-black">
            {/* UPI QR Code - Left */}
            {data.company.upi_id && (
              <div className="w-24 border-r border-black px-1 py-0.5 flex flex-col items-center justify-center">
                {upiPaymentUrl ? (
                  <QRCodeSVG 
                    value={upiPaymentUrl} 
                    size={68}
                    level="L"
                    includeMargin={true}
                  />
                ) : (
                  <QRCodeSVG 
                    value={`upi://pay?pa=${data.company.upi_id}&pn=${encodeURIComponent(data.company.name.substring(0, 50))}&cu=INR`} 
                    size={68}
                    level="L"
                    includeMargin={true}
                  />
                )}
                {showAmount && grandTotal > 0 ? (
                  <span className="text-[8px] font-bold mt-0.5">Pay ₹{grandTotal}</span>
                ) : (
                  <span className="text-[8px] font-bold mt-0.5">Scan to Pay</span>
                )}
              </div>
            )}
            {/* Bank Details */}
            <div className="flex-1 border-r border-black px-1 py-1 text-[8px]">
              {data.company.bank_name && (
                <div className="font-bold text-[9px]">
                  Bank: {data.company.bank_name} {data.company.bank_branch && `(${data.company.bank_branch})`}
                </div>
              )}
              {data.company.bank_account_no && (
                <div className="text-[9px]">
                  <span className="font-bold">A/C:</span> {data.company.bank_account_no} 
                  {data.company.bank_ifsc && <span className="ml-2"><span className="font-bold">IFSC:</span> {data.company.bank_ifsc}</span>}
                </div>
              )}
              {data.company.upi_id && <div className="text-[9px]"><span className="font-bold">UPI:</span> {data.company.upi_id}</div>}
            </div>
            {/* Received Signature */}
            <div className="w-40 border-r border-black px-1 py-1 flex flex-col justify-between">
              <div className="text-[7px] font-bold text-center">Receiver's Signature</div>
              <div className="flex-1"></div>
              <div className="border-t border-dashed border-gray-400 mt-1 pt-0.5">
                <div className="text-[6px] text-gray-500">Name: _______________________</div>
                <div className="text-[6px] text-gray-500">Date: _______________________</div>
              </div>
            </div>
            {/* POD Upload QR */}
            <div className="w-20 px-1 py-0.5 flex flex-col items-center justify-center">
              <QRCodeSVG 
                value={podUploadUrl} 
                size={56}
                level="L"
                includeMargin={true}
              />
              <span className="text-[7px] font-bold mt-0.5 text-center leading-tight">Upload POD</span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex text-[6px]">
            <div className="flex-1 border-r border-black px-1 py-0.5 text-center">
              <span className="font-bold">GST paid by:</span> [ ] Consignor [ ] Consignee [ ] Transport [ ] Exempted
            </div>
            <div className="w-32 px-1 py-0.5 text-right font-bold text-red-700">
              For {data.company.name.split(' ').slice(0, 2).join(' ')}
            </div>
          </div>
        </div>
      </div>
    );
  }
);

LRPrintView.displayName = 'LRPrintView';
