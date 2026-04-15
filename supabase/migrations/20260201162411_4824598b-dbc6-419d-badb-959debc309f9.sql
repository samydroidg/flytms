-- Add other charges columns to LRs table
ALTER TABLE public.lrs 
ADD COLUMN other_charges_type TEXT DEFAULT NULL,
ADD COLUMN other_charges NUMERIC DEFAULT 0;