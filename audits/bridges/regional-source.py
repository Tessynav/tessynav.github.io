"""Census of mapped bridge ways in a Geofabrik extract and candidate pack keys.

Requires pyosmium. Pass the public road builder checkout for its exact class
lists and coordinate quantization. This reads OSM without publishing a build.
"""
import argparse
import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

import osmium

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("extract")
parser.add_argument("builder", type=Path)
parser.add_argument("index", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
sys.path.insert(0, str(args.builder))
from build import CLS, LINKS, RAIL, cells_of, PACK

index = json.loads(args.index.read_text())
west, south, east, north = index["regions"][0]["bbox"]
ways = []
pack_keys = defaultdict(set)
invalid = Counter()

class Bridges(osmium.SimpleHandler):
    def way(self, way):
        tags = way.tags
        bridge = tags.get("bridge", "no")
        if bridge in {"no", "proposed", "abandoned"} or tags.get("area") == "yes":
            return
        highway, railway = tags.get("highway"), tags.get("railway")
        try:
            points = [(node.lon, node.lat) for node in way.nodes]
        except osmium.InvalidLocationError:
            invalid["way has missing node coordinates in extract"] += 1
            return
        if len(points) < 2:
            return
        # Include boundary crossings even when neither endpoint is inside.
        xs, ys = zip(*points)
        if max(xs) < west or min(xs) > east or max(ys) < south or min(ys) > north:
            return
        retained = highway in CLS or highway in LINKS or (
            railway in RAIL and tags.get("service") not in {"yard", "siding", "spur"}
        )
        mode = "rail" if railway else "road" if retained else (highway or "other")
        if retained:
            flat = [round(coordinate, 6) for point in points for coordinate in point]
            for x, y in cells_of(flat):
                pack_keys[f"{x // PACK}_{y // PACK}"].add(way.id)
        ways.append({
            "id": way.id, "name": tags.get("bridge:name") or tags.get("name"),
            "mode": mode, "highway": highway, "railway": railway, "bridge": bridge,
            "structuralClass": tags.get("bridge:structure"), "layer": tags.get("layer"),
            "widthTag": tags.get("width"), "lanesTag": tags.get("lanes"),
            "start": points[0], "end": points[-1], "expectedInRoadPacks": retained,
        })

Bridges().apply_file(args.extract, locations=True, idx="sparse_mem_array")
args.output.mkdir(parents=True, exist_ok=True)
with (args.output / "regional-source-ways.jsonl").open("w") as output:
    for way in sorted(ways, key=lambda entry: entry["id"]):
        output.write(json.dumps(way, ensure_ascii=False, separators=(",", ":")) + "\n")
with (args.output / "regional-bridge-pack-keys.csv").open("w") as output:
    writer = csv.writer(output, lineterminator="\n")
    writer.writerow(["pack", "sourceWayCount"])
    for key, ids in sorted(pack_keys.items()):
        writer.writerow([key, len(ids)])
summary = {
    "source": Path(args.extract).name, "bbox": [west, south, east, north],
    "publishedPackCount": index["packs"], "rawMappedWays": len(ways),
    "candidateBridgePacks": len(pack_keys),
    "candidatePackWays": sum(way["expectedInRoadPacks"] for way in ways),
    "waysByMode": dict(Counter(way["mode"] for way in ways)),
    "invalidExtractWays": dict(invalid),
    "method": "Way envelope against regional bbox; source-derived candidates, independent of the deployed inventory.",
}
(args.output / "regional-source-summary.json").write_text(json.dumps(summary, indent=2) + "\n")
print(json.dumps(summary))
