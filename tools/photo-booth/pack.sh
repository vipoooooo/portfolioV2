#!/bin/sh
# Packs what build.py made for the page.
# Usage: pack.sh <folder> [wide or tall, or both without it]
set -e
cd "$(dirname "$0")/../.."
layouts="${2:-wide tall}"
for layout in $layouts; do
  npx --yes gltfpack@0.24.0 -i "$1/$layout.glb" -o "src/assets/play/booth-$layout.glb" -cc -kn -km -kv -vtf -vp 14 -vn 10
done
python3 - "$1" $layouts <<'P'
import json
import sys
from PIL import Image, ImageFilter
layouts = sys.argv[2:]
for name in (f"{layout}-{kind}" for layout in layouts for kind in ("shade", "wall")):
    picture = Image.open(f"{sys.argv[1]}/{name}.png").convert("L").filter(ImageFilter.GaussianBlur(0.7))
    picture.save(f"src/assets/play/booth-{name}.webp", quality=76, method=6)
sizes = json.load(open("src/components/booth/sizes.json"))
sizes |= {layout: json.load(open(f"{sys.argv[1]}/{layout}.json")) for layout in layouts}
json.dump(sizes, open("src/components/booth/sizes.json", "w"), indent=1)
P
ls -la src/assets/play/booth-*
