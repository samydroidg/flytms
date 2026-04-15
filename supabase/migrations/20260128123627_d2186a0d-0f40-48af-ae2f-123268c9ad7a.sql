-- Create invoices table for TBB billing
CREATE TABLE public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id),
  invoice_number TEXT NOT NULL,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  consignor_id UUID REFERENCES public.consignors(id),
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  total_amount NUMERIC DEFAULT 0,
  total_lrs INTEGER DEFAULT 0,
  remarks TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create invoice_items table to track which LRs are in each invoice
CREATE TABLE public.invoice_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  lr_id UUID NOT NULL REFERENCES public.lrs(id),
  amount NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

-- RLS policies for invoices
CREATE POLICY "Users can view company invoices" ON public.invoices
  FOR SELECT USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can create company invoices" ON public.invoices
  FOR INSERT WITH CHECK (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can update company invoices" ON public.invoices
  FOR UPDATE USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can delete company invoices" ON public.invoices
  FOR DELETE USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for invoice_items
CREATE POLICY "Users can view invoice items" ON public.invoice_items
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM invoices WHERE invoices.id = invoice_items.invoice_id 
    AND (has_company_access(auth.uid(), invoices.company_id) OR has_role(auth.uid(), 'admin'::app_role))
  ));

CREATE POLICY "Users can manage invoice items" ON public.invoice_items
  FOR ALL USING (EXISTS (
    SELECT 1 FROM invoices WHERE invoices.id = invoice_items.invoice_id 
    AND has_company_access(auth.uid(), invoices.company_id)
  ));

-- Function to generate invoice number
CREATE OR REPLACE FUNCTION public.generate_invoice_number(p_company_id uuid)
RETURNS text
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  company_prefix TEXT;
  next_num INTEGER;
  invoice_num TEXT;
BEGIN
  SELECT COALESCE(lr_prefix, LEFT(company_code, 3))
  INTO company_prefix
  FROM public.companies
  WHERE id = p_company_id;
  
  SELECT COALESCE(MAX(CAST(SPLIT_PART(invoice_number, '/INV', 2) AS INTEGER)), 0) + 1
  INTO next_num
  FROM public.invoices
  WHERE company_id = p_company_id;
  
  invoice_num := company_prefix || '/INV' || LPAD(next_num::TEXT, 5, '0');
  RETURN invoice_num;
END;
$function$;

-- Add unique constraint
ALTER TABLE public.invoices ADD CONSTRAINT invoices_company_invoice_number_unique UNIQUE (company_id, invoice_number);

-- Add index for performance
CREATE INDEX idx_invoice_items_lr_id ON public.invoice_items(lr_id);
CREATE INDEX idx_invoices_consignor_id ON public.invoices(consignor_id);
CREATE INDEX idx_invoices_dates ON public.invoices(company_id, from_date, to_date);