-- ============================================================
-- FIX: Signup 500 Error — RLS Policy Fix + Trigger Repair
-- Run this ENTIRE script in the Supabase SQL Editor
-- Dashboard → SQL Editor → New Query → Paste → Run
-- ============================================================

-- STEP 1: Fix tenants table
-- RLS was enabled but no INSERT policy existed,
-- so the signup trigger couldn't create a new tenant row.
-- ============================================================
DROP POLICY IF EXISTS "tenant_isolation" ON tenants;

CREATE POLICY "tenants_insert_allow" ON tenants
  FOR INSERT WITH CHECK (true);

CREATE POLICY "tenants_select_own" ON tenants
  FOR SELECT USING (id = current_tenant_id());

CREATE POLICY "tenants_update_own" ON tenants
  FOR UPDATE USING (id = current_tenant_id())
  WITH CHECK (id = current_tenant_id());


-- STEP 2: Fix profiles table
-- The original policy only allowed SELECT for own profile,
-- but the trigger also needs to INSERT a new profile on signup.
-- ============================================================
DROP POLICY IF EXISTS "own_profile" ON profiles;

CREATE POLICY "profiles_insert_allow" ON profiles
  FOR INSERT WITH CHECK (true);

CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());


-- STEP 3: Recreate the trigger function with SECURITY DEFINER
-- and explicit schema references (public.*) to bypass RLS properly.
-- ============================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_tenant_id UUID;
  tenant_slug   TEXT;
BEGIN
  -- Build a URL-safe slug from the email prefix + first 6 chars of the new user's ID
  tenant_slug := lower(
    regexp_replace(split_part(NEW.email, '@', 1), '[^a-z0-9]', '-', 'g')
  ) || '-' || substring(NEW.id::text, 1, 6);

  -- Create the tenant row
  INSERT INTO public.tenants (name, slug)
  VALUES (split_part(NEW.email, '@', 1), tenant_slug)
  RETURNING id INTO new_tenant_id;

  -- Create the user profile (admin role for first user)
  INSERT INTO public.profiles (id, tenant_id, full_name, role)
  VALUES (
    NEW.id,
    new_tenant_id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    'admin'
  );

  -- Seed default kVA ratings for this tenant
  INSERT INTO public.kva_ratings (tenant_id, value, display_label, sort_order)
  VALUES
    (new_tenant_id, 10,  '10 kVA',  1),
    (new_tenant_id, 16,  '16 kVA',  2),
    (new_tenant_id, 25,  '25 kVA',  3),
    (new_tenant_id, 63,  '63 kVA',  4),
    (new_tenant_id, 100, '100 kVA', 5),
    (new_tenant_id, 200, '200 kVA', 6),
    (new_tenant_id, 315, '315 kVA', 7),
    (new_tenant_id, 500, '500 kVA', 8);

  -- Seed default production lines
  INSERT INTO public.production_lines (tenant_id, name)
  VALUES
    (new_tenant_id, 'Chintamani'),
    (new_tenant_id, 'Sumesh Engineers');

  -- Seed default process stages (correct manufacturing order)
  INSERT INTO public.process_stages (tenant_id, name, sequence_order)
  VALUES
    (new_tenant_id, 'CORE',               1),
    (new_tenant_id, 'LV BARE',            2),
    (new_tenant_id, 'LV DPC',             3),
    (new_tenant_id, 'LV WINDING',         4),
    (new_tenant_id, 'HV WIRE SEM',        5),
    (new_tenant_id, 'HV WINDING',         6),
    (new_tenant_id, 'CORE COIL ASSEMBLY', 7),
    (new_tenant_id, 'MS PLATE (BEND)',    8),
    (new_tenant_id, 'MS TANK',            9),
    (new_tenant_id, 'TANKING',           10),
    (new_tenant_id, 'DISPATCH',          11);

  -- Seed default DISCOMs (Gujarat electricity boards)
  INSERT INTO public.discoms (tenant_id, name, state)
  VALUES
    (new_tenant_id, 'PGVCL', 'Gujarat'),
    (new_tenant_id, 'MGVCL', 'Gujarat'),
    (new_tenant_id, 'UGVCL', 'Gujarat'),
    (new_tenant_id, 'DGVCL', 'Gujarat');

  RETURN NEW;
END;
$$;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- STEP 4: Also disable email confirmation requirement
-- (Supabase requires email confirmation by default; disable for testing)
-- Go to: Authentication → Settings → Email Auth → turn off "Enable email confirmations"
-- OR run this (only works with service role, skip if it errors):
-- UPDATE auth.config SET confirm_email = false WHERE id = 1;

-- ============================================================
-- DONE. Now try signing up again in the app.
-- ============================================================
