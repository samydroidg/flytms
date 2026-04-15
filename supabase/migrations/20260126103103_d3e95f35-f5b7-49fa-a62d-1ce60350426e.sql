-- Fix RLS policies for consignors - allow users with company access to SELECT (not just admins)
DROP POLICY IF EXISTS "Admins can view all consignor details" ON public.consignors;

CREATE POLICY "Users can view company consignors"
ON public.consignors
FOR SELECT
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Fix RLS policies for consignees - allow users with company access to SELECT (not just admins)
DROP POLICY IF EXISTS "Admins can view all consignee details" ON public.consignees;

CREATE POLICY "Users can view company consignees"
ON public.consignees
FOR SELECT
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Add RLS policies to safe views (they inherit from base tables but need explicit policies)
-- First enable RLS on the views
ALTER VIEW public.consignors_safe SET (security_invoker = on);
ALTER VIEW public.consignees_safe SET (security_invoker = on);

-- Add UPDATE policy for products so users can update their company products
CREATE POLICY "Users can update company products"
ON public.products
FOR UPDATE
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Add DELETE policy for products
CREATE POLICY "Users can delete company products"
ON public.products
FOR DELETE
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Fix rates table - allow users with company access to INSERT rates (currently only admins can manage)
CREATE POLICY "Users can insert company rates"
ON public.rates
FOR INSERT
WITH CHECK (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can update company rates"
ON public.rates
FOR UPDATE
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can delete company rates"
ON public.rates
FOR DELETE
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));