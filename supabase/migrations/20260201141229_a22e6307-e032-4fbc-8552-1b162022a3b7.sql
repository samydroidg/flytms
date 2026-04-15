-- Create a public policy for pod_uploads and lrs tables to allow anonymous access for POD upload flow
-- This allows unauthenticated users to upload POD via QR code

-- Allow anonymous SELECT on lrs for POD upload validation (only lr_number, id, total_packages needed)
CREATE POLICY "Allow anonymous read for POD upload" 
ON public.lrs 
FOR SELECT 
USING (true);

-- Allow anonymous INSERT on pod_uploads for public POD upload
CREATE POLICY "Allow anonymous POD upload insert" 
ON public.pod_uploads 
FOR INSERT 
WITH CHECK (true);

-- Allow anonymous UPSERT on deliveries for POD upload
CREATE POLICY "Allow anonymous delivery upsert" 
ON public.deliveries 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Allow anonymous delivery update" 
ON public.deliveries 
FOR UPDATE 
USING (true);

-- Allow anonymous UPDATE on lrs for delivery_status update
CREATE POLICY "Allow anonymous LR delivery status update" 
ON public.lrs 
FOR UPDATE 
USING (true);