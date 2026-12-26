"""
Models the metal parts of the photo booth, lying on their back: x runs along
the wall, y up the wall, and z out of it, towards whoever looks at it.
  Blender --background --python tools/photo-booth/build.py -- <folder> <wide or tall>
One unit is ten centimetres. See README.md next to this file.
"""
import json
import math
import os
import sys

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "record-player")]
from shade import bake, daylight, floor, show, unwrap  # noqa: E402
from shapes import (arc, box, join, lathe, moulding, obj, place)  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT, LAYOUT = ARGS[:2]
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

# x, y of the middle, then width and height. The tray keeps the proportions of
# the real one: 27 by 66 centimetres. On phones it hangs below the camera.
BAND = 0.4
DEEP = 0.95
GLASS = 0.2
# How round the corners of an opening are, and how far the tray's floor rises.
ROUND = 0.1
SLOPE = 0.2
SPEC = {
    "wide": dict(
        window=(-1.875, 0.99, 4.9, 6.27), flashes=[(-5.2, 0.99, 1.15, 6.27), (1.45, 0.99, 1.15, 6.27)],
        plate=(-1.875, -3.285, 7.8, 1.68), lamps=0.46, sides=2.55,
        sign=(4.4, 3.45, 2.1, 1.35), tray=(4.4, -0.825, 2.75, 6.6),
    ),
    "tall": dict(
        window=(0, 0.36, 5.3, 6.8), flashes=[(0, 4.41, 5.3, 0.86)],
        plate=(0, -4.03, 5.3, 1.54), lamps=0.36, sides=1.72,
        # The sign that speaks glides down to the tray here, so there is no plate.
        sign=None, tray=(0, -12.475, 2.75, 6.6),
    ),
}[LAYOUT]
WINDOW, FLASHES, PLATE, SIGN, TRAY = (SPEC[name] for name in ("window", "flashes", "plate", "sign", "tray"))
BUTTON = (PLATE[0], PLATE[1], 0.56)
# Above the lamps are their numbers, below them a name. This much higher, all
# three together stand as far from the top of the plate as from its bottom.
LIFT = 0.062
LAMPS = [(PLATE[0] - SPEC["sides"] + (i - 1.5) * SPEC["lamps"], PLATE[1] + LIFT) for i in range(4)]

still, joined = [], {}
add = still.append


def rim(at, size, band, radius=0.03):
    """The dark chrome frame: a bright edge, one broad band, a round lip."""
    (x, y), (w, h) = at, size
    k = band / BAND
    path = [(0, 0), (0, 0.13)] + [(0.016 - ex, 0.13 + ez) for ex, ez in arc(0, 0, 0.016, 0, 90, 4)]
    path += [(0.034, 0.146), (0.042, 0.136), (0.05, 0.134)]
    # The band is hollow, only just, so that the room lies broad and soft in it.
    start, end = 0.05, band - 0.11 * k
    for i in range(1, 15):
        t = i / 14
        path.append((start + (end - start) * t, 0.134 - 0.072 * math.sin(t * math.pi / 2) ** 1.1))
    path += [(band - 0.03 * k, 0.06)]
    add(place(moulding("rim", w, h, [radius] * 4, path, "chrome"), x, y))
    # The lip has rounder corners than the frame. It rolls into the opening.
    wide = 0.115 * k
    lip = [(0, 0.05), (0, 0.074)] + [(0.01 - ex, 0.074 + ez) for ex, ez in arc(0, 0, 0.01, 0, 90, 3)]
    lip += [(0.022, 0.084), (0.028, 0.066)]
    r = (wide - 0.028) / 2
    lip += [(0.028 + r - ex, 0.066 + ez * 0.9) for ex, ez in arc(0, 0, r, 0, 180, 12)]
    lip += [(wide, -0.03)]
    out = band - wide
    add(place(moulding("lip", w - 2 * out, h - 2 * out, [ROUND + wide] * 4, lip, "lip"), x, y))


def inside(made):
    """Turns a shape around, for looking into it."""
    made.data.flip_normals()
    return made


def recess(at, size, deep, mat, floor_mat, radius=ROUND + 0.012, draft=0.04, lid=True, slope=0.0):
    """A box that goes into the wall, with round corners at the back too. Its
    floor may slope, so that what falls in slides to the back."""
    (x, y), (w, h) = at, (size[0] + 0.024, size[1] + 0.024)
    soft = 0.1
    path = [(0, 0.03), (0, -0.09)]
    path += [(draft * (deep - soft) / deep, -deep + soft)]
    path += [(draft + soft - ex, -deep + soft - ez) for ex, ez in arc(0, 0, soft, 0, 90, 6)]
    made = [inside(moulding("recess", w, h, [radius] * 4, path, mat))]
    if lid:
        end = [(draft + soft, -deep), (draft + soft + 0.02, -deep)]
        back = moulding("back", w, h, [radius] * 4, end, floor_mat, True)
        if back.data.polygons[-1].normal.z < 0:
            back.data.flip_normals()
        made.append(back)
    for part in made:
        for vert in part.data.vertices:
            vert.co.y += slope * max(0, -vert.co.z / deep) * (0.5 - vert.co.y / h)
        add(place(part, x, y))


def screw(x, y, z, turn, r=0.062):
    """Countersunk, with a cross in it. No two were turned equally far."""
    add(place(lathe("sink", [(r * 1.22, z + 0.0015), (r * 1.1, z + 0.003), (r * 1.02, z - 0.006)], "dark", 40), x, y))
    head = [(r, z - 0.004)] + arc(r - 0.01, z + 0.002, 0.01, 0, 90, 3) + [(r * 0.5, z + 0.016), (0, z + 0.018)]
    add(place(lathe("screw", head, "screw", 40), x, y))
    for i in (0, 1):
        slot = box("slot", (r * 1.15, r * 0.24, 0.006), "dark", 0)
        slot.rotation_euler = (0, 0, turn + i * math.pi / 2)
        add(place(slot, x, y, z + 0.0165))


def sheet(at, size, thick, mat, radius=0.05):
    """A flat piece of steel with a fine broken edge."""
    (x, y), (w, h) = at, size
    edge = 0.014
    path = [(0, 0), (0, thick - edge)] + [(edge - ex, thick - edge + ez) for ex, ez in arc(0, 0, edge, 0, 90, 3)]
    path += [(0.03, thick)]
    add(place(moulding("sheet", w, h, [radius] * 4, path, mat, True), x, y))


# --- The tray where the photos arrive, and the sign above it.
rim(TRAY[:2], TRAY[2:], BAND)
recess(TRAY[:2], (TRAY[2] - 2 * BAND, TRAY[3] - 2 * BAND), DEEP, "tray", "tray", slope=SLOPE)
if SIGN:
    sheet(SIGN[:2], SIGN[2:], 0.035, "plate", 0.03)
for sx in (-1, 1) if SIGN else ():
    for sy in (-1, 1):
        screw(SIGN[0] + sx * (SIGN[2] / 2 - 0.13), SIGN[1] + sy * (SIGN[3] / 2 - 0.13), 0.035, 0.3 + sx * 0.5 + sy * 0.9, 0.042)

# --- The window, with the glass a little way in.
rim(WINDOW[:2], WINDOW[2:], BAND)
recess(WINDOW[:2], (WINDOW[2] - 2 * BAND, WINDOW[3] - 2 * BAND), GLASS, "dark", "dark", lid=False)

# --- The flash: ribbed frosted glass in frames of the same family.
frost = []
for x, y, w, h in FLASHES:
    band = 0.2
    rim((x, y), (w, h), band)
    recess((x, y), (w - 2 * band, h - 2 * band), 0.1, "dark", "dark", lid=False)
    gw, gh = w - 2 * band - 0.012, h - 2 * band - 0.012
    # Flutes run along the long side, each a shallow round.
    long_y = gh > gw
    length, wide = (gh, gw) if long_y else (gw, gh)
    flutes, steps, rows = 7, 8, 10
    line = flutes * steps + 1
    verts, uvs, faces = [], [], []
    for i in range(rows + 1):
        for j in range(line):
            u, v = j / (line - 1), i / rows
            t = (j / steps) % 1
            # The whole pane bulges a little, too.
            z = -0.06 + 0.022 * abs(math.sin(t * math.pi)) ** 0.7 + 0.05 * (1 - (2 * u - 1) ** 2)
            across, along = (u - 0.5) * wide, (v - 0.5) * length
            verts.append((x + across, y + along, z) if long_y else (x + along, y + across, z))
            uvs.append((u, v))
    for i in range(rows):
        for j in range(line - 1):
            a = i * line + j
            faces.append((a, a + 1, a + line + 1, a + line))
    pane = obj("pane", verts, faces, "frost", uvs)
    if pane.data.polygons[0].normal.z < 0:
        pane.data.flip_normals()
    for face in pane.data.polygons:
        face.use_smooth = True
    frost.append(pane)

# --- The plate with the button and the four lamps that count.
sheet(PLATE[:2], PLATE[2:], 0.05, "plate", 0.07)
for sx in (-1, 1):
    for sy in (-1, 1):
        screw(PLATE[0] + sx * (PLATE[2] / 2 - 0.17), PLATE[1] + sy * (PLATE[3] / 2 - 0.17), 0.05, 1.1 + sx * 0.8 + sy * 0.35)
P = 0.05
bx, by, br = BUTTON
collar = [(br + 0.13, P - 0.01), (br + 0.13, P + 0.03)] + arc(br + 0.11, P + 0.05, 0.02, 0, 90, 4)
collar += [(br + 0.075, P + 0.07)] + arc(br + 0.06, P + 0.055, 0.015, 90, 180, 3) + [(br + 0.03, P - 0.12)]
add(place(lathe("collar", collar, "steel", 128), bx, by))
add(place(lathe("pit", [(br + 0.032, P - 0.03), (0, P - 0.03)], "dark", 64), bx, by))
for i in range(90):
    # A ring of fine teeth around the collar, to hold on to.
    t = 2 * math.pi * i / 90
    tooth = box("tooth", (0.02, 0.02, 0.04), "steel", 0)
    tooth.rotation_euler = (0, 0, t + math.pi / 4)
    add(place(tooth, bx + (br + 0.129) * math.cos(t), by + (br + 0.129) * math.sin(t), P + 0.022))
for x, y in LAMPS:
    bezel = [(0.115, P - 0.01), (0.115, P + 0.012)] + arc(0.103, P + 0.022, 0.012, 0, 90, 3)
    bezel += arc(0.094, P + 0.022, 0.012, 90, 180, 3) + [(0.082, P - 0.02)]
    add(place(lathe("bezel", bezel, "steel", 64), x, y))
    add(place(lathe("socket", [(0.083, P + 0.001), (0, P + 0.001)], "dark", 32), x, y))

# --- What moves or lights up on its own.
dome = [(br, -0.16), (br, 0.05)] + arc(br - 0.045, 0.05, 0.045, 0, 78, 7)
rise = dome[-1]
# A fine groove, and inside it a polished dome that sees the whole room.
dome += [(rise[0] - 0.012, rise[1] - 0.012), (rise[0] - 0.024, rise[1])]
rim_r, up = rise[0] - 0.024, 0.125
for i in range(1, 25):
    t = i / 24
    r = rim_r * (1 - t)
    dome.append((r, rise[1] + up * (1 - (r / rim_r) ** 2)))
joined["button"] = join("button", [lathe("b", dome, "button", 160)])
jewel = [(0.08, 0.0)] + arc(0.0, 0.0, 0.08, 8, 90, 8)
joined["lamp"] = join("lamp", [lathe("l", [(r, z * 0.72 + 0.004) for r, z in jewel], "lamp", 48)])
flash = join("flash", frost)

booth = join("booth", still)
under = bmesh.new()
under.from_mesh(booth.data)
bmesh.ops.delete(under, geom=[face for face in under.faces if face.normal.z < -0.95], context="FACES")
under.to_mesh(booth.data)
under.free()
print("SIZES", {made.name: len(made.data.polygons) for made in bpy.data.objects})

# --- The soft shade that the parts keep from each other and from the wall.
daylight(16 if "--quick" in ARGS else 160, 1.3)
stand_ins = []
button = joined["button"].copy()
bpy.context.collection.objects.link(button)
button.location = (bx, by, P)
stand_ins.append(button)
boxes = [WINDOW, *FLASHES, PLATE, *([SIGN] if SIGN else []), TRAY]
left, right = min(b[0] - b[2] / 2 for b in boxes), max(b[0] + b[2] / 2 for b in boxes)
low, high = min(b[1] - b[3] / 2 for b in boxes), max(b[1] + b[3] / 2 for b in boxes)
WALL = [(left + right) / 2, (low + high) / 2, right - left + 1.6, high - low + 1.6]
unwrap(booth)
ground = floor(*WALL[2:])
place(ground, *WALL[:2])
# The wall is only there for its own picture; it would close the openings.
show([booth.name, flash.name, "floor"] + [made.name for made in stand_ins])
bake(ground, LAYOUT + "-wall", 512, OUT)
show([booth.name] + [made.name for made in stand_ins])
bake(booth, LAYOUT + "-shade", 1024, OUT)
for made in stand_ins + [ground]:
    bpy.data.objects.remove(made)
show([made.name for made in bpy.data.objects])

# --- Out it goes, with everything the page needs to know about sizes.
json.dump({
    "window": WINDOW, "opening": [WINDOW[2] - 2 * BAND, WINDOW[3] - 2 * BAND], "glass": -GLASS + 0.03,
    "flashes": FLASHES, "plate": PLATE, "face": P, "lamps": LAMPS, "button": BUTTON,
    "sign": SIGN, "signFace": 0.035, "tray": TRAY, "mouth": [TRAY[2] - 2 * BAND, TRAY[3] - 2 * BAND],
    "deep": DEEP, "slope": SLOPE, "wall": WALL,
}, open(os.path.join(OUT, LAYOUT + ".json"), "w"), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, LAYOUT + ".blend"))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, LAYOUT + ".glb"), export_format="GLB", export_yup=True,
    export_apply=False, export_materials="EXPORT", export_texcoords=True,
    export_normals=True, export_animations=False)
