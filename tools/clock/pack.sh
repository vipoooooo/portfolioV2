#!/bin/sh
# Packs what build.py made for the page. Usage: pack.sh <folder>
set -e
cd "$(dirname "$0")/../.."
npx --yes gltfpack@0.24.0 -i "$1/clock.glb" -o src/assets/play/clock.glb -cc -kn -km -kv -vtf -vp 14 -vn 10
mkdir -p src/components/clock
python3 - "$1" <<'P'
import shutil
import sys
from PIL import Image, ImageFilter
for name in ("shade", "window", "floor"):
    picture = Image.open(f"{sys.argv[1]}/{name}.png").convert("L").filter(ImageFilter.GaussianBlur(0.8))
    picture.save(f"src/assets/play/clock-{name}.webp", quality=78, method=6)
shutil.copy(f"{sys.argv[1]}/clock.json", "src/components/clock/clock.json")
P
ls -la src/assets/play/clock*
