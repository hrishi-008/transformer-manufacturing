"""
Root cause analysis of WIP calculation errors.
The first entry's values ARE the opening balances (date 2025-11-05).
The extract_seed_data.py wrongly used the FIRST ROW as both opening balances AND the first entry.
This means WIP is double-counted on day 1, and everything compounds incorrectly from there.

Let's also verify the WIP formula logic:
- WIP_CORE: prev + CORE_input - CORE_COIL_ASSEMBLY_output - CORE_SUMESH_subcontract
- The issue: the formula engine uses "outputKey" which is the NEXT stage's INPUT, not CORE_COIL_ASSEMBLY output.
  In the Excel: CORE WIP reduces when CORE_COIL_ASSEMBLY takes units (i.e. CCA's *input* column).
  But our formulaEngine has outputKey='CORE_COIL_ASSEMBLY', which means it reads stages.CORE_COIL_ASSEMBLY.
  That's CORRECT - CCA's stage key represents assemblies produced FROM core, which depletes CORE WIP.

Let's verify opening balances vs first entry.
"""
import json

with open(r'd:\Practice Projects\transformer-manufacturing\sheets\seed_data.json', encoding='utf-8') as f:
    data = json.load(f)

chin = data['chintamani']
opening = chin['opening_balances']
first_entry = chin['entries'][0]

print("=== CRITICAL CHECK: Is first entry == opening balances? ===")
print(f"First entry date: {first_entry['date']}")
print()

# Compare WIP_CORE opening vs first entry CORE stage values
print("Opening WIP_CORE vs First Entry CORE stage:")
print(f"  WIP_CORE opening: {opening.get('WIP_CORE', {})}")
print(f"  CORE stage in first entry: {first_entry['stages'].get('CORE', {})}")
print()

print("Opening WIP_LV_BARE vs First Entry LV_BARE:")
print(f"  WIP_LV_BARE opening: {opening.get('WIP_LV_BARE', {})}")
print(f"  LV_BARE in first entry: {first_entry['stages'].get('LV_BARE', {})}")
print()

print("Opening WIP_LV_DPC vs First Entry LV_DPC:")
print(f"  WIP_LV_DPC opening: {opening.get('WIP_LV_DPC', {})}")
print(f"  LV_DPC in first entry: {first_entry['stages'].get('LV_DPC', {})}")
print()

print("Opening WIP_ASSEMBLY vs First Entry CORE_COIL_ASSEMBLY:")
print(f"  WIP_ASSEMBLY opening: {opening.get('WIP_ASSEMBLY', {})}")
print(f"  CORE_COIL_ASSEMBLY in first entry: {first_entry['stages'].get('CORE_COIL_ASSEMBLY', {})}")
print()

print("Opening WIP_JOBS vs First Entry TANKING:")
print(f"  WIP_JOBS opening: {opening.get('WIP_JOBS', {})}")
print(f"  TANKING in first entry: {first_entry['stages'].get('TANKING', {})}")
print()

# The problem: opening_balances = first entry's CUMULATIVE values
# The first entry in the Excel is actually the OPENING BALANCE ROW (accumulated before this period)
# AND entries start from 2025-11-05 which is the FIRST DAY OF DATA.
# So entries[0] is being counted TWICE - once as opening balance, once as an entry.

print("=== CONCLUSION ===")
print("The extract_seed_data.py set opening_balances = first row's stage values.")
print("Then entries[0] = same first row.")
print("This means day 1 data is double-counted.")
print()

# Verify: entries[0] stages match opening balances exactly
match = True
wip_to_stage = {
    'WIP_CORE': ('CORE', None),
    'WIP_LV_BARE': ('LV_BARE', None),
    'WIP_LV_DPC': ('LV_DPC', None),
    'WIP_LV_WDG': ('LV_WINDING', None),
    'WIP_HV_SEM': ('HV_WIRE_SEM', None),
    'WIP_HV_WDG': ('HV_WINDING', None),
    'WIP_ASSEMBLY': ('CORE_COIL_ASSEMBLY', None),
}
for wip_key, (stage_key, _) in wip_to_stage.items():
    for kva in ['10', '16', '25', '63', '100']:
        ob_val = opening.get(wip_key, {}).get(kva, 0) or 0
        entry_val = first_entry['stages'].get(stage_key, {}).get(kva, 0) or 0
        if abs(ob_val - entry_val) > 0.001:
            match = False
            print(f"  MISMATCH: {wip_key}[{kva}] opening={ob_val} vs entry={entry_val}")

if match:
    print("CONFIRMED: opening_balances values EXACTLY match entries[0] stage values.")
    print("FIX: Skip entries[0] when computing running WIP (use entries[1:]) OR clear opening balances to 0.")
    print("The CORRECT approach: opening balances represent state BEFORE first entry.")
    print("If row 1 IS the first production day, opening should be all zeros, not row 1's values.")
