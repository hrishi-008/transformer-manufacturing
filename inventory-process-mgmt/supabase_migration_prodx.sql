-- ============================================================
-- PRO-DX corrections — migration
-- Generated 2026-09-10 alongside the owner's answers.
--
-- 1. Creates production_entries. It was RLS-altered at supabase_schema.sql:234 and
--    seeded with 188 INSERTs, but never actually created — so a fresh run of
--    supabase_schema.sql fails at that line. This is audit item G1.
-- 2. Creates vendor_receipts: finished units and materials bought in from outside
--    vendors, which enter a stock without passing through any production stage.
--    In the sheet these are the nine hand-typed "+N" constants.
--
-- 3. Creates stock_adjustments (2026-10-18): stock-count corrections and removals.
--
-- Safe to run more than once.
-- ============================================================

-- ─── production_entries (the missing table) ──────────────────────────────────
CREATE TABLE IF NOT EXISTS production_entries (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id            UUID REFERENCES tenants(id) ON DELETE CASCADE,
  production_line_name TEXT NOT NULL,
  entry_date           DATE NOT NULL,
  stage_key            TEXT NOT NULL,
  kva_rating           INTEGER NOT NULL,
  quantity             NUMERIC NOT NULL DEFAULT 0,
  notes                TEXT,
  created_by           UUID REFERENCES profiles(id),
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS production_entries_lookup
  ON production_entries (tenant_id, production_line_name, entry_date);

-- ─── vendor_receipts (bought in, not made) ───────────────────────────────────
-- wip_key names the stock the purchase lands in: WIP_JOBS for a finished
-- transformer bought from another maker, WIP_LV_BARE for bought-in wire, and so on.
-- Kept separate from production_entries on purpose: a purchase is not production,
-- and lumping them together is what made the sheet's "+N" constants unreadable.
CREATE TABLE IF NOT EXISTS vendor_receipts (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id            UUID REFERENCES tenants(id) ON DELETE CASCADE,
  production_line_name TEXT NOT NULL,
  receipt_date         DATE NOT NULL,
  wip_key              TEXT NOT NULL,
  kva_rating           INTEGER NOT NULL,
  quantity             NUMERIC NOT NULL DEFAULT 0,
  vendor               TEXT NOT NULL,
  notes                TEXT,
  created_by           UUID REFERENCES profiles(id),
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS vendor_receipts_lookup
  ON vendor_receipts (tenant_id, production_line_name, receipt_date);

-- ─── stock_adjustments (counted, sent out, scrapped) ────────────────────────
-- The live sheet's other hand-typed "+N / -N": month-end physical-count corrections
-- and removals (CCA or finished jobs sent out, coils scrapped). Signed quantity.
-- Added 2026-10-18 with the live workbook (Production Sheet 12.10.26).
CREATE TABLE IF NOT EXISTS stock_adjustments (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id            UUID REFERENCES tenants(id) ON DELETE CASCADE,
  production_line_name TEXT NOT NULL,
  adjustment_date      DATE NOT NULL,
  wip_key              TEXT NOT NULL,
  kva_rating           INTEGER NOT NULL,
  quantity             NUMERIC NOT NULL,
  kind                 TEXT NOT NULL DEFAULT 'stock_count'
                       CHECK (kind IN ('stock_count', 'removal')),
  notes                TEXT NOT NULL,
  created_by           UUID REFERENCES profiles(id),
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS stock_adjustments_lookup
  ON stock_adjustments (tenant_id, production_line_name, adjustment_date);

-- ─── RLS, matching the tenant_isolation pattern used by every other table ────
ALTER TABLE production_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_receipts    ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_adjustments  ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['production_entries', 'vendor_receipts', 'stock_adjustments'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS "tenant_isolation" ON %I', tbl);
    EXECUTE format(
      'CREATE POLICY "tenant_isolation" ON %I
       FOR ALL USING (tenant_id = current_tenant_id())
       WITH CHECK (tenant_id = current_tenant_id())',
      tbl
    );
  END LOOP;
END $$;
