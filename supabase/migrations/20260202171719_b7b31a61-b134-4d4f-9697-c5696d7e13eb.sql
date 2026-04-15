-- Add package_type column to lrs table to store the type of packaging
ALTER TABLE public.lrs ADD COLUMN IF NOT EXISTS package_type text DEFAULT 'Box';

-- Add cancelled_reason column to store why an LR was cancelled
ALTER TABLE public.lrs ADD COLUMN IF NOT EXISTS cancelled_reason text;
