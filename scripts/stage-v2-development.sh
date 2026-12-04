#!/usr/bin/env bash
set -euo pipefail
if [[ $# != 1 ]]; then
  echo 'Usage: scripts/stage-v2-development.sh NEW_OUTPUT_DIRECTORY' >&2
  exit 2
fi
root=$(git rev-parse --show-toplevel)
mkdir -- "$1"
target=$(cd -- "$1" && pwd)
git -C "$root" archive HEAD v2 model3.glb trees account.html soon.html | tar -x -C "$target" --exclude=v2/tests
# Support both an isolated origin and an authenticated nested preview.
sed -i "s@location.replace('/v2/@location.replace('./v2/@g" "$target/soon.html"
mkdir -- "$target/vendor"
fetch() {
  curl -fsSL --retry 2 --max-time 30 "$1" -o "$target/vendor/$2"
}
maplibre='https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1'
three='https://cdn.jsdelivr.net/npm/three@0.158.0'
fetch "$maplibre/dist/maplibre-gl.css" maplibre-gl.css
fetch "$maplibre/dist/maplibre-gl.js" maplibre-gl.js
fetch "$three/build/three.min.js" three.min.js
fetch "$maplibre/LICENSE.txt" maplibre-LICENSE.txt
fetch "$three/LICENSE" three-LICENSE.txt
(cd -- "$target/vendor" && sha256sum -c <<'HASHES'
576b085fdd9487a65a19215328c1e086c07ce5bf6da09b666b3806d3d008dae9  maplibre-gl.css
be9633c4d870e26fb37f1cfe5c5a77181667114003ea16207ac7850d8da8add1  maplibre-gl.js
3b3a1c97de3ce65ec5b28c28d9f2805a738e9651622691ba771aa95c79d41d51  three.min.js
HASHES
)
git -C "$root" rev-parse HEAD > "$target/revision.txt"
revision=$(cat "$target/revision.txt")
sed -i "s@</head>@<meta name=\"mapkoon-revision\" content=\"$revision\"></head>@" "$target/v2/index.html"

