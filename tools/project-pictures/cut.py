"""
Takes the painted background out of the Filelog pictures, so that the page can
put its own behind them: light by day, a lamp in a dark room at night.
  python3 tools/project-pictures/cut.py
Needs Pillow and numpy. The .jpg files beside this one are the originals.
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, "..", "..", "public", "work")
BAND = 4
"""So many pixels along the edges are a mix of the thing and the background."""


def near(mask, far):
    """Everything within so many pixels of the mask."""
    grown = Image.fromarray(np.where(mask, 255, 0).astype("uint8")).filter(ImageFilter.MaxFilter(2 * far + 1))
    return np.asarray(grown) > 0


for name in ("final", "f-final", "f-comp", "f-screens"):
    picture = np.asarray(Image.open(os.path.join(HERE, name + ".jpg")).convert("RGB")).astype(float)
    paper = picture[3, 3]
    off = np.abs(picture - paper).max(axis=2)
    # Only what touches the outside is background, not something light in the app.
    flat = ImageOps.expand(Image.fromarray(np.where(off < 9, 255, 0).astype("uint8")), 1, 255)
    ImageDraw.floodfill(flat, (0, 0), 128)
    outside = np.asarray(flat)[1:-1, 1:-1] == 128
    band = near(outside, BAND) & ~outside
    # In the band: how far is it from paper to the darkest thing close by?
    dark = np.asarray(Image.fromarray(picture.astype("uint8")).filter(ImageFilter.MinFilter(2 * BAND + 1))).astype(float)
    mix = (paper - picture).sum(axis=2) / np.maximum((paper - dark).sum(axis=2), 1)
    alpha = np.where(outside, 0, np.where(band, np.clip(mix * 1.08 - 0.08, 0, 1), 1))
    solid = np.maximum(alpha, 1e-3)[..., None]
    colour = np.where(band[..., None], np.clip((picture - paper * (1 - solid)) / solid, 0, 255), picture)
    # Specks that the first cut left beside the devices: nothing solid is near.
    alpha[band & ~near(~band & ~outside, BAND + 1)] = 0
    out = np.dstack([colour, alpha * 255]).round().astype("uint8")
    path = os.path.join(WORK, name + ".webp")
    cut = Image.fromarray(out)
    if name == "final":
        # The page sets the space around these devices, so none is left here.
        cut = cut.crop(cut.getchannel("A").point(lambda a: 255 * (a > 40)).getbbox())
        print("final is now", cut.size)
    cut.save(path, quality=84, method=6)
    print(name, os.path.getsize(path) // 1024, "kB")
