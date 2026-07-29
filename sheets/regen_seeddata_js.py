"""Regenerate seedData.js from corrected seed_data.json including adjustments."""
import json

with open(r'd:\Practice Projects\transformer-manufacturing\sheets\seed_data.json', encoding='utf-8') as f:
    data = json.load(f)

chin = data['chintamani']
sum_d = data['sumesh']
items = data['inventory']['items']

js_obj = {
    'chintamani': {
        'opening_balances': chin['opening_balances'],
        'adjustments': chin.get('adjustments', {}),
        'entries': chin['entries'],
        'date_range': [chin['entries'][0]['date'], chin['entries'][-1]['date']]
    },
    'sumesh': {
        'opening_balances': sum_d['opening_balances'],
        'entries': sum_d['entries'],
        'date_range': [sum_d['entries'][0]['date'], sum_d['entries'][-1]['date']]
    },
    'items': items
}

js = 'const SEED_DATA = ' + json.dumps(js_obj, indent=2, ensure_ascii=False) + ';\nexport default SEED_DATA;\n'

out = r'd:\Practice Projects\transformer-manufacturing\inventory-process-mgmt\src\lib\seedData.js'
with open(out, 'w', encoding='utf-8') as f:
    f.write(js)

adj_count = sum(
    len(kv) for wk_dict in chin.get('adjustments', {}).values()
    for kv in [wk_dict]
)
print(f'seedData.js written:')
print(f'  Items: {len(items)}')
print(f'  Chintamani entries: {len(chin["entries"])} (from {chin["entries"][0]["date"]} to {chin["entries"][-1]["date"]})')
print(f'  Opening balances: NON-ZERO (row 3 of Excel = opening WIP)')
print(f'  Adjustments: {len(chin.get("adjustments", {}))} days')
print(f'  Sumesh entries: {len(sum_d["entries"])}')
