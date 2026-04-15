-- Allow super admin to delete LRs
CREATE POLICY "Super admin can delete LRs"
ON public.lrs
FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Allow super admin to delete LR items
CREATE POLICY "Super admin can delete LR items"
ON public.lr_items
FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Allow super admin to delete manifest items for super admin
CREATE POLICY "Super admin can delete manifest items"
ON public.manifest_items
FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Allow super admin to delete manifests
CREATE POLICY "Super admin can delete manifests"
ON public.manifests
FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Allow super admin to delete deliveries
CREATE POLICY "Super admin can delete deliveries"
ON public.deliveries
FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Allow super admin to delete invoice items
CREATE POLICY "Super admin can delete invoice items"
ON public.invoice_items
FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Allow super admin to delete POD uploads
CREATE POLICY "Super admin can delete pod uploads"
ON public.pod_uploads
FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Allow super admin to delete POD tokens
CREATE POLICY "Super admin can delete pod tokens"
ON public.pod_tokens
FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));