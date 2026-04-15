import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { addWatermarkToImage, formatWatermarkDate } from '@/utils/imageWatermark';

interface LRInfo {
  lr_number: string;
  total_packages: number | null;
}

const PODUpload = () => {
  const [searchParams] = useSearchParams();
  const lrNumber = searchParams.get('lr');
  const token = searchParams.get('token');
  
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lrInfo, setLrInfo] = useState<LRInfo | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Form fields
  const [deliveryDate] = useState(new Date());
  const [qtyReceived, setQtyReceived] = useState<number>(0);
  const [remarks, setRemarks] = useState<string>('');
  
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Validate token and LR params - check against database on load
  useEffect(() => {
    const validateToken = async () => {
      if (!token || !lrNumber) {
        setError('Invalid link. Please scan a valid QR code.');
        setLoading(false);
        return;
      }

      try {
        // Validate token against the database
        const { data: tokenData, error: tokenErr } = await supabase
          .from('pod_tokens')
          .select('id, lr_id, used, expires_at')
          .eq('token', token)
          .single();

        if (tokenErr || !tokenData) {
          setError('This QR code link is invalid. Please scan a valid LR QR code.');
          setLoading(false);
          return;
        }

        if (tokenData.used) {
          setError('This QR code has already been used. Please request a new QR code from the transporter.');
          setLoading(false);
          return;
        }

        if (new Date(tokenData.expires_at) < new Date()) {
          setError('This QR code has expired. Please request a new QR code from the transporter.');
          setLoading(false);
          return;
        }

        // Fetch LR details for display
        const { data: lr } = await supabase
          .from('lrs')
          .select('lr_number, total_packages')
          .eq('id', tokenData.lr_id)
          .single();

        setLrInfo({
          lr_number: lr?.lr_number || lrNumber,
          total_packages: lr?.total_packages || null,
        });
        setQtyReceived(lr?.total_packages || 0);
        setError(null);
      } catch (err: any) {
        setError('Failed to validate QR code. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    validateToken();
  }, [token, lrNumber]);

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (!token || !lrInfo) {
      setError('Invalid token or LR information.');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const file = files[0];
      
      // Validate quantity client-side
      if (qtyReceived < 0) {
        setError('Quantity must be a positive number.');
        setUploading(false);
        return;
      }

      // Validate remarks length
      const sanitizedRemarks = remarks.substring(0, 500);
      
      // Create watermark text
      const watermarkText = `Date: ${formatWatermarkDate(deliveryDate)}\nQty Received: ${qtyReceived}${sanitizedRemarks ? `\nRemarks: ${sanitizedRemarks}` : ''}`;
      
      // Add watermark to image
      const watermarkedBlob = await addWatermarkToImage(file, watermarkText);

      // Submit via edge function
      const formData = new FormData();
      formData.append('token', token);
      formData.append('qtyReceived', qtyReceived.toString());
      formData.append('remarks', sanitizedRemarks);
      formData.append('file', watermarkedBlob, `POD_${lrInfo.lr_number}_${Date.now()}.jpg`);

      const { data, error: fnError } = await supabase.functions.invoke('submit-pod', {
        body: formData,
      });

      if (fnError) {
        throw new Error(fnError.message || 'Failed to submit POD');
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setUploaded(true);
      toast.success('POD uploaded successfully!');
    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message || 'Failed to upload. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
              <p className="text-gray-600">Loading...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!token || !lrNumber || error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
              <h2 className="text-lg font-semibold mb-2">Invalid Link</h2>
              <p className="text-gray-600">{error || 'This QR code link is invalid or expired. Please scan a valid LR QR code.'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (uploaded) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
              <h2 className="text-xl font-semibold mb-2">POD Uploaded!</h2>
              <p className="text-gray-600 mb-4">
                Thank you! The Proof of Delivery has been uploaded successfully for LR: <strong>{lrNumber}</strong>
              </p>
              <div className="bg-gray-50 rounded-lg p-4 mb-4 w-full">
                <p className="text-sm text-gray-500">Date: {formatWatermarkDate(deliveryDate)}</p>
                <p className="text-sm text-gray-500">Qty Received: {qtyReceived}</p>
                {remarks && <p className="text-sm text-gray-500">Remarks: {remarks}</p>}
              </div>
              <p className="text-xs text-gray-400">This token has been used. To upload another POD, please scan a new QR code.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Upload POD</CardTitle>
          <CardDescription>
            Proof of Delivery for LR: <strong className="text-primary">{lrNumber}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Date Field - Read Only */}
          <div className="space-y-2">
            <Label htmlFor="date">Delivery Date</Label>
            <Input 
              id="date"
              type="text" 
              value={formatWatermarkDate(deliveryDate)}
              readOnly 
              className="bg-muted"
            />
          </div>

          {/* Qty Received - Editable */}
          <div className="space-y-2">
            <Label htmlFor="qty">Qty Received</Label>
            <Input 
              id="qty"
              type="number" 
              value={qtyReceived}
              onChange={(e) => setQtyReceived(Math.max(0, parseInt(e.target.value) || 0))}
              min={0}
              className="text-lg"
            />
          </div>

          {/* Remarks Field */}
          <div className="space-y-2">
            <Label htmlFor="remarks">Remarks (Optional, max 500 chars)</Label>
            <Input 
              id="remarks"
              type="text" 
              value={remarks}
              onChange={(e) => setRemarks(e.target.value.substring(0, 500))}
              placeholder="Enter any remarks..."
              className="text-lg"
              maxLength={500}
            />
          </div>

          {/* Camera Input */}
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            className="hidden"
            onChange={handleCapture}
          />

          <Button
            className="w-full h-16 text-lg"
            onClick={() => cameraInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 className="h-6 w-6 mr-2 animate-spin" />
            ) : (
              <Camera className="h-6 w-6 mr-2" />
            )}
            {uploading ? 'Uploading...' : 'Take Photo & Submit'}
          </Button>

          <p className="text-xs text-center text-gray-500">
            Photo will include Date and Qty watermark
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default PODUpload;
