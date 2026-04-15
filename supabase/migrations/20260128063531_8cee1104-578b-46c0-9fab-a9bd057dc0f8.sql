-- Create table to store company-specific CSV column mappings
CREATE TABLE public.csv_column_mappings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  mapping_name TEXT NOT NULL,
  source_column TEXT NOT NULL,
  target_field TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(company_id, mapping_name, source_column)
);

-- Enable RLS
ALTER TABLE public.csv_column_mappings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view company mappings"
ON public.csv_column_mappings
FOR SELECT
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can manage company mappings"
ON public.csv_column_mappings
FOR ALL
USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Add index for faster lookups
CREATE INDEX idx_csv_mappings_company ON public.csv_column_mappings(company_id);
CREATE INDEX idx_csv_mappings_name ON public.csv_column_mappings(company_id, mapping_name);