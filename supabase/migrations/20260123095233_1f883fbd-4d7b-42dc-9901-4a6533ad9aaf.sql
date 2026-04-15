-- Drop existing ALL policy for consignors and create separate policies
DROP POLICY IF EXISTS "Users can manage consignors" ON public.consignors;

-- Create INSERT policy for consignors (allow both users with company access AND admins)
CREATE POLICY "Users can insert consignors" 
ON public.consignors 
FOR INSERT 
WITH CHECK (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Create UPDATE policy for consignors
CREATE POLICY "Users can update consignors" 
ON public.consignors 
FOR UPDATE 
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Create DELETE policy for consignors
CREATE POLICY "Users can delete consignors" 
ON public.consignors 
FOR DELETE 
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Drop existing ALL policy for consignees and create separate policies
DROP POLICY IF EXISTS "Users can manage consignees" ON public.consignees;

-- Create INSERT policy for consignees (allow both users with company access AND admins)
CREATE POLICY "Users can insert consignees" 
ON public.consignees 
FOR INSERT 
WITH CHECK (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Create UPDATE policy for consignees
CREATE POLICY "Users can update consignees" 
ON public.consignees 
FOR UPDATE 
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Create DELETE policy for consignees
CREATE POLICY "Users can delete consignees" 
ON public.consignees 
FOR DELETE 
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));