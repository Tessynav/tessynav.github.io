#!/usr/bin/env python3
"""Named consumer-facing businesses across Quebec from OpenStreetMap -> v2/data/quebec-pois.json
Usage: build_quebec_pois.py [out.json] [--bbox S,W,N,E] [--pbf local.osm.pbf]
Reads Geofabrik's Quebec extract (https://download.geofabrik.de/north-america/canada/quebec-latest.osm.pbf) with pyosmium: one pass, no Overpass.
Nodes give their own place; building ways/polygons give the middle of their corners. Relations (multipolygons) are not read.
Rows: [name, category, brand_or_empty, lon, lat] (5 decimals), the same shape as places/<tile>.json, so names.js reads both the same way.
Data (c) OpenStreetMap contributors, ODbL."""
import json, sys, os, re, time, socket, urllib.request, collections
import osmium

PBF_URL = 'https://download.geofabrik.de/north-america/canada/quebec-latest.osm.pbf'
OUT = 'v2/data/quebec-pois.json'
BBOX = (45.0, -76.0, 47.5, -70.5)          # S, W, N, E: lat 45.0-47.5, lng -76.0 to -70.5
args = sys.argv[1:]
PBF = None
if '--bbox' in args:
    i = args.index('--bbox'); BBOX = tuple(float(x) for x in args[i + 1].split(',')); del args[i:i + 2]
if '--pbf' in args:
    i = args.index('--pbf'); PBF = args[i + 1]; del args[i:i + 2]
if args: OUT = args[0]
S, W, N, E = BBOX
AMENITIES = {'restaurant', 'cafe', 'fast_food', 'pharmacy', 'bank', 'fuel', 'supermarket', 'cinema', 'hospital'}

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


def download(dst):
    # (the GitHub runners have no IPv6: ask for IPv4 addresses only, or the connection fails with 'Network is unreachable')
    _gai = socket.getaddrinfo
    socket.getaddrinfo = lambda host, port, family=0, *a, **k: _gai(host, port, socket.AF_INET, *a, **k)
    print('downloading', PBF_URL, flush=True); t = time.time()
    req = urllib.request.Request(PBF_URL, headers={'User-Agent': 'mapkoon-poi-builder/1.0 (github.com/Tessynav/tessynav.github.io)'})
    with urllib.request.urlopen(req, timeout=300) as r, open(dst, 'wb') as f:
        while True:
            b = r.read(1 << 20)
            if not b: break
            f.write(b)
    print('  %.0f MB in %.0f s' % (os.path.getsize(dst) / 1e6, time.time() - t), flush=True)

path = PBF
if not path:
    path = '/tmp/quebec-latest.osm.pbf'; download(path)

t0 = time.time(); rows = {}; seen_obj = 0
# osmium's own filter (in C++) hands Python only objects that have a shop or amenity tag; way corners get their places from the location index
fp = osmium.FileProcessor(path, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.KeyFilter('shop', 'amenity'))
for o in fp:
    t = o.tags; name = (t.get('name') or '').strip()
    if not name or len(name) < 2 or len(name) > 40 or SKIP.search(name): continue
    shop, amen = t.get('shop'), t.get('amenity')
    if not shop and amen not in AMENITIES: continue
    if shop in SHOP_SKIP or t.get('office') or t.get('disused') or t.get('abandoned'): continue
    c = cat({'shop': shop, 'amenity': amen})
    if not c: continue
    if o.is_node():
        la, lo = o.location.lat, o.location.lon
    else:
        pts = [(n.lat, n.lon) for n in o.nodes if n.location.valid()]
        if len(pts) > 2 and pts[0] == pts[-1]: pts = pts[:-1]
        if not pts: continue
        la = sum(p[0] for p in pts) / len(pts); lo = sum(p[1] for p in pts) / len(pts)
    la, lo = round(la, 5), round(lo, 5)
    if not (S <= la <= N and W <= lo <= E): continue
    seen_obj += 1
    rows[(name.lower(), la, lo)] = [name, c, (t.get('brand') or '').strip(), lo, la]
print('read in %.0f s, %d candidates' % (time.time() - t0, seen_obj), flush=True)

# the same shop twice within about 25 m (a node and its building): one is enough
out = []; seen = collections.defaultdict(list)
for r in sorted(rows.values(), key=lambda r: (r[4], r[3])):
    if any(abs(o[3] - r[3]) < 0.0004 and abs(o[4] - r[4]) < 0.0003 for o in seen[r[0].lower()]): continue
    seen[r[0].lower()].append(r); out.append(r)
if not out:
    print('nothing found', file=sys.stderr); sys.exit(1)
os.makedirs(os.path.dirname(OUT) or '.', exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
print('wrote', OUT, len(out), 'rows,', os.path.getsize(OUT) // 1024, 'KB')
