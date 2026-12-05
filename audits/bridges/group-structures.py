#!/usr/bin/env python3
"""Group OSM bridge records where topology supports a shared structure."""
import argparse
from collections import Counter, defaultdict
import json
from math import cos, hypot, radians
from pathlib import Path
import re
import sqlite3
import unicodedata

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("inventory", type=Path)
parser.add_argument("checkpoint", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
def normalize(value):
    text = unicodedata.normalize("NFKD", (value or "").casefold())
    return " ".join(re.findall(r"[a-z0-9]+", "".join(c for c in text if not unicodedata.combining(c))))

def distance(a, b):
    return 111195 * hypot((a[0]-b[0])*cos(radians((a[1]+b[1])/2)), a[1]-b[1])

ways = {r["id"]:r for line in (args.inventory / "regional-source-ways.jsonl").open() if (r:=json.loads(line))}
names = {key:normalize(row["name"]) for key,row in ways.items()}
edges = defaultdict(list)
for row in ways.values():
    for endpoint in ("start", "end"):
        edges[tuple(row[endpoint])].append(row["id"])
roots = {key:key for key in ways}
def root(key):
    while key != roots[key]:
        roots[key] = roots[roots[key]]
        key = roots[key]
    return key

def join(a,b):
    a,b = root(a),root(b)
    if a != b:
        roots[max(a,b)] = min(a,b)

for items in edges.values():
    unique = list(set(items))
    if len(unique) != 2:
        continue
    a,b = unique
    x,y = ways[a],ways[b]
    if (names[a] and names[a] == names[b] and
        x["mode"] == y["mode"] and x["layer"] == y["layer"] and
        (x["structuralClass"] == y["structuralClass"] or
         names[a].startswith(("pont ", "bridge ", "viaduc ")))):
        join(a,b)

# A pair of adjacent carriageways may have separate decks, or be part of
# one superstructure. Keep separate deck groups and link only the known
# named structural assemblies rather than merging ambiguous neighbors.
assemblies = {
    "samuel-de-champlain": {"roadAnchorWays":[1074359239,646417293],
      "pathwayWays":[646417305,646417312,701936759], "type":"cable-stayed and beam approaches"},
    "concorde": {"roadAnchorWays":[23027211,393737478], "type":"orthotropic steel box"},
}
groups = defaultdict(list)
for key in ways:
    groups[root(key)].append(key)
government = defaultdict(list)
for mtmd in json.loads((args.inventory / "bridge-inventory.json").read_text())["mtmdBridgePoints"]:
    name = normalize(mtmd["officialName"])
    if name:
        government[name].append(mtmd)
with sqlite3.connect(args.checkpoint.resolve().as_uri()+"?mode=ro", uri=True) as state:
    statuses = dict(state.execute("SELECT status,count(*) FROM packs GROUP BY status"))
    actual = {}
    for pack,body in state.execute("SELECT key,body FROM packs WHERE status=200"):
        for row in json.loads(body)["b"]:
            if len(row)>12 and row[12]=="b":
                actual.setdefault(row[0],set()).add(pack)
present = set(actual)
for assembly in assemblies.values():
    assembly["deckGroups"] = sorted({root(k) for k in assembly["roadAnchorWays"]})
quality = Counter()
typed = Counter()
args.output.mkdir(parents=True, exist_ok=True)
with (args.output / "structure-groups.jsonl").open("w") as output:
    for key,ids in sorted(groups.items()):
        ids.sort()
        way = ways[key]
        brackets = {ways[k]["structuralClass"] for k in ids if ways[k]["structuralClass"]}
        matched = []
        if names[key].startswith(("pont ", "bridge ", "viaduc ")):
            for record in government[names[key]]:
                loc = record["location"]
                if min(distance(loc,ways[k][end]) for k in ids for end in ("start","end"))<100:
                    matched.append(record)
        mtmd_types = sorted({r["structuralClass"] for r in matched if r["structuralClass"]})
        if brackets:
            kind = "+".join(sorted(brackets))
            source = "OSM"
        elif len(mtmd_types)==1:
            kind = mtmd_types[0]
            source = "MTMD name and proximity"
        else:
            kind = "unknown"
            source = None
        for assembly in assemblies.values():
            if key in assembly["deckGroups"]:
                kind, source = assembly["type"], "operator or municipal source"
        typed[kind] += 1
        if key in assemblies["samuel-de-champlain"]["deckGroups"]:
            renderer = "V2 bridge with specific Champlain structural model"
        elif key in assemblies["concorde"]["deckGroups"]:
            renderer = "V2 bridge with specific Concorde soffit"
        elif names[key] in ("pont victoria","pont jacques cartier"):
            renderer = "V2 bridge with existing dedicated structure"
        elif way["mode"]=="rail":
            renderer = "REM only when retained by the V2 loader"
        elif way["expectedInRoadPacks"]:
            renderer = "V2 frame and barriers when raised"
        else:
            renderer = "outside standard vehicle bridge pack classes"
        quality[renderer] += 1
        row = {"id":key,"wayIds":ids,"name":way["name"],"mode":way["mode"],
               "structuralClass":kind,"source":source,"registryCandidates":[r["id"] for r in matched],
               "confirmedPackWays":sorted(present.intersection(ids)),"renderer":renderer,
               "visualVerification":"pending","engineeringVerification":"pending","teslaVerification":"pending",
               "association":"endpoint continuity" if len(ids)>1 else "unpaired source way"}
        output.write(json.dumps(row,ensure_ascii=False,separators=(",",":"))+"\n")
with (args.output / "structure-group-summary.json").open("w") as output:
    json.dump({"ways":len(ways),"deckGroups":len(groups),"multiWayGroups":sum(len(x)>1 for x in groups.values()),
               "assemblies":assemblies,"structuralClasses":typed,"rendererCategories":quality,
               "checkpoint":statuses,"deployedBridgeWays":len(present),
               "deployedWaysAbsentFromDatedExtract":len(present.difference(ways))},output,indent=2,ensure_ascii=False)
    output.write("\n")
