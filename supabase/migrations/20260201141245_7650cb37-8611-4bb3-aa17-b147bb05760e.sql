-- Create storage policy for anonymous POD uploads to pod-uploads bucket
-- Allow anyone to upload to pod-uploads bucket for public QR-based POD submissions

CREATE POLICY "Allow anonymous POD upload to storage"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'pod-uploads');

CREATE POLICY "Allow anonymous POD read from storage"
ON storage.objects
FOR SELECT
USING (bucket_id = 'pod-uploads');