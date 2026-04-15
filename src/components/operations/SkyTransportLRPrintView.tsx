import React, { forwardRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import skyTransportLogo from '@/assets/sky-transport-logo.png';

interface SkyTransportLRPrintData {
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

interface SkyTransportLRPrintViewProps {
  data: SkyTransportLRPrintData;
  copyType?: string;
  podUploadBaseUrl?: string;
  podToken?: string;
}

const formatLRDate = (dateStr: string): string => {
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split('-').map(Number);
      return `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
};

const generateUPIUrl = (upiId: string, name: string, amount: number): string => {
  const cleanName = name.substring(0, 50).replace(/[&=?#]/g, '');
  return `upi://pay?pa=${upiId}&pn=${cleanName}&am=${amount.toFixed(2)}&cu=INR`;
};

const lrTypeLabels: Record<string, string> = {
  to_pay: 'TO PAY',
  paid: 'PAID',
  tbb: 'TBB',
};

const HINDI_TERMS = `📜 नियम एवं शर्तें — माल बुकिंग प्रेषक द्वारा दिए गए विवरण अनुसार स्वीकार किया गया है। गलत जानकारी हेतु परिवहनकर्ता जिम्मेदार नहीं होगा। उचित पैकिंग प्रेषक की जिम्मेदारी है। खराब पैकिंग से हुए नुकसान हेतु कोई दावा मान्य नहीं होगा। डैमेज/शॉर्टेज की सूचना LR दिनांक से 15 दिनों के अंदर देना अनिवार्य है, उसके बाद कोई दावा स्वीकार नहीं होगा। बिना बीमा के माल पूर्णतः ग्राहक के जोखिम पर बुक किया जाता है। डिलीवरी समय अनुमानित है, देरी के लिए परिवहनकर्ता जिम्मेदार नहीं होगा। भाड़ा शर्त अनुसार देय होगा। अतिरिक्त खर्च अलग से लागू होंगे। अवैध/ज्वलनशील/प्रतिबंधित वस्तुएं बुक करना निषिद्ध है। घोषित व वास्तविक वजन में अंतर पर अतिरिक्त शुल्क लिया जाएगा। निर्धारित समय के बाद माल न उठाने पर गोदाम चार्ज लागू होगा। डिलीवरी केवल मूल LR पर ही की जाएगी। विवाद की स्थिति में मध्य प्रदेश न्यायालय क्षेत्राधिकार लागू होगा।`;

export const SkyTransportLRPrintView = forwardRef<HTMLDivElement, SkyTransportLRPrintViewProps>(
  ({ data, copyType = 'Original Copy', podUploadBaseUrl = 'https://flytms.lovable.app', podToken }, ref) => {

    const showAmount = data.lr_type !== 'tbb';
    const lrTypeLabel = lrTypeLabels[data.lr_type] || data.lr_type.toUpperCase();
    const grandTotal = (data.total_amount || 0) + (data.other_charges || 0);
    const showPaymentQR = data.lr_type !== 'tbb' && data.company.upi_id;

    const upiPaymentUrl = data.company.upi_id && grandTotal > 0
      ? generateUPIUrl(data.company.upi_id, data.company.name, grandTotal)
      : data.company.upi_id
        ? `upi://pay?pa=${data.company.upi_id}&pn=${encodeURIComponent(data.company.name.substring(0, 50))}&cu=INR`
        : null;

    const podUploadUrl = podToken
      ? `${podUploadBaseUrl}/pod-upload?lr=${encodeURIComponent(data.lr_number)}&token=${encodeURIComponent(podToken)}`
      : `${podUploadBaseUrl}/pod-upload?lr=${encodeURIComponent(data.lr_number)}`;

    const companyAddress = [
      data.company.address_line_1,
      data.company.address_line_2,
      data.company.city,
      data.company.pincode,
    ].filter(Boolean).join(', ');

    const phones = [data.company.mobile, data.company.mobile_2, data.company.mobile_3].filter(Boolean);

    const mergedDescription = data.items
      .filter(item => item.material_description)
      .map(item => item.material_description)
      .join(', ');

    // Brand colors - dark navy & teal like Sky Corporation
    const brandDark = '#1e3a5f';
    const brandAccent = '#0d9488';

    return (
      <div
        ref={ref}
        className="bg-white text-black"
        style={{
          width: '210mm',
          minHeight: '140mm',
          maxHeight: '148mm',
          fontSize: '8px',
          lineHeight: '1.2',
          padding: '2mm 3mm',
          fontFamily: "'Segoe UI', Arial, sans-serif",
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* Diagonal Watermark */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%) rotate(-35deg)',
            opacity: 0.06,
            pointerEvents: 'none',
            zIndex: 0,
            width: '120mm',
            height: '120mm',
          }}
          className="print:opacity-[0.06]"
        >
          <img
            src={skyTransportLogo}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>

        {/* === HEADER === */}
        <div className="flex border-2 border-black" style={{ borderColor: brandDark, position: 'relative', zIndex: 1 }}>
          {/* Logo */}
          <div className="flex items-center justify-center border-r border-black px-1" style={{ width: '28mm', borderColor: brandDark }}>
            <img src={skyTransportLogo} alt="Sky Transport" style={{ width: '26mm', height: 'auto', objectFit: 'contain' }} />
          </div>

          {/* Company Info */}
          <div className="flex-1 text-center py-1 px-2 border-r border-black" style={{ borderColor: brandDark }}>
            <h1 className="font-black tracking-wider" style={{ fontSize: '20px', color: brandDark, letterSpacing: '2px' }}>
              SKY TRANSPORT
            </h1>
            <p className="text-[7px] font-semibold tracking-widest" style={{ color: brandAccent }}>
              EXPRESS LANE TO YOUR DOOR STEP
            </p>
            <p className="text-[7.5px] mt-0.5">{companyAddress}</p>
            {data.company.gst_no && (
              <p className="text-[7.5px] font-bold">GSTIN: {data.company.gst_no}</p>
            )}
            <p className="text-[7px]">
              Ph: {phones.join(' | ') || '-'}
              {data.company.email && ` | ${data.company.email}`}
            </p>
          </div>

          {/* Right Panel: LR Info */}
          <div style={{ width: '42mm' }}>
            <div className="text-center font-bold text-white py-0.5 text-[8px]" style={{ background: brandDark }}>
              {copyType}
            </div>
            <div className="flex border-b border-black" style={{ borderColor: brandDark }}>
              <div className="w-12 px-1 py-0.5 font-bold text-[8px] border-r border-black" style={{ background: '#f0f4f8', borderColor: brandDark }}>Date</div>
              <div className="flex-1 px-1 py-0.5 text-[8px]">{formatLRDate(data.lr_date)}</div>
            </div>
            <div className="flex border-b border-black" style={{ borderColor: brandDark }}>
              <div className="w-12 px-1 py-0.5 font-bold text-[8px] border-r border-black" style={{ background: '#f0f4f8', borderColor: brandDark }}>LR No.</div>
              <div className="flex-1 px-1 py-0.5 font-black text-[9px]" style={{ color: brandDark }}>{data.lr_number}</div>
            </div>
            <div className="flex border-b border-black" style={{ borderColor: brandDark }}>
              <div className="w-12 px-1 py-0.5 font-bold text-[7px] border-r border-black font-hindi" style={{ background: '#f0f4f8', borderColor: brandDark }}>{data.consignor?.city || '-'}</div>
              <div className="flex-1 px-1 py-0.5 font-bold text-[7px] font-hindi">→ {data.consignee?.city || data.destination || '-'}</div>
            </div>
            <div className="text-center py-0.5">
              <span className="font-black text-[10px] tracking-wide" style={{ color: data.lr_type === 'to_pay' ? '#dc2626' : data.lr_type === 'paid' ? brandAccent : brandDark }}>
                {lrTypeLabel}
              </span>
            </div>
          </div>
        </div>

        {/* === CONSIGNOR / CONSIGNEE === */}
        <div className="flex border-l-2 border-r-2 border-b-2 border-black" style={{ borderColor: brandDark }}>
          <div className="flex-1 border-r border-black p-1 px-1.5" style={{ borderColor: brandDark }}>
            <div className="flex border-b border-gray-300 pb-1 mb-1">
              <div className="w-16 font-bold text-[9px]" style={{ color: brandDark }}>Consignor</div>
              <div className="flex-1 text-[9px]">
                <span className="font-bold font-hindi text-[10px]">{data.consignor?.name || '-'}</span>
                {data.consignor?.address && <span className="ml-1 text-[8.5px]">| {data.consignor.address}, <span className="font-hindi">{data.consignor.city}</span> {data.consignor.pincode}</span>}
              </div>
              <div className="text-[8.5px] ml-1">
                {data.consignor?.gst_no && <span className="font-bold">GST:</span>}{data.consignor?.gst_no && ` ${data.consignor.gst_no}`}
                {data.consignor?.mobile && <span className="ml-1"><span className="font-bold">Ph:</span> {data.consignor.mobile}</span>}
              </div>
            </div>
            <div className="flex">
              <div className="w-16 font-bold text-[9px]" style={{ color: brandDark }}>Consignee</div>
              <div className="flex-1 text-[9px]">
                <span className="font-bold font-hindi text-[10px]">{data.consignee?.name || '-'}</span>
                {data.consignee?.address && <span className="ml-1 text-[8.5px]">| {data.consignee.address}, <span className="font-hindi">{data.consignee.city}</span> {data.consignee.pincode}</span>}
              </div>
              <div className="text-[8.5px] ml-1">
                {data.consignee?.gst_no && <span className="font-bold">GST:</span>}{data.consignee?.gst_no && ` ${data.consignee.gst_no}`}
                {data.consignee?.mobile && <span className="ml-1"><span className="font-bold">Ph:</span> {data.consignee.mobile}</span>}
              </div>
            </div>
          </div>
          {/* E-Way Bill */}
          <div className="px-1 py-0.5 text-center" style={{ width: '26mm' }}>
            <div className="font-bold text-[8.5px]" style={{ color: brandDark }}>E-Way Bill</div>
            <div className="text-[8.5px] font-mono mt-0.5">{data.eway_bill_no || '-'}</div>
          </div>
        </div>

        {/* === ITEMS TABLE === */}
        <div className="flex border-l-2 border-r-2 border-b-2 border-black" style={{ borderColor: brandDark }}>
          {/* Left: Pkgs + Description */}
          <div className="flex-1 border-r border-black" style={{ borderColor: brandDark }}>
            <div className="flex text-[9px] font-bold" style={{ background: '#f0f4f8', color: brandDark }}>
              <div className="w-10 px-1 py-0.5 border-r border-black text-center" style={{ borderColor: brandDark }}>Pkgs</div>
              <div className="flex-1 px-1 py-0.5 text-center">Material Description</div>
            </div>
            <div className="flex text-[9.5px]" style={{ minHeight: '16px' }}>
              <div className="w-10 px-1 py-0.5 border-r border-black text-center font-bold text-[10px]" style={{ borderColor: brandDark }}>
                {data.total_packages}
              </div>
              <div className="flex-1 px-1 py-0.5">{mergedDescription || '-'}</div>
            </div>
          </div>
          {/* Middle: Weight */}
          <div className="border-r border-black" style={{ width: '16mm', borderColor: brandDark }}>
            <div className="text-[9px] font-bold text-center py-0.5" style={{ background: '#f0f4f8', color: brandDark }}>Weight</div>
            <div className="text-[10px] text-center py-0.5 font-bold">{data.total_weight.toFixed(1)}</div>
          </div>
          {/* Right: Freight breakdown */}
          <div style={{ width: '40mm' }}>
            <div className="flex text-[9px] font-bold" style={{ background: '#f0f4f8', color: brandDark }}>
              <div className="flex-1 px-1 py-0.5 border-r border-black" style={{ borderColor: brandDark }}>Charges</div>
              <div className="w-16 px-1 py-0.5 text-right">₹ Amount</div>
            </div>
            <div className="flex text-[9.5px] border-b border-gray-300">
              <div className="flex-1 px-1 py-0.5 border-r border-black" style={{ borderColor: brandDark }}>Freight</div>
              <div className="w-16 px-1 py-0.5 text-right font-bold">{showAmount && data.total_amount > 0 ? data.total_amount.toFixed(0) : ''}</div>
            </div>
            <div className="flex text-[9.5px] border-b border-gray-300">
              <div className="flex-1 px-1 py-0.5 border-r border-black" style={{ borderColor: brandDark }}>{data.other_charges_type || 'Hammali'}</div>
              <div className="w-16 px-1 py-0.5 text-right font-bold">{showAmount && (data.other_charges || 0) > 0 ? data.other_charges?.toFixed(0) : ''}</div>
            </div>
            <div className="flex text-[10px] font-black" style={{ background: '#f0f4f8' }}>
              <div className="flex-1 px-1 py-0.5 border-r border-black" style={{ borderColor: brandDark }}>Total</div>
              <div className="w-16 px-1 py-0.5 text-right" style={{ color: brandDark }}>
                {showAmount && grandTotal > 0 ? `₹${grandTotal.toFixed(0)}` : lrTypeLabel}
              </div>
            </div>
          </div>
        </div>

        {/* === INVOICE / REMARKS ROW === */}
        <div className="flex border-l-2 border-r-2 border-b-2 border-black text-[8.5px]" style={{ borderColor: brandDark }}>
          <div className="px-1 py-0.5 border-r border-black" style={{ borderColor: brandDark }}>
            <span className="font-bold">Inv:</span> {data.invoice_no || '-'}
          </div>
          <div className="px-1 py-0.5 border-r border-black" style={{ borderColor: brandDark }}>
            <span className="font-bold">Val:</span> {data.invoice_amount ? `₹${data.invoice_amount.toLocaleString('en-IN')}` : '-'}
          </div>
          {data.destination && (
            <div className="px-1 py-0.5 border-r border-black" style={{ borderColor: brandDark }}>
              <span className="font-bold">Dest:</span> <span className="font-hindi font-bold">{data.destination}</span>
            </div>
          )}
          <div className="flex-1 px-1 py-0.5">
            <span className="font-bold">Remarks:</span> {data.remarks || '-'}
          </div>
        </div>

        {/* === DISCLAIMER === */}
        <div className="border-l-2 border-r-2 border-b border-black px-1 py-0.5 text-[8px] font-bold text-center" style={{ borderColor: brandDark, color: brandDark }}>
          माल चेक नहीं किया गया है। माल मालिक की जिम्मेदारी पर बुक किया है।
        </div>

        {/* === PAYMENT / SIGNATURE / POD SECTION === */}
        <div className="flex border-l-2 border-r-2 border-b-2 border-black" style={{ borderColor: brandDark }}>
          {/* Payment QR (only for to_pay & paid) */}
          {showPaymentQR && upiPaymentUrl && (
            <div className="border-r border-black px-1 py-0.5 flex flex-col items-center justify-center" style={{ width: '24mm', borderColor: brandDark }}>
              <QRCodeSVG value={upiPaymentUrl} size={56} level="L" includeMargin={true} />
              {grandTotal > 0 ? (
                <span className="text-[8px] font-bold mt-0.5" style={{ color: brandDark }}>Pay ₹{grandTotal}</span>
              ) : (
                <span className="text-[8px] font-bold mt-0.5">Scan to Pay</span>
              )}
            </div>
          )}

          {/* Bank Details */}
          <div className="flex-1 border-r border-black px-1.5 py-1 text-[9px]" style={{ borderColor: brandDark }}>
            {data.company.bank_name && (
              <div className="font-bold text-[9.5px]">Bank: {data.company.bank_name} {data.company.bank_branch && `(${data.company.bank_branch})`}</div>
            )}
            {data.company.bank_account_no && (
              <div className="text-[9px]"><span className="font-bold">A/C:</span> {data.company.bank_account_no} {data.company.bank_ifsc && <span className="ml-1"><span className="font-bold">IFSC:</span> {data.company.bank_ifsc}</span>}</div>
            )}
            {data.company.upi_id && <div className="text-[9px]"><span className="font-bold">UPI:</span> {data.company.upi_id}</div>}
          </div>

          {/* Receiver's Signature */}
          <div className="border-r border-black px-1 py-0.5 flex flex-col justify-between" style={{ width: '38mm', borderColor: brandDark }}>
            <div className="text-[8px] font-bold text-center" style={{ color: brandDark }}>Receiver's Signature</div>
            <div className="flex-1"></div>
            <div className="border-t border-dashed border-gray-400 mt-1 pt-0.5">
              <div className="text-[7px] text-gray-500">Name: ___________________</div>
              <div className="text-[7px] text-gray-500">Date: ___________________</div>
            </div>
          </div>

          {/* POD Upload QR */}
          <div className="px-1 py-0.5 flex flex-col items-center justify-center" style={{ width: '22mm' }}>
            <QRCodeSVG value={podUploadUrl} size={52} level="L" includeMargin={true} />
            <span className="text-[7px] font-bold mt-0.5 text-center leading-tight">Upload POD</span>
          </div>
        </div>

        {/* === FOOTER: For Company + Terms Strip === */}
        <div className="border-l-2 border-r-2 border-b-2 border-black" style={{ borderColor: brandDark }}>
          <div className="flex text-[7.5px]">
            <div className="flex-1 px-1 py-0.5">
              <span className="font-bold">GST paid by:</span> [ ] Consignor [ ] Consignee [ ] Transport [ ] Exempted
            </div>
            <div className="px-1 py-0.5 text-right font-bold" style={{ color: brandDark }}>
              For Sky Transport
            </div>
          </div>
        </div>

        {/* === HINDI TERMS & CONDITIONS STRIP === */}
        <div
          className="border-l-2 border-r-2 border-b-2 border-black px-1.5 py-0.5"
          style={{
            borderColor: brandDark,
            fontSize: '5.5px',
            lineHeight: '1.3',
            fontFamily: "'Noto Sans Devanagari', 'Mangal', sans-serif",
          }}
        >
          <span className="font-bold" style={{ fontSize: '6px', color: brandDark }}>📜 नियम एवं शर्तें — </span>
          <span>माल बुकिंग प्रेषक द्वारा दिए गए विवरण अनुसार स्वीकार किया गया है। गलत जानकारी हेतु परिवहनकर्ता जिम्मेदार नहीं होगा। उचित पैकिंग प्रेषक की जिम्मेदारी है। खराब पैकिंग से हुए नुकसान हेतु कोई दावा मान्य नहीं होगा। डैमेज/शॉर्टेज की सूचना LR दिनांक से </span>
          <span className="font-black" style={{ fontSize: '6.5px' }}>15 दिनों</span>
          <span> के अंदर देना अनिवार्य है, उसके बाद कोई दावा स्वीकार नहीं होगा। बिना बीमा के माल पूर्णतः ग्राहक के जोखिम पर बुक किया जाता है। डिलीवरी समय अनुमानित है, देरी के लिए परिवहनकर्ता जिम्मेदार नहीं होगा। भाड़ा शर्त अनुसार देय होगा। अतिरिक्त खर्च अलग से लागू होंगे। अवैध/ज्वलनशील/प्रतिबंधित वस्तुएं बुक करना निषिद्ध है। घोषित व वास्तविक वजन में अंतर पर अतिरिक्त शुल्क लिया जाएगा। निर्धारित समय के बाद माल न उठाने पर गोदाम चार्ज लागू होगा। डिलीवरी केवल मूल LR पर ही की जाएगी। विवाद की स्थिति में </span>
          <span className="font-bold">मध्य प्रदेश न्यायालय</span>
          <span> क्षेत्राधिकार लागू होगा।</span>
        </div>
      </div>
    );
  }
);

SkyTransportLRPrintView.displayName = 'SkyTransportLRPrintView';
