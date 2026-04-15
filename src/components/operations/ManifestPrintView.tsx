import React, { forwardRef } from 'react';
import { format } from 'date-fns';

interface ManifestLR {
  lr_number: string;
  lr_date: string;
  lr_type: string;
  total_packages: number;
  total_weight: number;
  total_amount: number;
  consignor_name: string;
  consignee_name: string;
  from_town?: string;
  to_town?: string;
}

interface ManifestPrintData {
  manifest_number: string;
  manifest_date: string;
  vehicle_number: string;
  driver_name?: string;
  destination?: string;
  total_distance?: number;
  fuel_cost?: number;
  driver_allowance?: number;
  toll_charges?: number;
  other_charges?: number;
  trip_cost?: number;
  lrs: ManifestLR[];
  company: {
    name: string;
    address_line_1?: string;
    address_line_2?: string;
    city?: string;
    pincode?: string;
    gst_no?: string;
    mobile?: string;
    mobile_2?: string;
    mobile_3?: string;
  };
}

interface ManifestPrintViewProps {
  data: ManifestPrintData;
}

// Format date correctly
const formatDate = (dateStr: string): string => {
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [year, month, day] = dateStr.split('-').map(Number);
      return `${String(day).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`;
    }
    return format(new Date(dateStr), 'dd-MM-yyyy');
  } catch {
    return dateStr;
  }
};

export const ManifestPrintView = forwardRef<HTMLDivElement, ManifestPrintViewProps>(
  ({ data }, ref) => {
    const companyAddress = [
      data.company.address_line_1,
      data.company.address_line_2,
      data.company.city,
      data.company.pincode,
    ].filter(Boolean).join(', ');

    // Calculate totals
    const totalPackages = data.lrs.reduce((sum, lr) => sum + (lr.total_packages || 0), 0);
    const totalWeight = data.lrs.reduce((sum, lr) => sum + (lr.total_weight || 0), 0);
    const totalAmount = data.lrs.filter(lr => lr.lr_type === 'to_pay').reduce((sum, lr) => sum + (lr.total_amount || 0), 0);

    const lrTypeLabels: Record<string, string> = {
      to_pay: 'To Pay',
      paid: 'Paid',
      tbb: 'TBB',
    };

    return (
      <div
        ref={ref}
        className="bg-white text-black font-sans"
        style={{
          width: '210mm',
          minHeight: '297mm',
          fontSize: '10px',
          lineHeight: '1.3',
          padding: '5mm',
        }}
      >
        {/* Outer Border */}
        <div className="border-2 border-black h-full p-3">
          {/* Header */}
          <div className="border-b-2 border-black pb-2 mb-3">
            <div className="text-center">
              <h1 className="font-black text-xl">{data.company.name}</h1>
              <p className="text-[9px] text-gray-600">{companyAddress}</p>
              <p className="text-[9px]">
                Ph: {[data.company.mobile, data.company.mobile_2, data.company.mobile_3].filter(Boolean).join(', ') || '-'}
              </p>
              {data.company.gst_no && (
                <p className="text-[9px]">GSTIN: {data.company.gst_no}</p>
              )}
            </div>
          </div>

          {/* Title */}
          <div className="text-center mb-3">
            <h2 className="font-bold text-lg border-2 border-black inline-block px-6 py-1">
              MANIFEST / CHALLAN
            </h2>
          </div>

          {/* Manifest Details */}
          <div className="grid grid-cols-2 gap-4 mb-4 border border-black">
            <div className="border-r border-black p-2">
              <div className="flex justify-between mb-1">
                <span className="font-bold">Manifest No:</span>
                <span className="font-mono">{data.manifest_number}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span className="font-bold">Date:</span>
                <span>{formatDate(data.manifest_date)}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">Destination:</span>
                <span className="font-hindi">{data.destination || '-'}</span>
              </div>
            </div>
            <div className="p-2">
              <div className="flex justify-between mb-1">
                <span className="font-bold">Vehicle No:</span>
                <span className="font-mono font-bold">{data.vehicle_number}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span className="font-bold">Driver Name:</span>
                <span>{data.driver_name || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">Distance:</span>
                <span>{data.total_distance ? `${data.total_distance} km` : '-'}</span>
              </div>
            </div>
          </div>

          {/* LR Details Table */}
          <div className="mb-4">
            <table className="w-full border-collapse border border-black text-[9px]">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-black px-2 py-1 text-center w-8">Sr</th>
                  <th className="border border-black px-2 py-1 text-left">LR No.</th>
                  <th className="border border-black px-2 py-1 text-center">Date</th>
                  <th className="border border-black px-2 py-1 text-center">Type</th>
                  <th className="border border-black px-2 py-1 text-left">Consignor</th>
                  <th className="border border-black px-2 py-1 text-left">Consignee</th>
                  <th className="border border-black px-2 py-1 text-center">From</th>
                  <th className="border border-black px-2 py-1 text-center">To</th>
                  <th className="border border-black px-2 py-1 text-right">Pkgs</th>
                  <th className="border border-black px-2 py-1 text-right">Weight</th>
                  <th className="border border-black px-2 py-1 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.lrs.map((lr, index) => (
                  <tr key={lr.lr_number}>
                    <td className="border border-black px-2 py-1 text-center">{index + 1}</td>
                    <td className="border border-black px-2 py-1 font-mono">{lr.lr_number}</td>
                    <td className="border border-black px-2 py-1 text-center">{formatDate(lr.lr_date)}</td>
                    <td className="border border-black px-2 py-1 text-center">{lrTypeLabels[lr.lr_type] || lr.lr_type}</td>
                    <td className="border border-black px-2 py-1 font-hindi">{lr.consignor_name || '-'}</td>
                    <td className="border border-black px-2 py-1 font-hindi">{lr.consignee_name || '-'}</td>
                    <td className="border border-black px-2 py-1 text-center font-hindi">{lr.from_town || '-'}</td>
                    <td className="border border-black px-2 py-1 text-center font-hindi">{lr.to_town || '-'}</td>
                    <td className="border border-black px-2 py-1 text-right">{lr.total_packages}</td>
                    <td className="border border-black px-2 py-1 text-right">{lr.total_weight} kg</td>
                    <td className="border border-black px-2 py-1 text-right">
                      {lr.lr_type === 'to_pay' ? `₹${lr.total_amount?.toFixed(2) || '0.00'}` : '-'}
                    </td>
                  </tr>
                ))}
                {/* Totals Row */}
                <tr className="bg-gray-100 font-bold">
                  <td colSpan={8} className="border border-black px-2 py-1 text-right">TOTAL:</td>
                  <td className="border border-black px-2 py-1 text-right">{totalPackages}</td>
                  <td className="border border-black px-2 py-1 text-right">{totalWeight} kg</td>
                  <td className="border border-black px-2 py-1 text-right">₹{totalAmount.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Trip Cost Details */}
          {(data.trip_cost && data.trip_cost > 0) && (
            <div className="mb-4 border border-black">
              <div className="bg-gray-100 px-2 py-1 font-bold border-b border-black">
                Trip Cost Details
              </div>
              <div className="grid grid-cols-5 gap-2 p-2 text-[9px]">
                <div className="text-center">
                  <div className="text-gray-600">Fuel Cost</div>
                  <div className="font-bold">₹{(data.fuel_cost || 0).toFixed(2)}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-600">Driver Allow.</div>
                  <div className="font-bold">₹{(data.driver_allowance || 0).toFixed(2)}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-600">Toll Charges</div>
                  <div className="font-bold">₹{(data.toll_charges || 0).toFixed(2)}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-600">Other Charges</div>
                  <div className="font-bold">₹{(data.other_charges || 0).toFixed(2)}</div>
                </div>
                <div className="text-center bg-gray-100 rounded p-1">
                  <div className="text-gray-600">Total Trip Cost</div>
                  <div className="font-bold text-lg">₹{(data.trip_cost || 0).toFixed(2)}</div>
                </div>
              </div>
            </div>
          )}

          {/* Summary Box */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="border border-black p-2 text-center">
              <div className="text-gray-600 text-[9px]">Total LRs</div>
              <div className="font-bold text-lg">{data.lrs.length}</div>
            </div>
            <div className="border border-black p-2 text-center">
              <div className="text-gray-600 text-[9px]">Total Packages</div>
              <div className="font-bold text-lg">{totalPackages}</div>
            </div>
            <div className="border border-black p-2 text-center">
              <div className="text-gray-600 text-[9px]">Total Weight</div>
              <div className="font-bold text-lg">{totalWeight} kg</div>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-3 gap-4 mt-8">
            <div className="text-center">
              <div className="border-t border-black pt-1 mt-8">
                <span className="text-[9px]">Driver's Signature</span>
              </div>
            </div>
            <div className="text-center">
              <div className="border-t border-black pt-1 mt-8">
                <span className="text-[9px]">Checked By</span>
              </div>
            </div>
            <div className="text-center">
              <div className="border-t border-black pt-1 mt-8">
                <span className="text-[9px]">Authorized Signatory</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-6 text-[8px] text-gray-500">
            This is a computer generated document. No signature required.
          </div>
        </div>
      </div>
    );
  }
);

ManifestPrintView.displayName = 'ManifestPrintView';
