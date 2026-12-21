#!/usr/bin/env python3
"""Named consumer-facing businesses across Quebec from OpenStreetMap (Overpass) -> v2/data/quebec-pois.json
Usage: build_quebec_pois.py [out.json] [--bbox S,W,N,E]
Rows: [name, category, brand_or_empty, lon, lat] (5 decimals), the same shape as places/<tile>.json, so names.js reads both the same way.
The area is cut in 0.5 degree squares (one Overpass question each, so none is too big), with retries and several servers.
Data (c) OpenStreetMap contributors, ODbL."""
import json, sys, time, re, urllib.request, urllib.parse, collections

OUT = 'v2/data/quebec-pois.json'
BBOX = (45.0, -76.0, 47.5, -70.5)          # S, W, N, E: lat 45.0-47.5, lng -76.0 to -70.5
args = sys.argv[1:]
if '--bbox' in args:
    i = args.index('--bbox'); BBOX = tuple(float(x) for x in args[i + 1].split(',')); del args[i:i + 2]
if args: OUT = args[0]
STEP = 0.5
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter',
           'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
AMEN = 'restaurant|cafe|fast_food|pharmacy|bank|fuel|supermarket|cinema|hospital'
Q = '[out:json][timeout:240][maxsize:1073741824][bbox:%s,%s,%s,%s];(nwr["shop"]["name"];nwr["amenity"~"^(' + AMEN + ')$"]["name"];);out center tags;'

# not consumer-facing: home-based offices and personal services, cash machines, bus stops, head offices
SKIP = re.compile(r"\b(ATM|guichet|parking|stationnement|borne|charging|supercharger|bus stop|arr[eê]t|western union|insta.?cheques?|money ?mart|cash ?store|payday|siege social|siège social)\b|\b(coaching|consulting|consultant|therap|yoga|massage|esth[eé]ti|accounting|comptable|notaire|avocat)", re.I)
SHOP_SKIP = {'vacant', 'no', 'yes', 'empty', 'user', 'storage_rental', 'kiosk_closed'}

def cat(t):
    s, a = t.get('shop'), t.get('amenity')
    if a == 'fuel': return 'gas_station'
    if a in ('restaurant',): return 'restaurant'
    if a == 'fast_food': return 'fast_food_restaurant'
    if a == 'cafe': return 'cafe'
    if a == 'pharmacy': return 'pharmacy'
    if a == 'bank': return 'bank_or_credit_union'
    if a == 'cinema': return 'cinema'
    if a == 'hospital': return 'hospital'
    if a == 'supermarket': return 'supermarket'
    if s in ('supermarket', 'convenience', 'greengrocer', 'grocery', 'butcher', 'seafood', 'deli', 'alcohol', 'wine', 'beverages', 'cheese'): return 'supermarket' if s in ('supermarket', 'grocery') else 'convenience_store'
    if s in ('bakery', 'pastry', 'confectionery', 'coffee', 'tea'): return 'bakery'
    if s == 'chemist': return 'pharmacy'
    if s in ('hairdresser', 'beauty', 'barber', 'nails', 'tattoo'): return 'hair_salon'
    if s in ('car', 'car_repair', 'tyres', 'car_parts', 'car_wash', 'motorcycle'): return 'auto_dealer'
    if s: return re.sub(r'[^a-z]+', '_', s.lower()) + '_store'
    return None

def ask(bbox):
    body = urllib.parse.urlencode({'data': Q % bbox}).encode()
    for attempt in range(6):
        srv = SERVERS[attempt % len(SERVERS)]
        try:
            req = urllib.request.Request(srv, data=body, headers={'User-Agent': 'mapkoon-poi-builder/1.0 (github.com/Tessynav/tessynav.github.io)'})
            with urllib.request.urlopen(req, timeout=300) as r:
                j = json.load(r)
            if 'elements' in j: return j['elements']
        except Exception as e:
            print('  retry', attempt, srv.split('/')[2], str(e)[:80], file=sys.stderr)
        time.sleep(10 + 15 * attempt)
    return None

S, W, N, E = BBOX
rows = {}; failed = []
lat = S
while lat < N - 1e-9:
    lon = W
    while lon < E - 1e-9:
        bb = (round(lat, 4), round(lon, 4), round(min(lat + STEP, N), 4), round(min(lon + STEP, E), 4))
        els = ask(bb); print('tile', bb, 'elements', None if els is None else len(els), flush=True)
        if els is None: failed.append(bb)
        else:
            for el in els:
                t = el.get('tags') or {}; name = (t.get('name') or '').strip()
                if not name or len(name) < 2 or len(name) > 40 or SKIP.search(name): continue
                if t.get('shop') in SHOP_SKIP or t.get('office') or t.get('disused') or t.get('abandoned'): continue
                c = cat(t)
                if not c: continue
                p = el if el['type'] == 'node' else el.get('center')
                if not p: continue
                la, lo = round(p['lat'], 5), round(p['lon'], 5)
                if not (45.0 <= la <= 47.5 and -76.0 <= lo <= -70.5): continue
                rows[(name.lower(), la, lo)] = [name, c, (t.get('brand') or '').strip(), lo, la]
        time.sleep(3)
        lon += STEP
    lat += STEP

# the same shop twice within about 25 m (a node and its building): one is enough
out = []; seen = collections.defaultdict(list)
for r in sorted(rows.values(), key=lambda r: (r[4], r[3])):
    k = (r[0].lower(), round(r[3] / 0.0004), round(r[4] / 0.0003))
    if any(abs(o[3] - r[3]) < 0.0004 and abs(o[4] - r[4]) < 0.0003 for o in seen[(r[0].lower())]): continue
    seen[r[0].lower()].append(r); out.append(r)
if failed and not out:
    print('nothing fetched', failed, file=sys.stderr); sys.exit(1)
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print('wrote', OUT, len(out), 'rows; failed tiles:', failed)
