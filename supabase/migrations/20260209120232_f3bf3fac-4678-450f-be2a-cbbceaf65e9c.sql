-- Reduce POD token expiration from 30 days to 7 days
ALTER TABLE public.pod_tokens ALTER COLUMN expires_at SET DEFAULT (now() + interval '7 days');

-- Update the generate_pod_token function to use 7-day expiration
CREATE OR REPLACE FUNCTION public.generate_pod_token(p_lr_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_token uuid;
BEGIN
  INSERT INTO public.pod_tokens (lr_id, expires_at)
  VALUES (p_lr_id, now() + interval '7 days')
  RETURNING token INTO new_token;
  
  RETURN new_token;
END;
$$;