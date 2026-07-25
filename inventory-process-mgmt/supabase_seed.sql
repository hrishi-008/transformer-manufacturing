-- ============================================================
-- supabase_seed.sql
-- Run in Supabase SQL Editor to prefill historical data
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
  v_tenant_id UUID := '09dcc0fe-ccb6-45ba-a22a-ea4faacbb53a';
BEGIN

-- Items from Stock Production Register (102 items)
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ALLUMINIUM  MEMBER' AND sr_no = 1) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ALLUMINIUM  MEMBER', '', 'Nos', 100.0, 'TANK MATERIAL', 1, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ALLUMINIUM RING' AND sr_no = 2) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ALLUMINIUM RING', '', 'Nos', 100.0, 'TANK MATERIAL', 2, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ANTI THEF BOLT' AND sr_no = 3) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ANTI THEF BOLT', '10x40 + 12x40', 'Nos', 100.0, 'TANK MATERIAL', 3, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ANTI THEF NUT' AND sr_no = 4) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ANTI THEF NUT', '10x40 + 12x40', 'Nos', 100.0, 'TANK MATERIAL', 4, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BUSHING GASKET' AND sr_no = 7) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BUSHING GASKET', 'SET OF 19', 'Nos', 100.0, 'TANK MATERIAL', 7, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL GAUGE VALVE GASKET' AND sr_no = 8) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL GAUGE VALVE GASKET', '80 X 50 X 5 MM', 'Nos', 100.0, 'TANK MATERIAL', 8, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL GAUGE VALVE GASKET' AND sr_no = 9) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL GAUGE VALVE GASKET', '140 X 65 X 8 MM  (200 KVA)', 'Nos', 100.0, 'TANK MATERIAL', 9, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL GAUGE VALVE GASKET' AND sr_no = 10) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL GAUGE VALVE GASKET', '185 X 67 X 10  (500 KVA )', 'Nos', 100.0, 'TANK MATERIAL', 10, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BUSHING GASKET RING' AND sr_no = 12) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BUSHING GASKET RING', '200/315 KVA', 'Nos', 100.0, 'TANK MATERIAL', 12, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'DELTA RING' AND sr_no = 13) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'DELTA RING', 'NAYNOL', 'Nos', 100.0, 'TANK MATERIAL', 13, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL LEVEL GAUGE GLASS 500KVA' AND sr_no = 15) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL LEVEL GAUGE GLASS 500KVA', '185 X 67 X 10', 'Nos', 100.0, 'TANK MATERIAL', 15, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL LEVEL GAUGE GLASS 315KVA' AND sr_no = 16) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL LEVEL GAUGE GLASS 315KVA', '140 X 65 X 8 MM', 'Nos', 100.0, 'TANK MATERIAL', 16, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'OIL LEVEL GAUGE GLASS' AND sr_no = 17) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'OIL LEVEL GAUGE GLASS', '80 X 50 X 10MM', 'Nos', 100.0, 'TANK MATERIAL', 17, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S SEAL BOLT' AND sr_no = 19) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S SEAL BOLT', '3/8" X 1 1/2"', 'Nos', 100.0, 'TANK MATERIAL', 19, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. BOLT' AND sr_no = 20) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. BOLT', '1/2" X 3"', 'Kgs', 100.0, 'TANK MATERIAL', 20, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. BOLT' AND sr_no = 21) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. BOLT', '1/2" X 4"', 'Kgs', 100.0, 'TANK MATERIAL', 21, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. NUT 1/2"' AND sr_no = 22) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. NUT 1/2"', '1/2"', 'Kgs', 100.0, 'TANK MATERIAL', 22, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. WASHER' AND sr_no = 23) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. WASHER', '1/2"', 'Kgs', 100.0, 'TANK MATERIAL', 23, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S  BOLT' AND sr_no = 24) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S  BOLT', '3/8 X3', 'Kgs', 100.0, 'TANK MATERIAL', 24, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. BOLT' AND sr_no = 25) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. BOLT', '3/8" X 1 1/2"', 'Kgs', 100.0, 'TANK MATERIAL', 25, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. NUT' AND sr_no = 26) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. NUT', '3/8"', 'Kgs', 100.0, 'TANK MATERIAL', 26, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. WASHER' AND sr_no = 27) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. WASHER', '3/8"', 'Kgs', 100.0, 'TANK MATERIAL', 27, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. NUT' AND sr_no = 28) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. NUT', '5/16"', 'Kgs', 100.0, 'TANK MATERIAL', 28, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'METAL PARTS  LV' AND sr_no = 29) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'METAL PARTS  LV', '10-100kVA', 'Nos', 100.0, 'TANK MATERIAL', 29, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'METAL PARTS HV' AND sr_no = 30) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'METAL PARTS HV', '10-500kVA', 'Nos', 100.0, 'TANK MATERIAL', 30, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'METAL PARTS LV' AND sr_no = 31) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'METAL PARTS LV', '200 KVA/315kVA', 'Nos', 100.0, 'TANK MATERIAL', 31, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'METAL PARTS LV' AND sr_no = 33) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'METAL PARTS LV', '500kVA', 'Set', 100.0, 'TANK MATERIAL', 33, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'HV BUSHING CERAMIC' AND sr_no = 34) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'HV BUSHING CERAMIC', '10-500kVA', 'Nos', 100.0, 'TANK MATERIAL', 34, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'LV BUSHING CERAMIC' AND sr_no = 35) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'LV BUSHING CERAMIC', '10-100kVA', 'Nos', 100.0, 'TANK MATERIAL', 35, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'LV BUSHING CERAMIC' AND sr_no = 36) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'LV BUSHING CERAMIC', '200-315kVA', 'Nos', 100.0, 'TANK MATERIAL', 36, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'LV BUSHING CERAMIC' AND sr_no = 38) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'LV BUSHING CERAMIC', '500kVA', 'Nos', 100.0, 'TANK MATERIAL', 38, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'RUBBER GOTI' AND sr_no = 39) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'RUBBER GOTI', 'LV', 'Nos', 100.0, 'TANK MATERIAL', 39, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'RUBBER GOTI' AND sr_no = 40) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'RUBBER GOTI', 'HV', 'Nos', 100.0, 'TANK MATERIAL', 40, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TAPING SWITCH 6 POS SIDE' AND sr_no = 42) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TAPING SWITCH 6 POS SIDE', '200-500kVA', 'Nos', 100.0, 'TANK MATERIAL', 42, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BRASS PALM CONNECTOR' AND sr_no = 44) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BRASS PALM CONNECTOR', '315kVA', 'Nos', 100.0, 'TANK MATERIAL', 44, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BRASS PALM CONNECTOR' AND sr_no = 45) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BRASS PALM CONNECTOR', '500kVA', 'Nos', 100.0, 'TANK MATERIAL', 45, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'S.S. BOLT' AND sr_no = 48) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'S.S. BOLT', '10x35, 12x35', 'Nos', 100.0, 'TANK MATERIAL', 48, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'S.S. NUT' AND sr_no = 49) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'S.S. NUT', '10x35, 12x35', 'Nos', 100.0, 'TANK MATERIAL', 49, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'S.S. WASHER' AND sr_no = 50) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'S.S. WASHER', '10x35, 12x35', 'Nos', 100.0, 'TANK MATERIAL', 50, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (16KVA)' AND sr_no = 56) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (16KVA)', '725 X 335 X 40 X 5 MM', 'Nos', 100.0, 'TANK MATERIAL', 56, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (10/25KVA)' AND sr_no = 57) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (10/25KVA)', '755 X 350 X 40  & 745 X 340 X 40', 'Nos', 100.0, 'TANK MATERIAL', 57, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (63KVA)' AND sr_no = 58) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (63KVA)', '945 X 410 X 40 X 5 MM', 'Nos', 100.0, 'TANK MATERIAL', 58, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (100KVA)' AND sr_no = 59) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (100KVA)', '975 X 420 X 40 & 890 X 340 X 40', 'Nos', 100.0, 'TANK MATERIAL', 59, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TANK GASKET (200KVA)' AND sr_no = 60) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TANK GASKET (200KVA)', '1075 X 400 X 40 X 6 MM', 'Nos', 100.0, 'TANK MATERIAL', 60, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 69) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', 'FOR (10/16/25KVA) P', 'Nos', 100.0, 'TANK MATERIAL', 69, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 70) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', 'FOR (10/16/25KVA) CR', 'Nos', 100.0, 'TANK MATERIAL', 70, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN GUTHKA' AND sr_no = 71) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN GUTHKA', 'FOR (10/16/25KVA)', 'Nos', 100.0, 'TANK MATERIAL', 71, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN DELTA FUNTI' AND sr_no = 72) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN DELTA FUNTI', 'FOR (10/16/25KVA)', 'Nos', 100.0, 'TANK MATERIAL', 72, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 73) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', '63KVA  P', 'Nos', 100.0, 'TANK MATERIAL', 73, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 74) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', '63KVA CR', 'Nos', 100.0, 'TANK MATERIAL', 74, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN GUTHKA' AND sr_no = 75) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN GUTHKA', 'FOR (63KVA)', 'Nos', 100.0, 'TANK MATERIAL', 75, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN DELTA FUNTI' AND sr_no = 76) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN DELTA FUNTI', 'FOR (63 KVA )', 'Nos', 100.0, 'TANK MATERIAL', 76, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WODDEN STRIP' AND sr_no = 77) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WODDEN STRIP', 'FOR (100 KVA )  P', 'Nos', 100.0, 'TANK MATERIAL', 77, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WODDEN STRIP' AND sr_no = 78) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WODDEN STRIP', 'FOR (100 KVA )  CR', 'Nos', 100.0, 'TANK MATERIAL', 78, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN GUTHKA' AND sr_no = 79) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN GUTHKA', 'FOR (100 KVA)', 'Nos', 100.0, 'TANK MATERIAL', 79, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN DELTA FUNTI' AND sr_no = 80) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN DELTA FUNTI', 'FOR (100 KVA )', 'Nos', 100.0, 'TANK MATERIAL', 80, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 81) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', '200 KVA (P)', 'Nos', 100.0, 'TANK MATERIAL', 81, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN STRIP' AND sr_no = 82) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN STRIP', '200 KVA (CR)', 'Nos', 100.0, 'TANK MATERIAL', 82, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN GUTHKA' AND sr_no = 83) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN GUTHKA', 'FOR (200 KVA)', 'Nos', 100.0, 'TANK MATERIAL', 83, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN DELTA FUNTI' AND sr_no = 84) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN DELTA FUNTI', 'FOR (200 KVA)', 'Nos', 100.0, 'TANK MATERIAL', 84, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PRESS BOARD (INSULATION KIT )' AND sr_no = 85) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PRESS BOARD (INSULATION KIT )', '315 KVA', 'Set', 100.0, 'TANK MATERIAL', 85, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PRESS BOARD (INSULATION KIT )' AND sr_no = 86) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PRESS BOARD (INSULATION KIT )', '500 KVA', 'Set', 100.0, 'TANK MATERIAL', 86, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'SLEEVES' AND sr_no = 87) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'SLEEVES', '4 MM', 'Nos', 100.0, 'TANK MATERIAL', 87, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'SLEEVES' AND sr_no = 88) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'SLEEVES', '8 MM', 'Nos', 100.0, 'TANK MATERIAL', 88, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'SPACER 2MM' AND sr_no = 89) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'SPACER 2MM', '35 X 40', 'Kgs', 100.0, 'TANK MATERIAL', 89, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'SPACER 2MM' AND sr_no = 90) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'SPACER 2MM', '40 X 40', 'Kgs', 100.0, 'TANK MATERIAL', 90, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'COTTON TAPE' AND sr_no = 94) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'COTTON TAPE', '1"/3"', 'Nos', 100.0, 'TANK MATERIAL', 94, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'ALLUMINIUM LUG' AND sr_no = 96) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'ALLUMINIUM LUG', '', 'Nos', 100.0, 'TANK MATERIAL', 96, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. BOLT' AND sr_no = 97) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. BOLT', '3/8'''' x 1''''', 'Kgs', 100.0, 'TANK MATERIAL', 97, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD (315)' AND sr_no = 98) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD (315)', '12 X 720', 'Nos', 100.0, 'TANK MATERIAL', 98, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD  (10/16 KVA)' AND sr_no = 100) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD  (10/16 KVA)', '12 x 370', 'Nos', 100.0, 'TANK MATERIAL', 100, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD  (25/63 KVA)' AND sr_no = 101) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD  (25/63 KVA)', 'M 12 X 430', 'Nos', 100.0, 'TANK MATERIAL', 101, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD  (100 KVA)' AND sr_no = 102) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD  (100 KVA)', 'M 12 x 580', 'Nos', 100.0, 'TANK MATERIAL', 102, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD (200 KVA)' AND sr_no = 103) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD (200 KVA)', 'M 12 X 800', 'Nos', 100.0, 'TANK MATERIAL', 103, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TIE ROD (500 KVA)' AND sr_no = 104) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TIE ROD (500 KVA)', 'M 16 X 675', 'Nos', 100.0, 'TANK MATERIAL', 104, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PAPER YOKE' AND sr_no = 105) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PAPER YOKE', '10 KVA', 'Kgs', 100.0, 'TANK MATERIAL', 105, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CHANNAL PAPER PATTA' AND sr_no = 106) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CHANNAL PAPER PATTA', '10 KVA', 'Kgs', 100.0, 'TANK MATERIAL', 106, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PAPER RING' AND sr_no = 107) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PAPER RING', '10 KVA HV', 'Nos', 100.0, 'TANK MATERIAL', 107, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PHASE BARRIER' AND sr_no = 108) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PHASE BARRIER', '10 KVA', 'Kgs', 100.0, 'TANK MATERIAL', 108, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PAPER RING (63 KVA)' AND sr_no = 109) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PAPER RING (63 KVA)', '260 X 185 X 1 MM', 'Nos', 100.0, 'TANK MATERIAL', 109, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'YOKE (63 KVA)' AND sr_no = 110) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'YOKE (63 KVA)', '260 X 112  X 1.5 MM', 'Kgs', 100.0, 'TANK MATERIAL', 110, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'FACE BARRIER (63 KVA )' AND sr_no = 111) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'FACE BARRIER (63 KVA )', '365 MM X  215 MM X 1.5 MM THK.', 'Kgs', 100.0, 'TANK MATERIAL', 111, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'PAPER RING (100 KVA )' AND sr_no = 112) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'PAPER RING (100 KVA )', '270 MM X  197 MM X 1 MM THK.', 'Nos', 100.0, 'TANK MATERIAL', 112, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'YOKE (100 KVA)' AND sr_no = 113) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'YOKE (100 KVA)', '270X197X1MM', 'Nos', 100.0, 'TANK MATERIAL', 113, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'FACE BARRIER (100 KVA )' AND sr_no = 114) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'FACE BARRIER (100 KVA )', '505 MM X  220 MM X 1.5 MM THK.', 'Kgs', 100.0, 'TANK MATERIAL', 114, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'YOKE  (200 KVA)' AND sr_no = 115) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'YOKE  (200 KVA)', '200 KVA', 'Nos', 100.0, 'TANK MATERIAL', 115, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'EDGE STRIP' AND sr_no = 116) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'EDGE STRIP', '500KVA', 'Set', 100.0, 'TANK MATERIAL', 116, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'EDGE STRIP' AND sr_no = 117) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'EDGE STRIP', '200KVA', 'Set', 100.0, 'TANK MATERIAL', 117, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'EDGE STRIP' AND sr_no = 118) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'EDGE STRIP', '315KVA', 'Set', 100.0, 'TANK MATERIAL', 118, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CORE BOLT (10/16/25KVA)' AND sr_no = 122) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CORE BOLT (10/16/25KVA)', 'M 12 X 130', 'Nos', 100.0, 'TANK MATERIAL', 122, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CORE BOLT (63/100KVA)' AND sr_no = 123) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CORE BOLT (63/100KVA)', 'M 12X180', 'Nos', 100.0, 'TANK MATERIAL', 123, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CORE BOLT (500kVA)' AND sr_no = 124) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CORE BOLT (500kVA)', 'M 12X260', 'Nos', 100.0, 'TANK MATERIAL', 124, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CORE BOLT (200 KVA)' AND sr_no = 125) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CORE BOLT (200 KVA)', 'M 12 X 230', 'Nos', 100.0, 'TANK MATERIAL', 125, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'WOODEN CD BLOCK' AND sr_no = 126) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'WOODEN CD BLOCK', 'FOR ALL', 'Nos', 100.0, 'TANK MATERIAL', 126, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BREATHER' AND sr_no = 130) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BREATHER', 'ALL TYPE', 'Nos', 100.0, 'TANK MATERIAL', 130, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'BIRD GUARD' AND sr_no = 132) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'BIRD GUARD', '', 'Nos', 100.0, 'TANK MATERIAL', 132, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CONNECTOR HV' AND sr_no = 133) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CONNECTOR HV', '', 'Nos', 100.0, 'TANK MATERIAL', 133, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CONNECTOR LV' AND sr_no = 134) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CONNECTOR LV', '', 'Nos', 100.0, 'TANK MATERIAL', 134, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'CONNECTOR LV' AND sr_no = 135) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'CONNECTOR LV', '200 KVA', 'Nos', 100.0, 'TANK MATERIAL', 135, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. NATHIYA' AND sr_no = 136) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. NATHIYA', '', 'Nos', 100.0, 'TANK MATERIAL', 136, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'M.S. SPOON' AND sr_no = 137) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'M.S. SPOON', '', 'Nos', 100.0, 'TANK MATERIAL', 137, true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = 'TRANSFORMER OIL' AND sr_no = 137) THEN
    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)
    VALUES (v_tenant_id, 'TRANSFORMER OIL', '', 'ltrs', 5000.0, 'TANK MATERIAL', 137, true);
  END IF;

-- Production Lines
  IF NOT EXISTS (SELECT 1 FROM production_lines WHERE tenant_id = v_tenant_id AND name = 'Chintamani') THEN
    INSERT INTO production_lines (tenant_id, name) VALUES (v_tenant_id, 'Chintamani');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_lines WHERE tenant_id = v_tenant_id AND name = 'Sumesh Engineers') THEN
    INSERT INTO production_lines (tenant_id, name) VALUES (v_tenant_id, 'Sumesh Engineers');
  END IF;

-- Chintamani production entries (non-zero values)
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'CORE' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'CORE', 10, 19.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'CORE' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'CORE', 16, 39.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'CORE' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'CORE', 63, 28.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'LV_BARE' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'LV_BARE', 10, 81.2952);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'LV_BARE' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'LV_BARE', 63, 61.232);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'LV_DPC' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'LV_DPC', 10, 1.5455);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'LV_DPC' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'LV_DPC', 25, 115.875);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'LV_DPC' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'LV_DPC', 63, 46.94);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'LV_WINDING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'LV_WINDING', 10, 408.6667);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'LV_WINDING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'LV_WINDING', 16, 312.6667);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'LV_WINDING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'LV_WINDING', 63, 90.3333);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'HV_WIRE_SEM', 10, 280.7838);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'HV_WIRE_SEM', 16, 89.8176);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'HV_WIRE_SEM', 63, 168.8449);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'HV_WINDING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'HV_WINDING', 10, 15.8333);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'HV_WINDING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'HV_WINDING', 16, 40.5833);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'HV_WINDING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'HV_WINDING', 63, 34.25);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'CORE_COIL_ASSEMBLY', 10, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'CORE_COIL_ASSEMBLY', 16, 42.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'CORE_COIL_ASSEMBLY', 63, 20.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'TANKING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'TANKING', 10, 805.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'TANKING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'TANKING', 16, 230.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-05' AND stage_key = 'TANKING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-05', 'TANKING', 63, 85.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-06' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-06', 'HV_WIRE_SEM', 16, 29.5824);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-06' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-06', 'HV_WIRE_SEM', 63, 13.0742);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'CORE' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'CORE', 16, 24.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'CORE' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'CORE', 63, 16.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'LV_BARE' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'LV_BARE', 10, 41.8095);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'LV_BARE' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'LV_BARE', 16, 49.4118);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'LV_DPC' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'LV_DPC', 63, 37.94);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'LV_WINDING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'LV_WINDING', 63, 34.3333);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'HV_WIRE_SEM', 16, 26.6765);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'HV_WIRE_SEM', 63, 18.8202);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'HV_WINDING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'HV_WINDING', 16, 36.25);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'HV_WINDING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'HV_WINDING', 63, 29.4167);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'CORE_COIL_ASSEMBLY', 16, 18.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'CORE_COIL_ASSEMBLY', 63, 30.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'TANKING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'TANKING', 10, 23.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'TANKING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'TANKING', 16, 38.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'TANKING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'TANKING', 63, 18.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'DISPATCH', 16, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-07' AND stage_key = 'DISPATCH' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-07', 'DISPATCH', 63, 34.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'CORE' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'CORE', 16, 65.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'LV_BARE' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'LV_BARE', 16, 75.1647);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'LV_BARE' AND kva_rating = 100) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'LV_BARE', 100, 10.4734);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'LV_DPC' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'LV_DPC', 10, 63.6091);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'LV_DPC' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'LV_DPC', 63, 14.392);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'LV_WINDING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'LV_WINDING', 10, 17.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'LV_WINDING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'LV_WINDING', 63, 26.6667);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'HV_WIRE_SEM', 16, 27.2235);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'HV_WIRE_SEM', 63, 16.2989);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'HV_WINDING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'HV_WINDING', 10, 12.1667);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'HV_WINDING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'HV_WINDING', 16, 41.25);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'HV_WINDING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'HV_WINDING', 63, 11.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'CORE_COIL_ASSEMBLY', 10, 10.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'CORE_COIL_ASSEMBLY', 16, 40.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'CORE_COIL_ASSEMBLY', 63, 12.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'TANKING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'TANKING', 16, 21.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'TANKING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'TANKING', 63, 30.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'LV_DPC_SUMESH' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'LV_DPC_SUMESH', 25, 23.1667);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-08' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-08', 'DISPATCH', 16, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'CORE' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'CORE', 16, 11.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'CORE' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'CORE', 63, 14.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'LV_BARE' AND kva_rating = 100) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'LV_BARE', 100, 30.7266);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'LV_DPC' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'LV_DPC', 10, 56.8909);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'LV_DPC' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'LV_DPC', 63, 12.6941);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'LV_WINDING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'LV_WINDING', 10, 56.3333);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'LV_WINDING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'LV_WINDING', 63, 8.6667);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'HV_WIRE_SEM', 16, 29.0353);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'HV_WIRE_SEM' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'HV_WIRE_SEM', 63, 6.5618);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'HV_WINDING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'HV_WINDING', 10, 29.3333);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'HV_WINDING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'HV_WINDING', 16, 33.25);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'CORE_COIL_ASSEMBLY', 10, 2.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'CORE_COIL_ASSEMBLY' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'CORE_COIL_ASSEMBLY', 16, 67.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'TANKING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'TANKING', 10, 10.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'TANKING' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'TANKING', 16, 39.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'TANKING' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'TANKING', 63, 14.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'DISPATCH', 10, 175.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'DISPATCH', 16, 100.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-09' AND stage_key = 'DISPATCH' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-09', 'DISPATCH', 63, 17.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-10' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-10', 'DISPATCH', 10, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-11' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-11', 'DISPATCH', 10, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-11' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-11', 'DISPATCH', 16, 75.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-12' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-12', 'DISPATCH', 10, 100.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-12' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-12', 'DISPATCH', 16, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-14' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-14', 'DISPATCH', 10, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-14' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-14', 'DISPATCH', 16, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-15' AND stage_key = 'LV_DPC_SUMESH' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-15', 'LV_DPC_SUMESH', 25, 80.5833);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-15' AND stage_key = 'LV_DPC_SUMESH' AND kva_rating = 100) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-15', 'LV_DPC_SUMESH', 100, 65.425);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-16' AND stage_key = 'DISPATCH' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-16', 'DISPATCH', 63, 34.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-17' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-17', 'DISPATCH', 16, 48.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-17' AND stage_key = 'DISPATCH' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-17', 'DISPATCH', 63, 34.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-18' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-18', 'DISPATCH', 16, 46.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-18' AND stage_key = 'DISPATCH' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-18', 'DISPATCH', 63, 17.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-19' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-19', 'DISPATCH', 10, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-19' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-19', 'DISPATCH', 16, 46.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-20' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-20', 'DISPATCH', 10, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-21' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-21', 'DISPATCH', 10, 18.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-22' AND stage_key = 'HV_SEM_SUMESH' AND kva_rating = 100) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-22', 'HV_SEM_SUMESH', 100, 33.0257);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-22' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-22', 'DISPATCH', 10, 125.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-24' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-24', 'DISPATCH', 10, 200.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-25' AND stage_key = 'LV_WDG_SUMESH' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-25', 'LV_WDG_SUMESH', 63, 3.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-25' AND stage_key = 'HV_SEM_SUMESH' AND kva_rating = 100) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-25', 'HV_SEM_SUMESH', 100, 18.2429);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-25' AND stage_key = 'HV_WDG_SUMESH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-25', 'HV_WDG_SUMESH', 10, 10.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-25' AND stage_key = 'HV_WDG_SUMESH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-25', 'HV_WDG_SUMESH', 16, 10.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-25' AND stage_key = 'HV_WDG_SUMESH' AND kva_rating = 63) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-25', 'HV_WDG_SUMESH', 63, 6.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-26' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-26', 'DISPATCH', 10, 100.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-27' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-27', 'DISPATCH', 16, 200.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-28' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-28', 'DISPATCH', 10, 75.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-28' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-28', 'DISPATCH', 16, 18.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-30' AND stage_key = 'LV_WDG_SUMESH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-30', 'LV_WDG_SUMESH', 16, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-30' AND stage_key = 'HV_WDG_SUMESH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-30', 'HV_WDG_SUMESH', 16, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-30' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-30', 'DISPATCH', 10, 150.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-11-30' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-11-30', 'DISPATCH', 16, 75.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-01' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-01', 'DISPATCH', 10, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-01' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-01', 'DISPATCH', 16, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-02' AND stage_key = 'LV_DPC_SUMESH' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-02', 'LV_DPC_SUMESH', 25, 117.42);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-02' AND stage_key = 'LV_WDG_SUMESH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-02', 'LV_WDG_SUMESH', 10, 2.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-02' AND stage_key = 'LV_WDG_SUMESH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-02', 'LV_WDG_SUMESH', 16, 2.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-02' AND stage_key = 'HV_SEM_SUMESH' AND kva_rating = 100) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-02', 'HV_SEM_SUMESH', 100, 42.3571);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-02' AND stage_key = 'HV_WDG_SUMESH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-02', 'HV_WDG_SUMESH', 10, 5.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-02' AND stage_key = 'HV_WDG_SUMESH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-02', 'HV_WDG_SUMESH', 16, 5.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-02' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-02', 'DISPATCH', 10, 75.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-02' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-02', 'DISPATCH', 16, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-03' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-03', 'DISPATCH', 10, 200.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-03' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-03', 'DISPATCH', 16, 50.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-05' AND stage_key = 'DISPATCH' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-05', 'DISPATCH', 10, 150.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '2025-12-05' AND stage_key = 'DISPATCH' AND kva_rating = 16) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Chintamani', '2025-12-05', 'DISPATCH', 16, 25.0);
  END IF;

-- Sumesh Engineers production entries
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'CORE' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'CORE', 10, 33.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'CORE', 25, 44.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'LV_WINDING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'LV_WINDING', 10, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'LV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'LV_WINDING', 25, 112.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'HV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'HV_WINDING', 25, 320.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'ASSEMBLY', 25, 117.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'TANK' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'TANK', 10, 19.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'TANK', 25, 33.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'TANKING' AND kva_rating = 10) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'TANKING', 10, 6.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-03-31' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-03-31', 'TANKING', 25, 132.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-01' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-01', 'CORE', 25, 20.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-01' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-01', 'ASSEMBLY', 25, 24.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-01' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-01', 'TANKING', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-02' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-02', 'CORE', 25, 15.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-02' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-02', 'ASSEMBLY', 25, 16.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-02' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-02', 'TANK', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-02' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-02', 'TANKING', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-03' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-03', 'CORE', 25, 12.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-03' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-03', 'ASSEMBLY', 25, 24.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-03' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-03', 'TANK', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-03' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-03', 'TANKING', 25, 20.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-04' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-04', 'CORE', 25, 19.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-04' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-04', 'TANK', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-05' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-05', 'ASSEMBLY', 25, 24.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-05' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-05', 'TANKING', 25, 15.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-07' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-07', 'CORE', 25, 33.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-07' AND stage_key = 'LV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-07', 'LV_WINDING', 25, 33.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-07' AND stage_key = 'HV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-07', 'HV_WINDING', 25, 33.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-07' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-07', 'ASSEMBLY', 25, 51.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-07' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-07', 'TANK', 25, 58.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-07' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-07', 'TANKING', 25, 56.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-08' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-08', 'CORE', 25, 23.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-08' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-08', 'TANK', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-08' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-08', 'TANKING', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-09' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-09', 'CORE', 25, 7.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-09' AND stage_key = 'LV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-09', 'LV_WINDING', 25, -2.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-09' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-09', 'TANK', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-09' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-09', 'TANKING', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-10' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-10', 'CORE', 25, 15.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-10' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-10', 'TANK', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-10' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-10', 'TANKING', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-11' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-11', 'CORE', 25, 19.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-11' AND stage_key = 'LV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-11', 'LV_WINDING', 25, 110.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-11' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-11', 'TANKING', 25, 23.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-12' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-12', 'CORE', 25, 5.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-12' AND stage_key = 'HV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-12', 'HV_WINDING', 25, 361.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-12' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-12', 'ASSEMBLY', 25, 20.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-12' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-12', 'TANK', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-14' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-14', 'CORE', 25, 17.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-14' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-14', 'ASSEMBLY', 25, 20.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-14' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-14', 'TANK', 25, 25.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-14' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-14', 'TANKING', 25, 19.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-15' AND stage_key = 'CORE' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-15', 'CORE', 25, 34.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-15' AND stage_key = 'LV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-15', 'LV_WINDING', 25, 34.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-15' AND stage_key = 'HV_WINDING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-15', 'HV_WINDING', 25, 34.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-15' AND stage_key = 'ASSEMBLY' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-15', 'ASSEMBLY', 25, 62.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-15' AND stage_key = 'TANK' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-15', 'TANK', 25, 34.0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '2025-04-15' AND stage_key = 'TANKING' AND kva_rating = 25) THEN
    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)
    VALUES (v_tenant_id, 'Sumesh Engineers', '2025-04-15', 'TANKING', 25, 54.0);
  END IF;

END $$;

-- Verification queries:
-- SELECT production_line_name, COUNT(*) FROM production_entries GROUP BY 1;
-- SELECT COUNT(*) FROM items;