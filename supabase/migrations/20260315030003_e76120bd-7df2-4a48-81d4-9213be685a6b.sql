
-- Create vendors table
CREATE TABLE public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  vendor_code text NOT NULL,
  vendor_name text NOT NULL,
  address_line_1 text,
  address_line_2 text,
  address_line_3 text,
  contact_name text,
  mobile text,
  contact_name_2 text,
  mobile_2 text,
  pan_no text,
  gst_no text,
  declaration_path text,
  bank_name text,
  bank_account_no text,
  bank_ifsc text,
  bank_branch text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add vendor_id to manifests
ALTER TABLE public.manifests ADD COLUMN vendor_id uuid REFERENCES public.vendors(id);

-- Enable RLS
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view company vendors" ON public.vendors
  FOR SELECT TO public
  USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can insert company vendors" ON public.vendors
  FOR INSERT TO public
  WITH CHECK (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can update company vendors" ON public.vendors
  FOR UPDATE TO public
  USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can delete company vendors" ON public.vendors
  FOR DELETE TO public
  USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));
