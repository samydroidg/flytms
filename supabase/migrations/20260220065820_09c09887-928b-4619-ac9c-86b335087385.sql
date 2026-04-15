
-- Phase 1: Add name_hi columns (non-destructive, nullable)
ALTER TABLE public.consignors ADD COLUMN IF NOT EXISTS name_hi TEXT;
ALTER TABLE public.consignees ADD COLUMN IF NOT EXISTS name_hi TEXT;
ALTER TABLE public.towns ADD COLUMN IF NOT EXISTS name_hi TEXT;
