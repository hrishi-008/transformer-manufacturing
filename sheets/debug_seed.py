import json

with open(r'd:\Practice Projects\transformer-manufacturing\sheets\seed_data.json', encoding='utf-8') as f:
    data = json.load(f)

chin = data['chintamani']

# Print opening balances
print('=== OPENING BALANCES ===')
print(json.dumps(chin.get('opening_balances', {}), indent=2))

# Print first 3 entries to see structure
print()
print('=== FIRST 3 ENTRIES (stage data) ===')
for entry in chin['entries'][:3]:
    print(f"Date: {entry['date']}")
    for stage, kvas in entry.get('stages', {}).items():
        nonzero = {k: v for k, v in kvas.items() if v and v != 0}
        if nonzero:
            print(f'  {stage}: {nonzero}')
    print()

# Print last entry
print('=== LAST ENTRY ===')
last = chin['entries'][-1]
print(f"Date: {last['date']}")
for stage, kvas in last.get('stages', {}).items():
    nonzero = {k: v for k, v in kvas.items() if v and v != 0}
    if nonzero:
        print(f'  {stage}: {nonzero}')

# Show what stage keys exist across all entries
print()
print('=== ALL UNIQUE STAGE KEYS ===')
all_stages = set()
for entry in chin['entries']:
    for stage in entry.get('stages', {}).keys():
        all_stages.add(stage)
print(sorted(all_stages))

# Count entries per stage
print()
print('=== NONZERO VALUES PER STAGE (CORE, kva=10) ===')
for entry in chin['entries']:
    core = entry.get('stages', {}).get('CORE', {})
    val_10 = core.get('10', core.get(10, 0))
    if val_10 and val_10 != 0:
        print(f"  {entry['date']}: CORE[10] = {val_10}")
