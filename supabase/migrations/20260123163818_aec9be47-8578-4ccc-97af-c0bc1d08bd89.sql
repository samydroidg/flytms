-- Create a public-safe view for consignors that hides sensitive contact details for non-admins
-- Admins get full access, regular users only see id, code, name, and city

CREATE OR REPLACE VIEW public.consignors_safe
WITH (security_invoker=on) AS
SELECT 
  id,
  company_id,
  consignor_code,
  consignor_name,
  city,
  state,
  is_active,
  created_at,
  -- Only show sensitive fields to admins
  CASE WHEN has_role(auth.uid(), 'admin') THEN gst_no ELSE NULL END as gst_no,
  CASE WHEN has_role(auth.uid(), 'admin') THEN contact_name ELSE NULL END as contact_name,
  CASE WHEN has_role(auth.uid(), 'admin') THEN mobile ELSE NULL END as mobile,
  CASE WHEN has_role(auth.uid(), 'admin') THEN email ELSE NULL END as email,
  CASE WHEN has_role(auth.uid(), 'admin') THEN contact_name_2 ELSE NULL END as contact_name_2,
  CASE WHEN has_role(auth.uid(), 'admin') THEN mobile_2 ELSE NULL END as mobile_2,
  CASE WHEN has_role(auth.uid(), 'admin') THEN email_2 ELSE NULL END as email_2,
  CASE WHEN has_role(auth.uid(), 'admin') THEN contact_name_3 ELSE NULL END as contact_name_3,
  CASE WHEN has_role(auth.uid(), 'admin') THEN mobile_3 ELSE NULL END as mobile_3,
  CASE WHEN has_role(auth.uid(), 'admin') THEN email_3 ELSE NULL END as email_3,
  CASE WHEN has_role(auth.uid(), 'admin') THEN address ELSE NULL END as address,
  CASE WHEN has_role(auth.uid(), 'admin') THEN pincode ELSE NULL END as pincode
FROM public.consignors;

-- Grant SELECT on the view to authenticated users
GRANT SELECT ON public.consignors_safe TO authenticated;

-- Update RLS policy on base table to restrict direct SELECT to admins only
-- First drop the existing SELECT policy
DROP POLICY IF EXISTS "Users can view company consignors" ON public.consignors;

-- Create new restrictive SELECT policy - only admins can read directly from base table
CREATE POLICY "Admins can view all consignor details" 
ON public.consignors FOR SELECT 
USING (has_role(auth.uid(), 'admin'));