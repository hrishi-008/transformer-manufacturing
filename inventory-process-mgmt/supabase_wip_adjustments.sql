-- ============================================================
-- WIP ADJUSTMENTS TABLE (optional for future use)
-- The current architecture stores historical adjustments in seedData.js
-- and applies them purely in the frontend formula engine.
-- This table is for future admin UI to manage manual WIP corrections.
-- ============================================================

-- Run in Supabase SQL Editor ONLY if you want to persist adjustments to DB.
-- Currently not required — adjustments are baked into seedData.js.

CREATE TABLE IF NOT EXISTS wip_adjustments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  production_line TEXT NOT NULL,       -- 'Chintamani' or 'Sumesh Engineers'
  entry_date DATE NOT NULL,
  wip_key TEXT NOT NULL,               -- 'WIP_JOBS', 'WIP_CORE', etc.
  kva_rating INTEGER NOT NULL,         -- 10, 16, 25, 63, 100
  adjustment NUMERIC NOT NULL DEFAULT 0,  -- positive = add, negative = subtract
  reason TEXT,                         -- explanation for the manual correction
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tenant_id, production_line, entry_date, wip_key, kva_rating)
);

ALTER TABLE wip_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON wip_adjustments
  FOR ALL USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());
