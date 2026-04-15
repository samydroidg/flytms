
CREATE OR REPLACE FUNCTION public.generate_manifest_number(p_company_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  next_num INTEGER;
  manifest_num TEXT;
BEGIN
  SELECT COALESCE(MAX(
    CASE 
      WHEN manifest_number ~ '^MFST-[0-9]+$' 
      THEN CAST(SUBSTRING(manifest_number FROM 6) AS INTEGER)
      ELSE 0
    END
  ), 0) + 1
  INTO next_num
  FROM public.manifests
  WHERE company_id = p_company_id;
  
  manifest_num := 'MFST-' || LPAD(next_num::TEXT, 5, '0');
  RETURN manifest_num;
END;
$$;
