-- ============================================================
-- supabase_seed.sql
-- Run in Supabase SQL Editor to prefill the items master and production lines.
--
-- 18 Oct 2026: the 186 production_entries INSERTs that used to be here were removed.
-- They were 2025 PRO-DX history. Production history now ships inside the app
-- (src/lib/seedData.js, from the live workbook), and the database holds only what is
-- keyed in the app after the sheet's last day. Loading sheet history here as well
-- would count it twice.
-- 1. First run: SELECT id FROM tenants LIMIT 1;
-- 2. Replace REPLACE_WITH_YOUR_TENANT_ID with your actual UUID
-- ============================================================

-- ── Schema Compatibility Adjustments ──────────────────────────────────
ALTER TABLE production_entries ADD COLUMN IF NOT EXISTS production_line_name TEXT;
ALTER TABLE production_entries ADD COLUMN IF NOT EXISTS stage_key TEXT;
ALTER TABLE production_entries ADD COLUMN IF NOT EXISTS kva_rating INTEGER;
ALTER TABLE al_rod_entries ADD COLUMN IF NOT EXISTS date DATE;
ALTER TABLE al_rod_entries ADD COLUMN IF NOT EXISTS kva_rating INTEGER;
ALTER TABLE inspections ADD COLUMN IF NOT EXISTS date DATE;
ALTER TABLE inspections ADD COLUMN IF NOT EXISTS discom TEXT;
ALTER TABLE inspections ADD COLUMN IF NOT EXISTS kva INTEGER;
ALTER TABLE inspections ADD COLUMN IF NOT EXISTS pass_rate NUMERIC;
ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS date DATE;
ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS vendor TEXT;
ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS kva INTEGER;
ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS sets_dispatched INTEGER;

CREATE TABLE IF NOT EXISTS ic_certificates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  discom TEXT,
  kva INTEGER,
  ic_number TEXT,
  qty_ok INTEGER DEFAULT 0,
  qty_out INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$
DECLARE
  v_tenant_id UUID := 'REPLACE_WITH_YOUR_TENANT_ID';
BEGIN

-- Items from Stock Production Register (102 items)
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ALLUMINIUM  MEMBER' AND sr_no = 1) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ALLUMINIUM  MEMBER', '', 'Nos', 100.0, '10', 1, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ALLUMINIUM RING' AND sr_no = 2) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ALLUMINIUM RING', '', 'Nos', 100.0, '10', 2, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ANTI THEF BOLT' AND sr_no = 3) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ANTI THEF BOLT', '10x40 + 12x40', 'Nos', 100.0, '10', 3, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ANTI THEF NUT' AND sr_no = 4) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ANTI THEF NUT', '10x40 + 12x40', 'Nos', 100.0, '10', 4, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BUSHING GASKET' AND sr_no = 7) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BUSHING GASKET', 'SET OF 19', 'Nos', 100.0, '10', 7, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL GAUGE VALVE GASKET' AND sr_no = 8) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL GAUGE VALVE GASKET', '80 X 50 X 5 MM', 'Nos', 100.0, '10', 8, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL GAUGE VALVE GASKET' AND sr_no = 9) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL GAUGE VALVE GASKET', '140 X 65 X 8 MM  (200 KVA)', 'Nos', 100.0, '10', 9, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL GAUGE VALVE GASKET' AND sr_no = 10) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL GAUGE VALVE GASKET', '185 X 67 X 10  (500 KVA )', 'Nos', 100.0, '10', 10, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BUSHING GASKET RING' AND sr_no = 12) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BUSHING GASKET RING', '200/315 KVA', 'Nos', 100.0, '10', 12, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'DELTA RING' AND sr_no = 13) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'DELTA RING', 'NAYNOL', 'Nos', 100.0, '10', 13, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL LEVEL GAUGE GLASS 500KVA' AND sr_no = 15) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL LEVEL GAUGE GLASS 500KVA', '185 X 67 X 10', 'Nos', 100.0, '10', 15, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL LEVEL GAUGE GLASS 315KVA' AND sr_no = 16) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL LEVEL GAUGE GLASS 315KVA', '140 X 65 X 8 MM', 'Nos', 100.0, '10', 16, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL LEVEL GAUGE GLASS' AND sr_no = 17) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL LEVEL GAUGE GLASS', '80 X 50 X 10MM', 'Nos', 100.0, '10', 17, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S SEAL BOLT' AND sr_no = 19) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S SEAL BOLT', '3/8" X 1 1/2"', 'Nos', 100.0, '10', 19, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. BOLT' AND sr_no = 20) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. BOLT', '1/2" X 3"', 'Kgs', 100.0, '10', 20, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. BOLT' AND sr_no = 21) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. BOLT', '1/2" X 4"', 'Kgs', 100.0, '10', 21, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. NUT 1/2"' AND sr_no = 22) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. NUT 1/2"', '1/2"', 'Kgs', 100.0, '10', 22, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. WASHER' AND sr_no = 23) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. WASHER', '1/2"', 'Kgs', 100.0, '10', 23, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S  BOLT' AND sr_no = 24) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S  BOLT', '3/8 X3', 'Kgs', 100.0, '10', 24, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. BOLT' AND sr_no = 25) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. BOLT', '3/8" X 1 1/2"', 'Kgs', 100.0, '10', 25, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. NUT' AND sr_no = 26) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. NUT', '3/8"', 'Kgs', 100.0, '10', 26, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. WASHER' AND sr_no = 27) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. WASHER', '3/8"', 'Kgs', 100.0, '10', 27, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. NUT' AND sr_no = 28) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. NUT', '5/16"', 'Kgs', 100.0, '10', 28, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'METAL PARTS  LV' AND sr_no = 29) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'METAL PARTS  LV', '10-100kVA', 'Nos', 100.0, '10', 29, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'METAL PARTS HV' AND sr_no = 30) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'METAL PARTS HV', '10-500kVA', 'Nos', 100.0, '10', 30, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'METAL PARTS LV' AND sr_no = 31) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'METAL PARTS LV', '200 KVA/315kVA', 'Nos', 100.0, '10', 31, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'METAL PARTS LV' AND sr_no = 33) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'METAL PARTS LV', '500kVA', 'Set', 100.0, '10', 33, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'HV BUSHING CERAMIC' AND sr_no = 34) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'HV BUSHING CERAMIC', '10-500kVA', 'Nos', 100.0, '10', 34, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'LV BUSHING CERAMIC' AND sr_no = 35) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'LV BUSHING CERAMIC', '10-100kVA', 'Nos', 100.0, '10', 35, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'LV BUSHING CERAMIC' AND sr_no = 36) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'LV BUSHING CERAMIC', '200-315kVA', 'Nos', 100.0, '10', 36, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'LV BUSHING CERAMIC' AND sr_no = 38) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'LV BUSHING CERAMIC', '500kVA', 'Nos', 100.0, '10', 38, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'RUBBER GOTI' AND sr_no = 39) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'RUBBER GOTI', 'LV', 'Nos', 100.0, '10', 39, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'RUBBER GOTI' AND sr_no = 40) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'RUBBER GOTI', 'HV', 'Nos', 100.0, '10', 40, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TAPING SWITCH 6 POS SIDE' AND sr_no = 42) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TAPING SWITCH 6 POS SIDE', '200-500kVA', 'Nos', 100.0, '10', 42, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BRASS PALM CONNECTOR' AND sr_no = 44) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BRASS PALM CONNECTOR', '315kVA', 'Nos', 100.0, '10', 44, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BRASS PALM CONNECTOR' AND sr_no = 45) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BRASS PALM CONNECTOR', '500kVA', 'Nos', 100.0, '10', 45, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'S.S. BOLT' AND sr_no = 48) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'S.S. BOLT', '10x35, 12x35', 'Nos', 100.0, '10', 48, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'S.S. NUT' AND sr_no = 49) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'S.S. NUT', '10x35, 12x35', 'Nos', 100.0, '10', 49, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'S.S. WASHER' AND sr_no = 50) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'S.S. WASHER', '10x35, 12x35', 'Nos', 100.0, '10', 50, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (16KVA)' AND sr_no = 56) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (16KVA)', '725 X 335 X 40 X 5 MM', 'Nos', 100.0, '10', 56, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (10/25KVA)' AND sr_no = 57) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (10/25KVA)', '755 X 350 X 40  & 745 X 340 X 40', 'Nos', 100.0, '10', 57, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (63KVA)' AND sr_no = 58) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (63KVA)', '945 X 410 X 40 X 5 MM', 'Nos', 100.0, '10', 58, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (100KVA)' AND sr_no = 59) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (100KVA)', '975 X 420 X 40 & 890 X 340 X 40', 'Nos', 100.0, '10', 59, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (200KVA)' AND sr_no = 60) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (200KVA)', '1075 X 400 X 40 X 6 MM', 'Nos', 100.0, '10', 60, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 69) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', 'FOR (10/16/25KVA) P', 'Nos', 100.0, '10', 69, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 70) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', 'FOR (10/16/25KVA) CR', 'Nos', 100.0, '10', 70, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN GUTHKA' AND sr_no = 71) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN GUTHKA', 'FOR (10/16/25KVA)', 'Nos', 100.0, '10', 71, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN DELTA FUNTI' AND sr_no = 72) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN DELTA FUNTI', 'FOR (10/16/25KVA)', 'Nos', 100.0, '10', 72, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 73) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', '63KVA  P', 'Nos', 100.0, '10', 73, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 74) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', '63KVA CR', 'Nos', 100.0, '10', 74, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN GUTHKA' AND sr_no = 75) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN GUTHKA', 'FOR (63KVA)', 'Nos', 100.0, '10', 75, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN DELTA FUNTI' AND sr_no = 76) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN DELTA FUNTI', 'FOR (63 KVA )', 'Nos', 100.0, '10', 76, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WODDEN STRIP' AND sr_no = 77) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WODDEN STRIP', 'FOR (100 KVA )  P', 'Nos', 100.0, '10', 77, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WODDEN STRIP' AND sr_no = 78) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WODDEN STRIP', 'FOR (100 KVA )  CR', 'Nos', 100.0, '10', 78, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN GUTHKA' AND sr_no = 79) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN GUTHKA', 'FOR (100 KVA)', 'Nos', 100.0, '10', 79, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN DELTA FUNTI' AND sr_no = 80) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN DELTA FUNTI', 'FOR (100 KVA )', 'Nos', 100.0, '10', 80, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 81) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', '200 KVA (P)', 'Nos', 100.0, '10', 81, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 82) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', '200 KVA (CR)', 'Nos', 100.0, '10', 82, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN GUTHKA' AND sr_no = 83) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN GUTHKA', 'FOR (200 KVA)', 'Nos', 100.0, '10', 83, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN DELTA FUNTI' AND sr_no = 84) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN DELTA FUNTI', 'FOR (200 KVA)', 'Nos', 100.0, '10', 84, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PRESS BOARD (INSULATION KIT )' AND sr_no = 85) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PRESS BOARD (INSULATION KIT )', '315 KVA', 'Set', 100.0, '10', 85, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PRESS BOARD (INSULATION KIT )' AND sr_no = 86) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PRESS BOARD (INSULATION KIT )', '500 KVA', 'Set', 100.0, '10', 86, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'SLEEVES' AND sr_no = 87) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'SLEEVES', '4 MM', 'Nos', 100.0, '10', 87, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'SLEEVES' AND sr_no = 88) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'SLEEVES', '8 MM', 'Nos', 100.0, '10', 88, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'SPACER 2MM' AND sr_no = 89) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'SPACER 2MM', '35 X 40', 'Kgs', 100.0, '10', 89, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'SPACER 2MM' AND sr_no = 90) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'SPACER 2MM', '40 X 40', 'Kgs', 100.0, '10', 90, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'COTTON TAPE' AND sr_no = 94) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'COTTON TAPE', '1"/3"', 'Nos', 100.0, '10', 94, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ALLUMINIUM LUG' AND sr_no = 96) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ALLUMINIUM LUG', '', 'Nos', 100.0, '10', 96, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. BOLT' AND sr_no = 97) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. BOLT', '3/8'''' x 1''''', 'Kgs', 100.0, '10', 97, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD (315)' AND sr_no = 98) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD (315)', '12 X 720', 'Nos', 100.0, '10', 98, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD  (10/16 KVA)' AND sr_no = 100) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD  (10/16 KVA)', '12 x 370', 'Nos', 100.0, '10', 100, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD  (25/63 KVA)' AND sr_no = 101) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD  (25/63 KVA)', 'M 12 X 430', 'Nos', 100.0, '10', 101, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD  (100 KVA)' AND sr_no = 102) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD  (100 KVA)', 'M 12 x 580', 'Nos', 100.0, '10', 102, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD (200 KVA)' AND sr_no = 103) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD (200 KVA)', 'M 12 X 800', 'Nos', 100.0, '10', 103, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD (500 KVA)' AND sr_no = 104) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD (500 KVA)', 'M 16 X 675', 'Nos', 100.0, '10', 104, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PAPER YOKE' AND sr_no = 105) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PAPER YOKE', '10 KVA', 'Kgs', 100.0, '10', 105, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CHANNAL PAPER PATTA' AND sr_no = 106) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CHANNAL PAPER PATTA', '10 KVA', 'Kgs', 100.0, '10', 106, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PAPER RING' AND sr_no = 107) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PAPER RING', '10 KVA HV', 'Nos', 100.0, '10', 107, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PHASE BARRIER' AND sr_no = 108) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PHASE BARRIER', '10 KVA', 'Kgs', 100.0, '10', 108, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PAPER RING (63 KVA)' AND sr_no = 109) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PAPER RING (63 KVA)', '260 X 185 X 1 MM', 'Nos', 100.0, '10', 109, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'YOKE (63 KVA)' AND sr_no = 110) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'YOKE (63 KVA)', '260 X 112  X 1.5 MM', 'Kgs', 100.0, '10', 110, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'FACE BARRIER (63 KVA )' AND sr_no = 111) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'FACE BARRIER (63 KVA )', '365 MM X  215 MM X 1.5 MM THK.', 'Kgs', 100.0, '10', 111, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PAPER RING (100 KVA )' AND sr_no = 112) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PAPER RING (100 KVA )', '270 MM X  197 MM X 1 MM THK.', 'Nos', 100.0, '10', 112, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'YOKE (100 KVA)' AND sr_no = 113) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'YOKE (100 KVA)', '270X197X1MM', 'Nos', 100.0, '10', 113, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'FACE BARRIER (100 KVA )' AND sr_no = 114) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'FACE BARRIER (100 KVA )', '505 MM X  220 MM X 1.5 MM THK.', 'Kgs', 100.0, '10', 114, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'YOKE  (200 KVA)' AND sr_no = 115) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'YOKE  (200 KVA)', '200 KVA', 'Nos', 100.0, '10', 115, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'EDGE STRIP' AND sr_no = 116) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'EDGE STRIP', '500KVA', 'Set', 100.0, '10', 116, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'EDGE STRIP' AND sr_no = 117) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'EDGE STRIP', '200KVA', 'Set', 100.0, '10', 117, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'EDGE STRIP' AND sr_no = 118) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'EDGE STRIP', '315KVA', 'Set', 100.0, '10', 118, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CORE BOLT (10/16/25KVA)' AND sr_no = 122) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CORE BOLT (10/16/25KVA)', 'M 12 X 130', 'Nos', 100.0, '10', 122, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CORE BOLT (63/100KVA)' AND sr_no = 123) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CORE BOLT (63/100KVA)', 'M 12X180', 'Nos', 100.0, '10', 123, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CORE BOLT (500kVA)' AND sr_no = 124) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CORE BOLT (500kVA)', 'M 12X260', 'Nos', 100.0, '10', 124, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CORE BOLT (200 KVA)' AND sr_no = 125) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CORE BOLT (200 KVA)', 'M 12 X 230', 'Nos', 100.0, '10', 125, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN CD BLOCK' AND sr_no = 126) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN CD BLOCK', 'FOR ALL', 'Nos', 100.0, '10', 126, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BREATHER' AND sr_no = 130) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BREATHER', 'ALL TYPE', 'Nos', 100.0, '10', 130, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BIRD GUARD' AND sr_no = 132) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BIRD GUARD', '', 'Nos', 100.0, '10', 132, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CONNECTOR HV' AND sr_no = 133) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CONNECTOR HV', '', 'Nos', 100.0, '10', 133, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CONNECTOR LV' AND sr_no = 134) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CONNECTOR LV', '', 'Nos', 100.0, '10', 134, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CONNECTOR LV' AND sr_no = 135) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CONNECTOR LV', '200 KVA', 'Nos', 100.0, '10', 135, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. NATHIYA' AND sr_no = 136) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. NATHIYA', '', 'Nos', 100.0, '10', 136, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. SPOON' AND sr_no = 137) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. SPOON', '', 'Nos', 100.0, '10', 137, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TRANSFORMER OIL' AND sr_no = 137) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TRANSFORMER OIL', '', 'ltrs', 5000.0, '200', 137, true);
  END IF;

-- Production Lines
  IF NOT EXISTS (SELECT 1 FROM production_lines WHERE tenant_id = v_tenant_id AND name = 'Chintamani') THEN
    INSERT INTO production_lines (tenant_id, name) VALUES (v_tenant_id, 'Chintamani');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_lines WHERE tenant_id = v_tenant_id AND name = 'Sumesh Engineers') THEN
    INSERT INTO production_lines (tenant_id, name) VALUES (v_tenant_id, 'Sumesh Engineers');
  END IF;

END $$;

-- Verification queries:
-- SELECT COUNT(*) FROM items;