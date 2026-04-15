-- Drop the existing INSERT policy for lrs
DROP POLICY IF EXISTS "Users can create LRs" ON public.lrs;

-- Create new policy that allows both users with company access AND admins
CREATE POLICY "Users can create LRs" 
ON public.lrs 
FOR INSERT 
WITH CHECK (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));