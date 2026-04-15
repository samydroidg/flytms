
-- Create pod_tokens table for secure token-based POD uploads
CREATE TABLE public.pod_tokens (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lr_id uuid NOT NULL REFERENCES public.lrs(id),
  token uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '30 days'),
  used boolean NOT NULL DEFAULT false,
  used_at timestamp with time zone,
  CONSTRAINT pod_tokens_token_unique UNIQUE (token)
);

-- Enable RLS on pod_tokens
ALTER TABLE public.pod_tokens ENABLE ROW LEVEL SECURITY;

-- Authenticated users with company access can manage tokens
CREATE POLICY "Users can manage pod tokens" ON public.pod_tokens
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM lrs WHERE lrs.id = pod_tokens.lr_id AND has_company_access(auth.uid(), lrs.company_id)
  )
);

-- Allow anonymous SELECT on pod_tokens for token validation via edge function (service role will be used instead)
-- No anonymous policies needed since edge function uses service role

-- Remove anonymous policies from lrs table
DROP POLICY IF EXISTS "Allow anonymous read for POD upload" ON public.lrs;
DROP POLICY IF EXISTS "Allow anonymous LR delivery status update" ON public.lrs;

-- Remove anonymous policies from deliveries table
DROP POLICY IF EXISTS "Allow anonymous delivery upsert" ON public.deliveries;
DROP POLICY IF EXISTS "Allow anonymous delivery update" ON public.deliveries;

-- Remove anonymous policy from pod_uploads table
DROP POLICY IF EXISTS "Allow anonymous POD upload insert" ON public.pod_uploads;

-- Remove anonymous storage policies for pod-uploads bucket
DROP POLICY IF EXISTS "Allow anonymous POD upload to storage" ON storage.objects;
DROP POLICY IF EXISTS "Allow anonymous POD read from storage" ON storage.objects;

-- Create function to generate pod token for an LR
CREATE OR REPLACE FUNCTION public.generate_pod_token(p_lr_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_token uuid;
BEGIN
  -- Generate and insert a new token
  INSERT INTO public.pod_tokens (lr_id)
  VALUES (p_lr_id)
  RETURNING token INTO new_token;
  
  RETURN new_token;
END;
$$;
