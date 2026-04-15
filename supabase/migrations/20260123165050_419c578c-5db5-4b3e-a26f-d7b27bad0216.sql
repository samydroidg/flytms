-- Add claim_amount to lrs table
ALTER TABLE public.lrs 
ADD COLUMN claim_amount numeric DEFAULT 0;

-- Add cost fields to manifests table
ALTER TABLE public.manifests 
ADD COLUMN trip_cost numeric DEFAULT 0,
ADD COLUMN fuel_cost numeric DEFAULT 0,
ADD COLUMN driver_allowance numeric DEFAULT 0,
ADD COLUMN toll_charges numeric DEFAULT 0,
ADD COLUMN other_charges numeric DEFAULT 0,
ADD COLUMN total_distance numeric DEFAULT 0;