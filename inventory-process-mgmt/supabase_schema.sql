-- ============================================================
-- TRANSFORMER MANUFACTURING SaaS — Supabase Schema
-- Run this in the Supabase SQL editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TENANTS & USERS
-- ============================================================
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  settings JSONB DEFAULT '{}'
);

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  full_name TEXT,
  role TEXT DEFAULT 'operator' CHECK (role IN ('admin', 'manager', 'operator')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- REFERENCE / LOOKUP TABLES
-- ============================================================
CREATE TABLE kva_ratings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  value INTEGER NOT NULL,  -- 10, 16, 25, 63, 100, 200, 315, 500
  display_label TEXT,
  sort_order INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE production_lines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,  -- Chintamani, Sumesh Engineers, etc.
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE process_stages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,  -- CORE, LV BARE, LV DPC, LV WINDING, etc.
  sequence_order INTEGER NOT NULL,
  stage_type TEXT DEFAULT 'internal' CHECK (stage_type IN ('internal', 'subcontract')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE discoms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,  -- PGVCL, MGVCL, UGVCL, DGVCL
  state TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE vendors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,  -- Patel Eng, Powertech, Namison, CTPL
  contact TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INVENTORY MODULE
-- ============================================================
CREATE TABLE items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  sr_no INTEGER,
  name TEXT NOT NULL,
  description TEXT,
  unit TEXT,  -- Nos, Kgs, ltrs, Set
  category TEXT DEFAULT 'GENERAL',
  applicable_kva TEXT DEFAULT 'ALL',  -- 'ALL' or specific like '200', '500'
  opening_balance NUMERIC DEFAULT 0,
  reorder_level NUMERIC DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Per-item, per-kVA requirement (how many needed per transformer job)
CREATE TABLE item_kva_requirements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  item_id UUID REFERENCES items(id) ON DELETE CASCADE,
  kva_rating_id UUID REFERENCES kva_ratings(id) ON DELETE CASCADE,
  req_per_job NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(item_id, kva_rating_id)
);

-- Material Receipts (INWARD)
CREATE TABLE inward_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  item_id UUID REFERENCES items(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  quantity NUMERIC NOT NULL DEFAULT 0,
  supplier TEXT,
  invoice_no TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Material Issues (ISSUE / Consumption)
CREATE TABLE issue_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  item_id UUID REFERENCES items(id) ON DELETE CASCADE,
  kva_rating_id UUID REFERENCES kva_ratings(id),
  entry_date DATE NOT NULL,
  quantity NUMERIC NOT NULL DEFAULT 0,
  job_ref TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PRODUCTION MODULE
-- ============================================================
CREATE TABLE production_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  production_line_id UUID REFERENCES production_lines(id),
  process_stage_id UUID REFERENCES process_stages(id),
  kva_rating_id UUID REFERENCES kva_ratings(id),
  entry_date DATE NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Aluminium Wire Rod Tracking
CREATE TABLE al_rod_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('receipt', 'consumption', 'dispatch')),
  wire_type TEXT,  -- 'LV BARE', 'HV BARE', 'raw_rod'
  kva_rating_id UUID REFERENCES kva_ratings(id),
  quantity_kg NUMERIC NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INSPECTION MODULE
-- ============================================================
CREATE TABLE inspections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  kva_rating_id UUID REFERENCES kva_ratings(id),
  discom_id UUID REFERENCES discoms(id),
  qty_offered INTEGER DEFAULT 0,
  qty_good INTEGER DEFAULT 0,
  qty_ng INTEGER DEFAULT 0,
  inspection_type TEXT DEFAULT 'INSPECTION' CHECK (inspection_type IN ('INSPECTION', 'IC')),
  ic_date DATE,
  qty_ok INTEGER DEFAULT 0,
  qty_out INTEGER DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vendor Dispatches
CREATE TABLE dispatches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  vendor_id UUID REFERENCES vendors(id),
  kva_rating_id UUID REFERENCES kva_ratings(id),
  dispatch_date DATE NOT NULL,
  qty_sets INTEGER DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ORDERS / TENDERS MODULE
-- ============================================================
CREATE TABLE tenders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  tn_no TEXT,
  bid_date DATE,
  status TEXT DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'WON', 'LOST', 'PARTIAL')),
  notes TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE tender_lines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tender_id UUID REFERENCES tenders(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  kva_rating_id UUID REFERENCES kva_ratings(id),
  quote_qty INTEGER DEFAULT 0,
  offered_qty INTEGER DEFAULT 0,
  allotted_qty INTEGER DEFAULT 0,
  selling_price NUMERIC DEFAULT 0,
  end_cost_gst NUMERIC DEFAULT 0,
  total_amount NUMERIC DEFAULT 0,
  bg_amount NUMERIC DEFAULT 0
);

CREATE TABLE discom_allocations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tender_line_id UUID REFERENCES tender_lines(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  discom_id UUID REFERENCES discoms(id),
  allocated_qty INTEGER DEFAULT 0,
  weekly_rate NUMERIC DEFAULT 0
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE kva_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE process_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE discoms ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_kva_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE inward_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE issue_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE al_rod_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatches ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenders ENABLE ROW LEVEL SECURITY;
ALTER TABLE tender_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE discom_allocations ENABLE ROW LEVEL SECURITY;

-- Helper function: get current user's tenant_id
CREATE OR REPLACE FUNCTION current_tenant_id()
RETURNS UUID AS $$
  SELECT tenant_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE SQL SECURITY DEFINER;

-- RLS policies — each user sees only their tenant's data
DO $$
DECLARE
  tbl TEXT;
  tbls TEXT[] := ARRAY[
    'kva_ratings','production_lines','process_stages','discoms','vendors',
    'items','item_kva_requirements','inward_entries','issue_entries',
    'production_entries','al_rod_entries','inspections','dispatches',
    'tenders','tender_lines','discom_allocations'
  ];
BEGIN
  FOREACH tbl IN ARRAY tbls LOOP
    EXECUTE format(
      'CREATE POLICY "tenant_isolation" ON %I
       FOR ALL USING (tenant_id = current_tenant_id())
       WITH CHECK (tenant_id = current_tenant_id())',
       tbl
    );
  END LOOP;
END $$;

-- Profiles: users see their own profile
CREATE POLICY "own_profile" ON profiles
  FOR ALL USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ============================================================
-- TRIGGER: auto-create profile & tenant on sign-up
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_tenant_id UUID;
  tenant_slug TEXT;
BEGIN
  -- Create slug from email
  tenant_slug := lower(regexp_replace(split_part(NEW.email, '@', 1), '[^a-z0-9]', '-', 'g'))
    || '-' || substring(NEW.id::text, 1, 6);
  
  -- Create tenant
  INSERT INTO tenants (name, slug)
  VALUES (split_part(NEW.email, '@', 1), tenant_slug)
  RETURNING id INTO new_tenant_id;
  
  -- Create profile
  INSERT INTO profiles (id, tenant_id, full_name, role)
  VALUES (NEW.id, new_tenant_id, NEW.raw_user_meta_data->>'full_name', 'admin');
  
  -- Seed default kVA ratings
  INSERT INTO kva_ratings (tenant_id, value, display_label, sort_order)
  VALUES
    (new_tenant_id, 10, '10 kVA', 1),
    (new_tenant_id, 16, '16 kVA', 2),
    (new_tenant_id, 25, '25 kVA', 3),
    (new_tenant_id, 63, '63 kVA', 4),
    (new_tenant_id, 100, '100 kVA', 5),
    (new_tenant_id, 200, '200 kVA', 6),
    (new_tenant_id, 315, '315 kVA', 7),
    (new_tenant_id, 500, '500 kVA', 8);
  
  -- Seed default production lines
  INSERT INTO production_lines (tenant_id, name)
  VALUES
    (new_tenant_id, 'Chintamani'),
    (new_tenant_id, 'Sumesh Engineers');
  
  -- Seed default process stages
  INSERT INTO process_stages (tenant_id, name, sequence_order)
  VALUES
    (new_tenant_id, 'CORE', 1),
    (new_tenant_id, 'LV BARE', 2),
    (new_tenant_id, 'LV DPC', 3),
    (new_tenant_id, 'LV WINDING', 4),
    (new_tenant_id, 'HV WIRE SEM', 5),
    (new_tenant_id, 'HV WINDING', 6),
    (new_tenant_id, 'CORE COIL ASSEMBLY', 7),
    (new_tenant_id, 'MS PLATE (BEND)', 8),
    (new_tenant_id, 'MS TANK', 9),
    (new_tenant_id, 'TANKING', 10),
    (new_tenant_id, 'DISPATCH', 11);
  
  -- Seed default DISCOMs
  INSERT INTO discoms (tenant_id, name, state)
  VALUES
    (new_tenant_id, 'PGVCL', 'Gujarat'),
    (new_tenant_id, 'MGVCL', 'Gujarat'),
    (new_tenant_id, 'UGVCL', 'Gujarat'),
    (new_tenant_id, 'DGVCL', 'Gujarat');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- USEFUL VIEWS
-- ============================================================

-- Current stock balance per item
CREATE OR REPLACE VIEW item_balances AS
SELECT
  i.id,
  i.tenant_id,
  i.sr_no,
  i.name,
  i.description,
  i.unit,
  i.category,
  i.applicable_kva,
  i.opening_balance,
  i.reorder_level,
  COALESCE(SUM(inv.quantity), 0) AS total_inward,
  COALESCE(SUM(iss.quantity), 0) AS total_issued,
  i.opening_balance + COALESCE(SUM(inv.quantity), 0) - COALESCE(SUM(iss.quantity), 0) AS closing_balance
FROM items i
LEFT JOIN inward_entries inv ON inv.item_id = i.id
LEFT JOIN issue_entries iss ON iss.item_id = i.id
WHERE i.is_active = TRUE
GROUP BY i.id, i.tenant_id, i.sr_no, i.name, i.description, i.unit,
  i.category, i.applicable_kva, i.opening_balance, i.reorder_level;
