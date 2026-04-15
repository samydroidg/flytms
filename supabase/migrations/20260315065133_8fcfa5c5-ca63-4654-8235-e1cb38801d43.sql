ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS pincode text;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS state text;