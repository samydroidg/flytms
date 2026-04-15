-- Fix generate_lr_number function to handle old random LR numbers without '/' separator
CREATE OR REPLACE FUNCTION public.generate_lr_number(p_company_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  company_prefix TEXT;
  next_num INTEGER;
  lr_num TEXT;
BEGIN
  -- Use lr_prefix if set, otherwise use first 3 chars of company_code
  SELECT COALESCE(lr_prefix, LEFT(company_code, 3))
  INTO company_prefix
  FROM public.companies
  WHERE id = p_company_id;
  
  -- Only count LRs that have the new format (contain '/')
  -- This ignores old random-number LRs that don't have the prefix/number format
  SELECT COALESCE(MAX(
    CASE 
      WHEN lr_number LIKE '%/%' THEN CAST(SPLIT_PART(lr_number, '/', 2) AS INTEGER)
      ELSE 0
    END
  ), 0) + 1
  INTO next_num
  FROM public.lrs
  WHERE company_id = p_company_id
    AND lr_number LIKE '%/%';
  
  lr_num := company_prefix || '/' || LPAD(next_num::TEXT, 5, '0');
  RETURN lr_num;
END;
$function$;