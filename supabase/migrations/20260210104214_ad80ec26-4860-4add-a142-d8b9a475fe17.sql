
-- Add district column to towns table
ALTER TABLE public.towns ADD COLUMN IF NOT EXISTS district text;

-- Add od_charges column to rates table for OD Location Charges
ALTER TABLE public.rates ADD COLUMN IF NOT EXISTS od_charges numeric;
