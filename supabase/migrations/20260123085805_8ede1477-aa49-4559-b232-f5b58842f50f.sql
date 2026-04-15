-- Add additional LR fields for invoice and e-way bill details
ALTER TABLE public.lrs
ADD COLUMN IF NOT EXISTS invoice_no TEXT,
ADD COLUMN IF NOT EXISTS invoice_date DATE,
ADD COLUMN IF NOT EXISTS invoice_amount NUMERIC(12,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS eway_bill_no TEXT,
ADD COLUMN IF NOT EXISTS remarks TEXT;