#!/bin/sh
# Packs what build.py made for the page.
# Usage: pack.sh <folder>
set -e
cd "$(dirname "$0")/../.."
for layout in wide tall; do
  npx --yes gltfpack@0.24.0 -i "$1/$layout.glb" -o "src/assets/play/booth-$layout.glb" -cc -kn -km -kv -vtf -vp 14 -vn 10
done
python3 - "$1" <<'P'
import json
import sys
from PIL import Image, ImageFilter
layouts = ("wide", "tall")
for name in (f"{layout}-{kind}" for layout in layouts for kind in ("shade", "wall")):
    picture = Image.open(f"{sys.argv[1]}/{name}.png").convert("L").filter(ImageFilter.GaussianBlur(0.7))
    picture.save(f"src/assets/play/booth-{name}.webp", quality=76, method=6)
sizes = {layout: json.load(open(f"{sys.argv[1]}/{layout}.json")) for layout in layouts}
json.dump(sizes, open("src/components/booth/sizes.json", "w"), indent=1)
P
ls -la src/assets/play/booth-*
