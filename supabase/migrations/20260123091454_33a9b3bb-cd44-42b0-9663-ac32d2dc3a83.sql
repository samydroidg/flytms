-- Add text columns for location names in rates table
ALTER TABLE public.rates 
ADD COLUMN IF NOT EXISTS from_location TEXT,
ADD COLUMN IF NOT EXISTS to_location TEXT;

-- Drop foreign key constraints if they exist (towns will no longer be used)
ALTER TABLE public.rates DROP CONSTRAINT IF EXISTS rates_from_town_id_fkey;
ALTER TABLE public.rates DROP CONSTRAINT IF EXISTS rates_to_town_id_fkey;