#!/usr/bin/env python3
"""Named consumer-facing businesses across Quebec from Overture Maps places -> v2/data/quebec-pois.json
Usage: build_quebec_pois.py [out.json] [--bbox S,W,N,E] [--release 2026-xx-xx.0] [--parquet 'glob']
DuckDB reads Overture's public places GeoParquet on AWS S3 (anonymous), straight to Quebec's box: only the matching row groups are fetched (seconds, not a download of the planet).
The release is the newest one in s3://overturemaps-us-west-2/release/ (found by listing the bucket), or --release, or the OVERTURE_RELEASE variable.
Rows: [name, category, brand_or_empty, lon, lat] (5 decimals), the same shape as places/<tile>.json, so names.js reads both the same way.
Overture Maps places data: CDLA Permissive 2.0 (c) Overture Maps Foundation."""
import json, sys, os, re, collections, urllib.request, xml.etree.ElementTree as ET
import duckdb

OUT = 'v2/data/quebec-pois.json'
BBOX = (45.0, -76.0, 47.5, -70.5)          # S, W, N, E: lat 45.0-47.5, lng -76.0 to -70.5
MINCONF = 0.70
args = sys.argv[1:]
REL = os.environ.get('OVERTURE_RELEASE'); GLOB = None
for flag in ('--bbox', '--release', '--parquet'):
    if flag in args:
        i = args.index(flag); v = args[i + 1]; del args[i:i + 2]
        if flag == '--bbox': BBOX = tuple(float(x) for x in v.split(','))
        elif flag == '--release': REL = v
        else: GLOB = v
if args: OUT = args[0]
S, W, N, E = BBOX

def latest_release():
    # anonymous bucket listing: release/<date>.<n>/ folders; the newest sorts last
    url = 'https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&prefix=release/&delimiter=/'
    with urllib.request.urlopen(url, timeout=60) as r:
        root = ET.fromstring(r.read())
    ns = {'s': 'http://s3.amazonaws.com/doc/2006-03-01/'}
    rel = sorted(p.find('s:Prefix', ns).text.split('/')[1] for p in root.findall('s:CommonPrefixes', ns))
    rel = [x for x in rel if re.match(r'\d{4}-\d{2}-\d{2}', x)]
    if not rel: raise SystemExit('no release found in the bucket listing')
    return rel[-1]

if not GLOB:
    REL = REL or latest_release()
    GLOB = 's3://overturemaps-us-west-2/release/%s/theme=places/type=place/*' % REL
    print('release', REL, flush=True)

con = duckdb.connect()
if GLOB.startswith('s3://'):
    con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; SET s3_url_style='path';")
cols = {r[0]: r[1] for r in con.execute("DESCRIBE SELECT * FROM read_parquet('%s', hive_partitioning=1)" % GLOB).fetchall()}
print('columns:', ', '.join(sorted(cols)), flush=True)
# the category: Overture's 'categories.primary' (older releases), 'taxonomy.primary' (newer), or 'basic_category'
parts = []
if 'categories' in cols: parts.append('categories.primary')
if 'taxonomy' in cols: parts.append('taxonomy.primary')
if 'basic_category' in cols: parts.append('basic_category')
if not parts: raise SystemExit('no category column in this release: ' + ', '.join(sorted(cols)))
catexpr = 'coalesce(' + ', '.join(parts) + ')'
brandexpr = 'brand.names.primary' if 'brand' in cols else 'NULL'
sql = """SELECT names.primary AS name, %s AS cat, %s AS brand, (bbox.xmin + bbox.xmax) / 2 AS lon, (bbox.ymin + bbox.ymax) / 2 AS lat
         FROM read_parquet('%s', hive_partitioning=1)
         WHERE bbox.xmin BETWEEN %f AND %f AND bbox.ymin BETWEEN %f AND %f AND confidence >= %f AND names.primary IS NOT NULL""" % (catexpr, brandexpr, GLOB, W, E, S, N, MINCONF)
rows_in = con.execute(sql).fetchall()
print('places in Quebec, confidence >= %.2f: %d' % (MINCONF, len(rows_in)), flush=True)

# not consumer-facing: home-based offices and personal services, cash machines, bus stops, head offices (the same list as names.js)
SKIP = re.compile(r"\b(ATM|guichet|parking|stationnement|borne|charging|supercharger|bus stop|arr[eê]t|western union|insta.?cheques?|money ?mart|cash ?store|payday|siege social|siège social)\b|\b(coaching|consulting|consultant|therap|yoga|massage|esth[eé]ti|accounting|comptable|notaire|avocat)", re.I)

def kind(cat, name, brand):
    """TN.Names.kindOf from names.js: the consumer-facing kinds only (None = not kept)"""
    c = (cat or '').lower(); n = name or ''
    if re.search(r'gas_station|fueling|fuel_station', c) or re.match(r'(esso|shell|petro-?canada|ultramar|couche-?tard|irving|sonic|harnois|crevier|mobil)\b', n, re.I): return 'fuel'
    if re.search(r'coffee|cafe|tea_|bakery|donut', c) or re.search(r'tim ?hortons?|starbucks|second cup|van houtte', n, re.I): return 'cafe'
    if re.search(r'restaurant|eatery|diner|pizza|burger|food_truck|sushi|steakhouse', c) or re.match(r'(st-?hubert|boustan|benny|mcdonald|subway|a&w)\b', n, re.I): return 'restaurant'
    if re.match(r'(bell|vid[eé]otron|fido|koodo|telus)\b', n, re.I): return 'shop'
    if re.search(r'convenience|supermarket|grocery|food_and_beverage_store|market', c) or re.match(r'(iga|provigo|metro|maxi|super c|adonis|walmart|costco|dollarama)\b', n, re.I): return 'grocery'
    if re.search(r'pharmacy|drug_store', c): return 'pharmacy'
    if re.search(r'bank_or_credit_union|^bank', c) or re.match(r'(rbc|td |bmo|scotiabank|banque|desjardins|cibc)\b', n, re.I): return 'bank'
    if re.search(r'hospital|urgent_care', c): return 'hospital'
    if re.search(r'^bar$|pub|nightclub|brewery|lounge', c): return 'bar'
    if re.search(r'dental', c): return 'dentist'
    if re.search(r'gym|fitness', c): return 'gym'
    if re.search(r'personal_or_beauty|hair|barber|salon', c): return 'hairdresser'
    if re.search(r'auto_dealer|automotive_service|car_wash|tire', c): return 'car'
    if re.search(r'_store$|^shopping|mall|hotel|lodging|cinema|movie|bookstore|bank', c): return 'shop'
    if not c and (brand or re.match(r'(banque|boutique|cafe|café|restaurant|pizz|pharm|marché|marche|depanneur|dépanneur)\b', n, re.I)): return 'shop'
    return None

rows = {}
for name, cat, brand, lon, lat in rows_in:
    name = (name or '').strip()
    if SKIP.search(name) or not kind(cat, name, brand): continue
    nm = re.sub(r'\s+#?\d{2,5}$', '', name); nm = re.sub(r'\s+', ' ', nm).strip()
    if len(nm) < 2 or len(nm) > 40: continue
    la, lo = round(lat, 5), round(lon, 5)
    rows[(name.lower(), la, lo)] = [name, cat or '', (brand or '').strip(), lo, la]

# the same shop twice within about 25 m: one is enough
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
