import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

interface PincodeData {
  city: string;
  state: string;
  district: string;
}

export function usePincodeLookup() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const lookupPincode = async (pincode: string): Promise<PincodeData | null> => {
    if (!pincode || pincode.length !== 6) {
      return null;
    }

    setLoading(true);
    try {
      const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      const data = await response.json();

      if (data[0]?.Status === 'Success' && data[0]?.PostOffice?.length > 0) {
        const postOffice = data[0].PostOffice[0];
        return {
          city: postOffice.Block || postOffice.District,
          state: postOffice.State,
          district: postOffice.District,
        };
      } else {
        toast({
          title: 'Invalid Pincode',
          description: 'Could not find location for this pincode.',
          variant: 'destructive',
        });
        return null;
      }
    } catch (error) {
      toast({
        title: 'Lookup Failed',
        description: 'Failed to fetch pincode details. Please enter manually.',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { lookupPincode, loading };
}
