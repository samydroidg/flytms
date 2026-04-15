-- Create super-admin function that grants access to ALL companies for specific users
CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = _user_id
      AND LOWER(p.username) = 'nmurjhani'
  )
$$;

-- Add must_reset_password column to profiles for tracking first login
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS must_reset_password boolean DEFAULT false;

-- Add is_first_login column to track if this is user's first login
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_first_login boolean DEFAULT true;

-- Update existing nmurjhani user to not require password reset
UPDATE public.profiles 
SET must_reset_password = false, is_first_login = false 
WHERE LOWER(username) = 'nmurjhani';

-- Update has_company_access function to include super admin check
CREATE OR REPLACE FUNCTION public.has_company_access(_user_id uuid, _company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    is_super_admin(_user_id) OR
    EXISTS (
      SELECT 1
      FROM public.user_companies
      WHERE user_id = _user_id
        AND company_id = _company_id
    )
$$;