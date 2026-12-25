#!/bin/sh
# Packs what build.py made for the page. Usage: pack.sh <folder>
set -e
cd "$(dirname "$0")/../.."
npx --yes gltfpack@0.24.0 -i "$1/deck.glb" -o src/assets/play/record-player.glb -cc -kn -km -kv -vtf -vp 14 -vn 10
cp "$1/deck.json" src/components/player/deck.json
python3 - "$1" <<'P'
import sys
from PIL import Image, ImageFilter
for name in ("deck-shade", "crate-shade", "deck-floor", "crate-floor"):
    picture = Image.open(f"{sys.argv[1]}/{name}.png").convert("L").filter(ImageFilter.GaussianBlur(0.7))
    picture.save(f"src/assets/play/record-{name}.webp", quality=74, method=6)
P
ls -la src/assets/play
