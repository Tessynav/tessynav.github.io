#!/usr/bin/env python3
"""Montréal places from Overture Maps (places theme: CDLA Permissive 2.0) -> small JSON tiles on a 0.02 degree grid.
Usage: build_places.py in.geojson outdir
Each tile places/<cx>_<cy>.json is a list of [name, category, brand_or_empty, lon, lat] (5 decimals), best first."""
import json,sys,os,math,collections
src,out=sys.argv[1],sys.argv[2]
G=0.02
tiles=collections.defaultdict(list);n=0;skip=0;seenkeys=[]
def rd(line):
    line=line.strip().rstrip(',')
    if not line.startswith('{'): return None
    try:return json.loads(line)
    except Exception:return None
txt=open(src,encoding='utf-8').read()
feats=[]
try:
    d=json.loads(txt);feats=d.get('features',[])
except Exception:
    feats=[f for f in (rd(l) for l in txt.splitlines()) if f]
for f in feats:
    p=f.get('properties',{});g=f.get('geometry') or {}
    if g.get('type')!='Point': continue
    nm=(p.get('names') or {}).get('primary') if isinstance(p.get('names'),dict) else None
    if not nm: skip+=1;continue
    conf=p.get('confidence')
    if conf is not None and conf<0.55: skip+=1;continue
    if p.get('operating_status') not in (None,'open'): skip+=1;continue
    cat=''
    for key in ('basic_category',):
        if isinstance(p.get(key),str) and p.get(key): cat=p[key];break
    if not cat:
        t=p.get('taxonomy')
        if isinstance(t,dict): cat=t.get('primary') or ''
    if not cat:
        c=p.get('categories')
        if isinstance(c,dict): cat=c.get('primary') or ''
    if not seenkeys: seenkeys.append(sorted(p.keys()));print('property keys:',seenkeys[0]);print('sample:',json.dumps(p)[:600])
    b=p.get('brand');br=''
    if isinstance(b,dict):
        br=((b.get('names') or {}).get('primary')) or ''
    lon,lat=g['coordinates'][:2]
    cx,cy=math.floor(lon/G),math.floor(lat/G)
    tiles[(cx,cy)].append([nm[:40],cat[:40],br[:30],round(lon,5),round(lat,5),conf or 0]);n+=1
os.makedirs(out,exist_ok=True)
for k,v in tiles.items():
    v.sort(key=lambda r:-r[5])
    json.dump([r[:5] for r in v],open(os.path.join(out,'%d_%d.json'%k),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
json.dump({'built':__import__('time').strftime('%Y-%m-%d'),'places':n,'tiles':len(tiles),'keys':sorted('%d_%d'%k for k in tiles),'grid':G,'source':'Overture Maps Foundation, places theme, CDLA Permissive 2.0'},open(os.path.join(out,'index.json'),'w'))
print('places',n,'skipped',skip,'tiles',len(tiles))
