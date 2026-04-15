-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create enum for LR types
CREATE TYPE public.lr_type AS ENUM ('to_pay', 'paid', 'tbb');

-- Create enum for delivery status
CREATE TYPE public.delivery_status AS ENUM ('pending', 'delivered', 'partial', 'not_delivered');

-- Companies table
CREATE TABLE public.companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_code TEXT UNIQUE NOT NULL,
    company_name TEXT NOT NULL,
    gst_no TEXT,
    cin_no TEXT,
    address_line_1 TEXT NOT NULL,
    address_line_2 TEXT,
    address_line_3 TEXT,
    pincode TEXT NOT NULL,
    city TEXT,
    state TEXT,
    contact_person TEXT NOT NULL,
    mobile TEXT NOT NULL,
    email TEXT,
    product_type TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- User profiles table
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    dob DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- User roles table (separate for security)
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL DEFAULT 'user',
    UNIQUE (user_id, role)
);

-- User company access table (which companies a user can access)
CREATE TABLE public.user_companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    UNIQUE (user_id, company_id)
);

-- Towns table (company-wise)
CREATE TABLE public.towns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    town_name TEXT NOT NULL,
    state TEXT,
    pincode TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Products table (company-wise)
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    product_name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Consignors table (company-wise)
CREATE TABLE public.consignors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    consignor_code TEXT NOT NULL,
    consignor_name TEXT NOT NULL,
    address TEXT,
    pincode TEXT,
    city TEXT,
    state TEXT,
    gst_no TEXT,
    contact_name TEXT,
    mobile TEXT,
    email TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Consignees table (company-wise)
CREATE TABLE public.consignees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    consignee_code TEXT NOT NULL,
    consignee_name TEXT NOT NULL,
    address TEXT,
    pincode TEXT,
    city TEXT,
    state TEXT,
    gst_no TEXT,
    contact_name TEXT,
    mobile TEXT,
    email TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Rates table (company-wise)
CREATE TABLE public.rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    from_town_id UUID REFERENCES public.towns(id),
    to_town_id UUID REFERENCES public.towns(id),
    product_id UUID REFERENCES public.products(id),
    rate_per_kg DECIMAL(10,2),
    rate_per_box DECIMAL(10,2),
    rate_per_package DECIMAL(10,2),
    effective_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- LRs (Lorry Receipts) table
CREATE TABLE public.lrs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    lr_number TEXT NOT NULL,
    lr_date DATE NOT NULL DEFAULT CURRENT_DATE,
    lr_type lr_type NOT NULL DEFAULT 'to_pay',
    consignor_id UUID REFERENCES public.consignors(id),
    consignee_id UUID REFERENCES public.consignees(id),
    from_town_id UUID REFERENCES public.towns(id),
    to_town_id UUID REFERENCES public.towns(id),
    total_packages INTEGER DEFAULT 0,
    total_weight DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(12,2) DEFAULT 0,
    print_amount BOOLEAN DEFAULT true,
    delivery_status delivery_status DEFAULT 'pending',
    is_cancelled BOOLEAN DEFAULT false,
    cancelled_by UUID,
    cancelled_at TIMESTAMPTZ,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (company_id, lr_number)
);

-- LR Items table
CREATE TABLE public.lr_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lr_id UUID REFERENCES public.lrs(id) ON DELETE CASCADE NOT NULL,
    sr_no INTEGER NOT NULL,
    product_id UUID REFERENCES public.products(id),
    material_description TEXT,
    quantity INTEGER DEFAULT 0,
    weight DECIMAL(10,2) DEFAULT 0,
    rate DECIMAL(10,2) DEFAULT 0,
    amount DECIMAL(12,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Manifests table
CREATE TABLE public.manifests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE NOT NULL,
    manifest_number TEXT NOT NULL,
    manifest_date DATE NOT NULL DEFAULT CURRENT_DATE,
    vehicle_number TEXT,
    driver_name TEXT,
    destination TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (company_id, manifest_number)
);

-- Manifest Items (LRs in manifest)
CREATE TABLE public.manifest_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    manifest_id UUID REFERENCES public.manifests(id) ON DELETE CASCADE NOT NULL,
    lr_id UUID REFERENCES public.lrs(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Deliveries table
CREATE TABLE public.deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lr_id UUID REFERENCES public.lrs(id) ON DELETE CASCADE NOT NULL,
    delivery_date DATE,
    delivered_qty INTEGER,
    receiver_name TEXT,
    status delivery_status DEFAULT 'pending',
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- POD Uploads table
CREATE TABLE public.pod_uploads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lr_id UUID REFERENCES public.lrs(id) ON DELETE CASCADE NOT NULL,
    file_path TEXT NOT NULL,
    file_name TEXT,
    file_type TEXT,
    uploaded_by UUID REFERENCES auth.users(id),
    uploaded_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.towns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consignors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lrs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lr_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.manifest_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pod_uploads ENABLE ROW LEVEL SECURITY;

-- Security definer function to check user role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to check if user has access to company
CREATE OR REPLACE FUNCTION public.has_company_access(_user_id UUID, _company_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_companies
    WHERE user_id = _user_id
      AND company_id = _company_id
  )
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert profiles" ON public.profiles FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin') OR auth.uid() = id);

-- RLS Policies for user_roles
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for user_companies
CREATE POLICY "Admins can manage user companies" ON public.user_companies FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can view own company access" ON public.user_companies FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for companies
CREATE POLICY "Users can view accessible companies" ON public.companies FOR SELECT USING (
    public.has_role(auth.uid(), 'admin') OR 
    public.has_company_access(auth.uid(), id)
);
CREATE POLICY "Admins can manage companies" ON public.companies FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for company-specific tables (towns, products, consignors, consignees, rates)
CREATE POLICY "Users can view company towns" ON public.towns FOR SELECT USING (public.has_company_access(auth.uid(), company_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage towns" ON public.towns FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can insert towns" ON public.towns FOR INSERT WITH CHECK (public.has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can view company products" ON public.products FOR SELECT USING (public.has_company_access(auth.uid(), company_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage products" ON public.products FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can insert products" ON public.products FOR INSERT WITH CHECK (public.has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can view company consignors" ON public.consignors FOR SELECT USING (public.has_company_access(auth.uid(), company_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can manage consignors" ON public.consignors FOR ALL USING (public.has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can view company consignees" ON public.consignees FOR SELECT USING (public.has_company_access(auth.uid(), company_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can manage consignees" ON public.consignees FOR ALL USING (public.has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can view company rates" ON public.rates FOR SELECT USING (public.has_company_access(auth.uid(), company_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage rates" ON public.rates FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for LRs and related
CREATE POLICY "Users can view company LRs" ON public.lrs FOR SELECT USING (public.has_company_access(auth.uid(), company_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can create LRs" ON public.lrs FOR INSERT WITH CHECK (public.has_company_access(auth.uid(), company_id));
CREATE POLICY "Users can update LRs" ON public.lrs FOR UPDATE USING (public.has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can view LR items" ON public.lr_items FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.lrs WHERE lrs.id = lr_items.lr_id AND (public.has_company_access(auth.uid(), lrs.company_id) OR public.has_role(auth.uid(), 'admin')))
);
CREATE POLICY "Users can manage LR items" ON public.lr_items FOR ALL USING (
    EXISTS (SELECT 1 FROM public.lrs WHERE lrs.id = lr_items.lr_id AND public.has_company_access(auth.uid(), lrs.company_id))
);

CREATE POLICY "Users can view company manifests" ON public.manifests FOR SELECT USING (public.has_company_access(auth.uid(), company_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can manage manifests" ON public.manifests FOR ALL USING (public.has_company_access(auth.uid(), company_id));

CREATE POLICY "Users can view manifest items" ON public.manifest_items FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.manifests WHERE manifests.id = manifest_items.manifest_id AND (public.has_company_access(auth.uid(), manifests.company_id) OR public.has_role(auth.uid(), 'admin')))
);
CREATE POLICY "Users can manage manifest items" ON public.manifest_items FOR ALL USING (
    EXISTS (SELECT 1 FROM public.manifests WHERE manifests.id = manifest_items.manifest_id AND public.has_company_access(auth.uid(), manifests.company_id))
);

CREATE POLICY "Users can view deliveries" ON public.deliveries FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.lrs WHERE lrs.id = deliveries.lr_id AND (public.has_company_access(auth.uid(), lrs.company_id) OR public.has_role(auth.uid(), 'admin')))
);
CREATE POLICY "Users can manage deliveries" ON public.deliveries FOR ALL USING (
    EXISTS (SELECT 1 FROM public.lrs WHERE lrs.id = deliveries.lr_id AND public.has_company_access(auth.uid(), lrs.company_id))
);

CREATE POLICY "Users can view POD uploads" ON public.pod_uploads FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.lrs WHERE lrs.id = pod_uploads.lr_id AND (public.has_company_access(auth.uid(), lrs.company_id) OR public.has_role(auth.uid(), 'admin')))
);
CREATE POLICY "Users can manage POD uploads" ON public.pod_uploads FOR ALL USING (
    EXISTS (SELECT 1 FROM public.lrs WHERE lrs.id = pod_uploads.lr_id AND public.has_company_access(auth.uid(), lrs.company_id))
);

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, username, dob)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'first_name', 'User'),
    COALESCE(NEW.raw_user_meta_data ->> 'last_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'username', NEW.email),
    COALESCE((NEW.raw_user_meta_data ->> 'dob')::DATE, CURRENT_DATE)
  );
  -- Default role is user
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to generate company code
CREATE OR REPLACE FUNCTION public.generate_company_code(company_name TEXT)
RETURNS TEXT
LANGUAGE plpgsql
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

-- Function to generate LR number
CREATE OR REPLACE FUNCTION public.generate_lr_number(p_company_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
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

-- Function to generate manifest number
CREATE OR REPLACE FUNCTION public.generate_manifest_number(p_company_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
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

-- Create storage bucket for POD uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('pod-uploads', 'pod-uploads', false);

-- Storage policies
CREATE POLICY "Authenticated users can upload POD" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'pod-uploads');
CREATE POLICY "Users can view POD uploads" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'pod-uploads');
CREATE POLICY "Users can update own POD uploads" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'pod-uploads');
CREATE POLICY "Users can delete own POD uploads" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'pod-uploads');