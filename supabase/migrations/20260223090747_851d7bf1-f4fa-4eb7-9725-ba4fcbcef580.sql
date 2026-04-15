-- Allow anonymous/public users to read pod_tokens for POD upload validation
CREATE POLICY "Public can validate pod tokens"
ON public.pod_tokens
FOR SELECT
USING (true);
