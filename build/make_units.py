# Builds units.json from the Homeland price lists in ../src (not in the repo):
#   breeze.xlsx   "1.11..2026 EN. BREEZE"            (prices in thousands of GBP, no areas)
#   velocity.xlsx "11.11.2026 NEW Homeland_Velocıty Ap" (price + special price)
#   oasis.xlsx    "11.11.2026 OASİS Çanakkale"        (prices in thousands of GBP)
#   gold.tsv      "10.11.2026 Gold Residance"          (Google Sheet, transcribed)
import json, os, re, csv
import openpyxl
here = os.path.dirname(os.path.abspath(__file__)); src = os.path.join(here, '..', 'src')
FLOOR = {'first': 1, 'second': 2, 'third': 3, 'thırd': 3, 'forth': 4, 'fourth': 4, 'fifth': 5, 'sixth': 6}
def rows(fn):
    ws = openpyxl.load_workbook(os.path.join(src, fn), data_only=True).worksheets[0]
    return [[('' if c is None else str(c).strip()) for c in r] for r in ws.iter_rows(values_only=True)]
def m2(s):
    m = re.search(r'[\d.]+', s or ''); return n(m.group()) if m else 0
def n(v):
    v = float(v); return int(v) if v == int(v) else v
def sold(s): return 'SOLD' in (s or '').upper()
out = {}

# Breeze: FLOOR | № | FLAT | TYPE | PRICE (thousand STG) | STATUS. Areas from the latest company presentation: 1+1 60 m², 2+1 78 m².
us = []
for r in rows('breeze.xlsx'):
    if not re.fullmatch(r'\d+(\.0)?', r[1] or '') or not r[3]: continue
    no = int(float(r[1])); fl = FLOOR[r[2].split()[0].lower()]; t = r[3]
    u = {'id': str(no), 't': '2' if t == '2+1' else '1', 'rooms': t, 'floor': str(fl) + ' этаж', 'gross': 78 if t == '2+1' else 60}
    if r[4] and not sold(r[5]): u['price'] = int(float(r[4]) * 1000)
    u['st'] = 's' if sold(r[5]) else 'a'; u['upd'] = '2026-11-01'; us.append(u)
out['br'] = us

# Velocity: FLOOR | № | FLAT EXPLANATIONS | TYPE | AREA | AREA brutto | PRICE | SPECIAL PRICE | STATUS
us = []; fl = 0
for r in rows('velocity.xlsx'):
    if re.fullmatch(r'\d+\.FLOOR', r[0]): fl = int(r[0].split('.')[0])
    if not re.fullmatch(r'\d+(\.0)?', r[1] or ''): continue
    no = int(float(r[1])); t = r[3].strip().lower(); side = 'lb' if 'Long Beach' in r[2] else 'fm'
    tid = {'studio': 's' + side[0], '1+1': '1', '2+1': '2'}[t]
    u = {'id': str(no), 't': tid, 'rooms': 'Студия' if t == 'studio' else t, 'floor': str(fl) + ' этаж', 'gross': m2(r[5]), 'view': side}
    if r[6] and not sold(r[8]): u['price'] = int(float(r[6]))
    if r[7] and not sold(r[8]): u['sp'] = int(float(r[7]))
    u['st'] = 's' if sold(r[8]) else 'a'; u['upd'] = '2026-11-11'; us.append(u)
out['ve'] = us

# Gold Residence: no floor type view area price special status
us = []
for r in csv.reader(open(os.path.join(src, 'gold.tsv')), delimiter='\t'):
    if not r or r[0].startswith('#'): continue
    no, fl, t, view, ar, pr, sp, st = (r + [''] * 8)[:8]
    a = [float(x) for x in ar.split('+')]
    tid = '2' if t == '2+1' else ('1t' if len(a) > 1 and a[1] < 50 else '1r')
    u = {'id': no, 't': tid, 'rooms': t, 'floor': fl + ' этаж', 'gross': n(a[0]), 'view': 'sea' if view.startswith('Deniz') else 'city'}
    if len(a) > 1: u['ter'] = n(a[1])
    if pr and not sold(st): u['price'] = int(pr)
    if sp and not sold(st): u['cash'] = int(sp)
    u['st'] = 's' if sold(st) else 'a'; u['upd'] = '2026-11-10'; us.append(u)
out['gr'] = us

# Oasis: NO | FLOOR | TYPE | AREA | BALCONY | PRICE (thousand STG) | AVAILABILITY
us = []
for r in rows('oasis.xlsx'):
    if not re.fullmatch(r'\d+(\.0)?', r[1] or ''): continue
    no = int(float(r[1])); fl = FLOOR[r[2].split()[0].lower()]; t = r[3]
    tid = '3' if t.startswith('3+1') else ('2' if t == '2+1' else '1')
    u = {'id': str(no), 't': tid, 'rooms': t[:3], 'floor': str(fl) + ' этаж', 'gross': n(m2(r[4]))}
    b = m2(r[5])
    if b: u['ter'] = n(b)
    if r[6] and not sold(r[7]): u['price'] = int(float(r[6]) * 1000)
    u['st'] = 's' if sold(r[7]) else 'a'; u['upd'] = '2026-11-11'; us.append(u)
out['oa'] = us

json.dump(out, open(os.path.join(here, 'units.json'), 'w'), ensure_ascii=False, indent=0)
print({k: (len(v), sum(u['st'] == 'a' for u in v)) for k, v in out.items()})
