
-- Add rate_type column to rates table
ALTER TABLE public.rates ADD COLUMN IF NOT EXISTS rate_type text DEFAULT 'per_kg_town';

-- Add consignor_id column to rates table (nullable, references consignors)
ALTER TABLE public.rates ADD COLUMN IF NOT EXISTS consignor_id uuid REFERENCES public.consignors(id);

-- Add region column for region-wise rates
ALTER TABLE public.rates ADD COLUMN IF NOT EXISTS region text;
