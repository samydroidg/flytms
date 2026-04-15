-- Add additional contact fields to companies table
ALTER TABLE public.companies
ADD COLUMN IF NOT EXISTS contact_person_2 text,
ADD COLUMN IF NOT EXISTS mobile_2 text,
ADD COLUMN IF NOT EXISTS email_2 text,
ADD COLUMN IF NOT EXISTS contact_person_3 text,
ADD COLUMN IF NOT EXISTS mobile_3 text,
ADD COLUMN IF NOT EXISTS email_3 text;

-- Add additional contact fields to consignors table
ALTER TABLE public.consignors
ADD COLUMN IF NOT EXISTS contact_name_2 text,
ADD COLUMN IF NOT EXISTS mobile_2 text,
ADD COLUMN IF NOT EXISTS email_2 text,
ADD COLUMN IF NOT EXISTS contact_name_3 text,
ADD COLUMN IF NOT EXISTS mobile_3 text,
ADD COLUMN IF NOT EXISTS email_3 text;

-- Add additional contact fields to consignees table
ALTER TABLE public.consignees
ADD COLUMN IF NOT EXISTS contact_name_2 text,
ADD COLUMN IF NOT EXISTS mobile_2 text,
ADD COLUMN IF NOT EXISTS email_2 text,
ADD COLUMN IF NOT EXISTS contact_name_3 text,
ADD COLUMN IF NOT EXISTS mobile_3 text,
ADD COLUMN IF NOT EXISTS email_3 text;