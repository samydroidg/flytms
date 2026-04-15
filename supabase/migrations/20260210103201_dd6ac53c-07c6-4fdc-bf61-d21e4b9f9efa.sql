
-- Add region column to towns table
ALTER TABLE public.towns ADD COLUMN IF NOT EXISTS region text;
