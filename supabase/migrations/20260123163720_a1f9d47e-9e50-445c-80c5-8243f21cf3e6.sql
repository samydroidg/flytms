-- First, drop the existing overly permissive policies on storage.objects for pod-uploads bucket
DROP POLICY IF EXISTS "Users can view POD uploads" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload POD files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete POD files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view POD files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload POD files" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete POD files" ON storage.objects;

-- Create secure SELECT policy - users can only view POD files for LRs they have company access to
CREATE POLICY "Users can view company POD uploads"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'pod-uploads' AND
  EXISTS (
    SELECT 1 FROM public.pod_uploads
    JOIN public.lrs ON lrs.id = pod_uploads.lr_id
    WHERE pod_uploads.file_path = storage.objects.name
    AND public.has_company_access(auth.uid(), lrs.company_id)
  )
);

-- Create secure INSERT policy - users can only upload POD files for LRs they have company access to
-- The file path format should be: {lr_id}/{filename}
CREATE POLICY "Users can upload company POD files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'pod-uploads' AND
  EXISTS (
    SELECT 1 FROM public.lrs
    WHERE lrs.id::text = split_part(storage.objects.name, '/', 1)
    AND public.has_company_access(auth.uid(), lrs.company_id)
  )
);

-- Create secure UPDATE policy - users can only update POD files for LRs they have company access to
CREATE POLICY "Users can update company POD files"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'pod-uploads' AND
  EXISTS (
    SELECT 1 FROM public.pod_uploads
    JOIN public.lrs ON lrs.id = pod_uploads.lr_id
    WHERE pod_uploads.file_path = storage.objects.name
    AND public.has_company_access(auth.uid(), lrs.company_id)
  )
);

-- Create secure DELETE policy - users can only delete POD files for LRs they have company access to
CREATE POLICY "Users can delete company POD files"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'pod-uploads' AND
  EXISTS (
    SELECT 1 FROM public.pod_uploads
    JOIN public.lrs ON lrs.id = pod_uploads.lr_id
    WHERE pod_uploads.file_path = storage.objects.name
    AND public.has_company_access(auth.uid(), lrs.company_id)
  )
);

-- Admin override - admins can access all POD files
CREATE POLICY "Admins can manage all POD files"
ON storage.objects FOR ALL TO authenticated
USING (
  bucket_id = 'pod-uploads' AND
  public.has_role(auth.uid(), 'admin')
)
WITH CHECK (
  bucket_id = 'pod-uploads' AND
  public.has_role(auth.uid(), 'admin')
);