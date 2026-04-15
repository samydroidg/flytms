-- Drop the existing policy that doesn't have WITH CHECK
DROP POLICY IF EXISTS "Users can manage invoice items" ON public.invoice_items;

-- Create separate policies for proper INSERT handling
CREATE POLICY "Users can insert invoice items"
ON public.invoice_items
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM invoices
    WHERE invoices.id = invoice_items.invoice_id
    AND has_company_access(auth.uid(), invoices.company_id)
  )
);

CREATE POLICY "Users can update invoice items"
ON public.invoice_items
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM invoices
    WHERE invoices.id = invoice_items.invoice_id
    AND has_company_access(auth.uid(), invoices.company_id)
  )
);

CREATE POLICY "Users can delete invoice items"
ON public.invoice_items
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM invoices
    WHERE invoices.id = invoice_items.invoice_id
    AND has_company_access(auth.uid(), invoices.company_id)
  )
);