#!/bin/sh
# Packs what build.py made for the page. Usage: pack.sh <folder>
set -e
cd "$(dirname "$0")/../.."
for layout in wide tall; do
  npx --yes gltfpack@0.24.0 -i "$1/$layout.glb" -o "public/play/button-$layout.glb" -cc -kn -km -kv -vtf -vp 14 -vn 10
done
python3 - "$1" <<'P'
import json
import sys
from PIL import Image, ImageFilter
layouts = ("wide", "tall")
for name in (f"{layout}-{kind}" for layout in layouts for kind in ("shade", "floor")):
    picture = Image.open(f"{sys.argv[1]}/{name}.png").convert("L").filter(ImageFilter.GaussianBlur(0.7))
    picture.save(f"public/play/button-{name}.webp", quality=74, method=6)
panels = {layout: json.load(open(f"{sys.argv[1]}/{layout}.json")) for layout in layouts}
json.dump(panels, open("src/components/button/panels.json", "w"), indent=1)
P
ls -la public/play
