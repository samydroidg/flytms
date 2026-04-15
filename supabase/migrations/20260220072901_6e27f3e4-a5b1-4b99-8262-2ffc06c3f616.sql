-- Create consignor_share_tokens table for shareable POD tracking links
CREATE TABLE IF NOT EXISTS public.consignor_share_tokens (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  consignor_id uuid NOT NULL,
  company_id uuid NOT NULL,
  token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT (now() + interval '365 days'),
  is_active boolean DEFAULT true,
  label text
);

ALTER TABLE public.consignor_share_tokens ENABLE ROW LEVEL SECURITY;

-- Authenticated users can manage their company's share tokens
CREATE POLICY "Users can manage consignor share tokens"
  ON public.consignor_share_tokens
  FOR ALL
  USING (has_company_access(auth.uid(), company_id))
  WITH CHECK (has_company_access(auth.uid(), company_id));

-- Public can read active tokens (needed for public tracking page)
CREATE POLICY "Public can read active share tokens"
  ON public.consignor_share_tokens
  FOR SELECT
  USING (is_active = true AND expires_at > now());

-- Allow public read of LRs for tracking (via token validation in app logic)
CREATE POLICY "Public can view lrs for tracking"
  ON public.lrs
  FOR SELECT
  USING (true);

-- Allow public read of consignors for tracking
CREATE POLICY "Public can view consignors for tracking"
  ON public.consignors
  FOR SELECT
  USING (true);

-- Allow public read of pod_uploads for tracking
CREATE POLICY "Public can view pod uploads for tracking"
  ON public.pod_uploads
  FOR SELECT
  USING (true);

-- Allow public read of towns for tracking
CREATE POLICY "Public can view towns for tracking"
  ON public.towns
  FOR SELECT
  USING (true);

-- Allow public read of companies for tracking
CREATE POLICY "Public can view companies for tracking"
  ON public.companies
  FOR SELECT
  USING (true);
