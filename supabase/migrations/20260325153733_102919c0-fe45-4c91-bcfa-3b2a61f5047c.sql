
CREATE TABLE public.tat_master (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  consignor_id UUID REFERENCES public.consignors(id) ON DELETE SET NULL,
  from_city TEXT,
  from_pincode TEXT,
  from_district TEXT,
  from_state TEXT,
  to_town_id UUID REFERENCES public.towns(id) ON DELETE SET NULL,
  to_pincode TEXT,
  to_district TEXT,
  to_state TEXT,
  distance_km NUMERIC DEFAULT 0,
  load_type TEXT CHECK (load_type IN ('PTL', 'FTL')),
  qty_slab_pcs INTEGER DEFAULT 0,
  weight_slab_kg NUMERIC DEFAULT 0,
  target_days INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.tat_master ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view company TAT records" ON public.tat_master
  FOR SELECT TO public
  USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can insert company TAT records" ON public.tat_master
  FOR INSERT TO public
  WITH CHECK (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can update company TAT records" ON public.tat_master
  FOR UPDATE TO public
  USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can delete company TAT records" ON public.tat_master
  FOR DELETE TO public
  USING (has_company_access(auth.uid(), company_id) OR has_role(auth.uid(), 'admin'::app_role));
