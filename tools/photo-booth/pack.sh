#!/bin/sh
# Packs what build.py or cabin.py made for the page.
# Usage: pack.sh <folder> [cabin]
set -e
cd "$(dirname "$0")/../.."
if [ "$2" = cabin ]; then
  for layout in wide tall; do
    npx --yes gltfpack@0.24.0 -i "$1/$layout.glb" -o "public/play/cabin-$layout.glb" -cc -kn -km -kv -vtf -vp 14 -vn 10
  done
  python3 - "$1" <<'P'
import json
import sys
import numpy
from PIL import Image, ImageFilter
layouts = ("wide", "tall")
for layout in layouts:
    # Red is the light from above, green the tubes, blue the ring around the tray.
    light = Image.fromarray(numpy.load(f"{sys.argv[1]}/{layout}-light.npy")).filter(ImageFilter.GaussianBlur(0.9))
    light.save(f"public/play/cabin-{layout}-light.webp", quality=88, method=6)
sizes = {layout: json.load(open(f"{sys.argv[1]}/{layout}.json")) for layout in layouts}
json.dump(sizes, open("src/components/cabin/sizes.json", "w"), indent=1)
P
  ls -la public/play/cabin-*
  exit
fi
for layout in wide tall; do
  npx --yes gltfpack@0.24.0 -i "$1/$layout.glb" -o "public/play/booth-$layout.glb" -cc -kn -km -kv -vtf -vp 14 -vn 10
done
python3 - "$1" <<'P'
import json
import sys
from PIL import Image, ImageFilter
layouts = ("wide", "tall")
for name in (f"{layout}-{kind}" for layout in layouts for kind in ("shade", "wall")):
    picture = Image.open(f"{sys.argv[1]}/{name}.png").convert("L").filter(ImageFilter.GaussianBlur(0.7))
    picture.save(f"public/play/booth-{name}.webp", quality=76, method=6)
sizes = {layout: json.load(open(f"{sys.argv[1]}/{layout}.json")) for layout in layouts}
json.dump(sizes, open("src/components/booth/sizes.json", "w"), indent=1)
P
ls -la public/play/booth-*
