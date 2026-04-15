import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface GSTData {
  legalName: string;
  tradeName: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  status: string;
}

// GST validation regex
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function validateGSTFormat(gst: string): boolean {
  return GST_REGEX.test(gst.toUpperCase());
}

// CIN validation regex - 21 characters
const CIN_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

export function validateCINFormat(cin: string): boolean {
  if (!cin) return true; // CIN is optional
  return CIN_REGEX.test(cin.toUpperCase());
}

export function useGSTLookup() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const lookupGST = async (gstin: string): Promise<GSTData | null> => {
    if (!validateGSTFormat(gstin)) {
      toast({
        title: 'Invalid GST Format',
        description: 'Please enter a valid 15-character GSTIN.',
        variant: 'destructive',
      });
      return null;
    }

    setLoading(true);
    try {
      // Note: Real GST API requires authentication and subscription
      // For demo purposes, we'll extract state from GST code
      const stateCode = gstin.substring(0, 2);
      const stateMap: Record<string, string> = {
        '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab',
        '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana',
        '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh',
        '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh',
        '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram',
        '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam',
        '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha',
        '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
        '25': 'Daman & Diu', '26': 'Dadra & Nagar Haveli', '27': 'Maharashtra',
        '28': 'Andhra Pradesh', '29': 'Karnataka', '30': 'Goa',
        '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu',
        '34': 'Puducherry', '35': 'Andaman & Nicobar', '36': 'Telangana',
        '37': 'Andhra Pradesh (New)', '38': 'Ladakh',
      };

      toast({
        title: 'GST Validated',
        description: 'State extracted from GST. Please fill other details manually.',
      });

      return {
        legalName: '',
        tradeName: '',
        address: '',
        city: '',
        state: stateMap[stateCode] || '',
        pincode: '',
        status: 'Active',
      };
    } catch (error) {
      toast({
        title: 'GST Lookup Failed',
        description: 'Failed to fetch GST details. Please enter manually.',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { lookupGST, loading, validateGSTFormat, validateCINFormat };
}
