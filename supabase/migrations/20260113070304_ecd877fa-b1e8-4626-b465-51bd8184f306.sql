-- Fix function search path for generate_company_code
CREATE OR REPLACE FUNCTION public.generate_company_code(company_name TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  prefix TEXT;
  next_num INTEGER;
  code TEXT;
BEGIN
  prefix := UPPER(LEFT(REGEXP_REPLACE(company_name, '[^a-zA-Z]', '', 'g'), 3));
  IF LENGTH(prefix) < 3 THEN
    prefix := RPAD(prefix, 3, 'X');
  END IF;
  
  SELECT COALESCE(MAX(CAST(RIGHT(company_code, 5) AS INTEGER)), 0) + 1
  INTO next_num
  FROM public.companies
  WHERE LEFT(company_code, 3) = prefix;
  
  code := prefix || LPAD(next_num::TEXT, 5, '0');
  RETURN code;
END;
$$;

-- Fix function search path for generate_lr_number
CREATE OR REPLACE FUNCTION public.generate_lr_number(p_company_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  company_prefix TEXT;
  next_num INTEGER;
  lr_num TEXT;
BEGIN
  SELECT LEFT(company_code, 2)
  INTO company_prefix
  FROM public.companies
  WHERE id = p_company_id;
  
  SELECT COALESCE(MAX(CAST(SPLIT_PART(lr_number, '/', 2) AS INTEGER)), 0) + 1
  INTO next_num
  FROM public.lrs
  WHERE company_id = p_company_id;
  
  lr_num := company_prefix || '/' || LPAD(next_num::TEXT, 5, '0');
  RETURN lr_num;
END;
$$;

-- Fix function search path for generate_manifest_number
CREATE OR REPLACE FUNCTION public.generate_manifest_number(p_company_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  company_prefix TEXT;
  next_num INTEGER;
  manifest_num TEXT;
BEGIN
  SELECT LEFT(company_code, 2)
  INTO company_prefix
  FROM public.companies
  WHERE id = p_company_id;
  
  SELECT COALESCE(MAX(CAST(SPLIT_PART(manifest_number, '/M', 2) AS INTEGER)), 0) + 1
  INTO next_num
  FROM public.manifests
  WHERE company_id = p_company_id;
  
  manifest_num := company_prefix || '/M' || LPAD(next_num::TEXT, 5, '0');
  RETURN manifest_num;
END;
$$;