
-- Add vendor_type to vendors table
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS vendor_type text DEFAULT NULL;

-- Add load_type and local_carting_agent_id to lrs table
ALTER TABLE public.lrs ADD COLUMN IF NOT EXISTS load_type text DEFAULT NULL;
ALTER TABLE public.lrs ADD COLUMN IF NOT EXISTS local_carting_agent_id uuid DEFAULT NULL;
