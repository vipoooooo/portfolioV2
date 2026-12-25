#!/bin/sh
# Puts the pictures of build.py into one strip for the page: from up to down,
# by day on the left and at night on the right. Usage: pack.sh <folder>
set -e
cd "$(dirname "$0")/../.."
mkdir -p public/site
python3 - "$1" <<'E'
import sys
from glob import glob
from PIL import Image, ImageChops

SIZE, EDGE = 160, 16
# The shadow has to be gone where the picture ends.
ramp = [min(i / EDGE, (SIZE - 1 - i) / EDGE, 1) for i in range(SIZE)]
soft = [p * p * (3 - 2 * p) for p in ramp]
fade = Image.new("L", (SIZE, SIZE))
fade.putdata([round(255 * x * y) for y in soft for x in soft])
rows = len(glob(f"{sys.argv[1]}/day-*.png"))
strip = Image.new("RGBA", (SIZE * 2, SIZE * rows))
for column, light in enumerate(("day", "night")):
    for row in range(rows):
        picture = Image.open(f"{sys.argv[1]}/{light}-{row:02d}.png").convert("RGBa")
        picture = picture.resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
        # Transparency is packed without loss, and the grain in a soft shadow is
        # heavy: steps of three are too small to see and save a third.
        shadow = ImageChops.multiply(picture.getchannel("A"), fade)
        # At the size of a letter a full shadow is a smudge. Only the shadow is black.
        r, g, b, _ = picture.split()
        black = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda value: 255 if value < 10 else 0)
        shadow = Image.composite(shadow.point(lambda value: round(value * 0.45)), shadow, black)
        picture.putalpha(shadow.point(lambda value: 255 if value > 250 else value // 3 * 3))
        strip.paste(picture, (column * SIZE, row * SIZE))
strip.save("public/site/light-switch.webp", quality=74, method=6)
E
ls -la public/site
