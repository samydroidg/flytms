
-- Add end_date column to rates table
ALTER TABLE public.rates ADD COLUMN IF NOT EXISTS end_date date;
