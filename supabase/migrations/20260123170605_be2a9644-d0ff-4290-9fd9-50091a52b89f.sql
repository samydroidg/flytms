-- Drop existing policies
DROP POLICY IF EXISTS "Users can manage manifests" ON public.manifests;
DROP POLICY IF EXISTS "Users can view company manifests" ON public.manifests;

-- Create proper RLS policies for manifests
CREATE POLICY "Users can view company manifests"
ON public.manifests
FOR SELECT
USING (has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can insert company manifests"
ON public.manifests
FOR INSERT
WITH CHECK (has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can update company manifests"
ON public.manifests
FOR UPDATE
USING (has_company_access(auth.uid(), company_id))
WITH CHECK (has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can delete company manifests"
ON public.manifests
FOR DELETE
USING (has_company_access(auth.uid(), company_id));