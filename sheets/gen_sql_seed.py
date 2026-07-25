"""Generate supabase_seed.sql with schema compatibility & IF NOT EXISTS checks"""
import json

with open(r'd:\Practice Projects\transformer-manufacturing\sheets\seed_data.json', encoding='utf-8') as f:
    data = json.load(f)

lines = []
lines.append('-- ============================================================')
lines.append('-- supabase_seed.sql')
lines.append('-- Run in Supabase SQL Editor to prefill historical data')
lines.append('-- 1. First run: SELECT id FROM tenants LIMIT 1;')
lines.append('-- 2. Replace REPLACE_WITH_YOUR_TENANT_ID with your actual UUID')
lines.append('-- ============================================================')
lines.append('')

# ── Ensure columns exist on tables so SQL & UI work seamlessly ───────────────
lines.append('-- ── Schema Compatibility Adjustments ──────────────────────────────────')
lines.append('ALTER TABLE production_entries ADD COLUMN IF NOT EXISTS production_line_name TEXT;')
lines.append('ALTER TABLE production_entries ADD COLUMN IF NOT EXISTS stage_key TEXT;')
lines.append('ALTER TABLE production_entries ADD COLUMN IF NOT EXISTS kva_rating INTEGER;')
lines.append('ALTER TABLE al_rod_entries ADD COLUMN IF NOT EXISTS date DATE;')
lines.append('ALTER TABLE al_rod_entries ADD COLUMN IF NOT EXISTS kva_rating INTEGER;')
lines.append('ALTER TABLE inspections ADD COLUMN IF NOT EXISTS date DATE;')
lines.append('ALTER TABLE inspections ADD COLUMN IF NOT EXISTS discom TEXT;')
lines.append('ALTER TABLE inspections ADD COLUMN IF NOT EXISTS kva INTEGER;')
lines.append('ALTER TABLE inspections ADD COLUMN IF NOT EXISTS pass_rate NUMERIC;')
lines.append('ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS date DATE;')
lines.append('ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS vendor TEXT;')
lines.append('ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS kva INTEGER;')
lines.append('ALTER TABLE dispatches ADD COLUMN IF NOT EXISTS sets_dispatched INTEGER;')

lines.append('')
lines.append('CREATE TABLE IF NOT EXISTS ic_certificates (')
lines.append('  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),')
lines.append('  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,')
lines.append('  date DATE NOT NULL,')
lines.append('  discom TEXT,')
lines.append('  kva INTEGER,')
lines.append('  ic_number TEXT,')
lines.append('  qty_ok INTEGER DEFAULT 0,')
lines.append('  qty_out INTEGER DEFAULT 0,')
lines.append('  notes TEXT,')
lines.append('  created_at TIMESTAMPTZ DEFAULT NOW()')
lines.append(');')
lines.append('')

lines.append('DO $$')
lines.append('DECLARE')
lines.append("  v_tenant_id UUID := 'REPLACE_WITH_YOUR_TENANT_ID';")
lines.append('BEGIN')

# ── Items ──────────────────────────────────────────────────────────────────────
lines.append('')
lines.append('-- Items from Stock Production Register (102 items)')
for item in data['inventory']['items']:
    name    = item['name'].replace("'", "''")
    desc    = (item.get('description') or '').replace("'", "''")
    unit    = (item.get('unit') or 'Nos').replace("'", "''")
    opening = item.get('opening_balance') or 0
    cat     = (item.get('category') or 'GENERAL').replace("'", "''")
    sr      = item.get('sr_no') or 0

    lines.append(f"  IF NOT EXISTS (SELECT 1 FROM items WHERE tenant_id = v_tenant_id AND name = '{name}' AND sr_no = {sr}) THEN")
    lines.append(f"    INSERT INTO items (tenant_id, name, description, unit, opening_balance, category, sr_no, is_active)")
    lines.append(f"    VALUES (v_tenant_id, '{name}', '{desc}', '{unit}', {opening}, '{cat}', {sr}, true);")
    lines.append(f"  END IF;")

# ── Production lines ───────────────────────────────────────────────────────────
lines.append('')
lines.append('-- Production Lines')
lines.append("  IF NOT EXISTS (SELECT 1 FROM production_lines WHERE tenant_id = v_tenant_id AND name = 'Chintamani') THEN")
lines.append("    INSERT INTO production_lines (tenant_id, name) VALUES (v_tenant_id, 'Chintamani');")
lines.append("  END IF;")
lines.append("  IF NOT EXISTS (SELECT 1 FROM production_lines WHERE tenant_id = v_tenant_id AND name = 'Sumesh Engineers') THEN")
lines.append("    INSERT INTO production_lines (tenant_id, name) VALUES (v_tenant_id, 'Sumesh Engineers');")
lines.append("  END IF;")

# ── Chintamani entries ─────────────────────────────────────────────────────────
lines.append('')
lines.append('-- Chintamani production entries (non-zero values)')
count = 0
for entry in data['chintamani']['entries']:
    d = entry['date']
    for stage_key, kva_data in entry['stages'].items():
        for kva, qty in kva_data.items():
            if qty and qty != 0:
                qty_r = round(qty, 4)
                lines.append(f"  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Chintamani' AND entry_date = '{d}' AND stage_key = '{stage_key}' AND kva_rating = {kva}) THEN")
                lines.append(f"    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)")
                lines.append(f"    VALUES (v_tenant_id, 'Chintamani', '{d}', '{stage_key}', {kva}, {qty_r});")
                lines.append(f"  END IF;")
                count += 1

# ── Sumesh entries ─────────────────────────────────────────────────────────────
lines.append('')
lines.append('-- Sumesh Engineers production entries')
for entry in data['sumesh']['entries']:
    d = entry['date']
    for stage_key, kva_data in entry['stages'].items():
        for kva, qty in kva_data.items():
            if qty and qty != 0:
                qty_r = round(qty, 4)
                lines.append(f"  IF NOT EXISTS (SELECT 1 FROM production_entries WHERE production_line_name = 'Sumesh Engineers' AND entry_date = '{d}' AND stage_key = '{stage_key}' AND kva_rating = {kva}) THEN")
                lines.append(f"    INSERT INTO production_entries (tenant_id, production_line_name, entry_date, stage_key, kva_rating, quantity)")
                lines.append(f"    VALUES (v_tenant_id, 'Sumesh Engineers', '{d}', '{stage_key}', {kva}, {qty_r});")
                lines.append(f"  END IF;")
                count += 1

lines.append('')
lines.append('END $$;')
lines.append('')
lines.append('-- Verification queries:')
lines.append('-- SELECT production_line_name, COUNT(*) FROM production_entries GROUP BY 1;')
lines.append('-- SELECT COUNT(*) FROM items;')

out = r'd:\Practice Projects\transformer-manufacturing\inventory-process-mgmt\supabase_seed.sql'
with open(out, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))

print(f'Done: {count} total production entries generated with schema compatibility & IF NOT EXISTS checks.')
print(f'Output written to: {out}')
