"""
Models the button machine, the white sibling of the record player.
  Blender --background --python tools/button-machine/build.py -- <folder> <wide or tall>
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
from shapes import (arc, box, join, lathe, moulding, place, slab)  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT, LAYOUT = ARGS[:2]
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

# The numbers that the page needs too; they are written to <layout>.json.
# Phones get a machine of their own: the button on top, the controls below it.
R, TOP = 0.34, 0.56
KEY = (0.68, 0.46)
KNOB = (0.27, 0.25)
W, D, WELL, SCREEN, SLOT, KEYS, KNOBS = {
    "wide": (
        5.6, 3.6, (-1.0, 0.46, 3.16, 1.98, 0.05), (1.72, 1.09, 1.72, 0.74), (1.72, 1.635, 1.36),
        [(-2.23 + i * 0.82, -1.17) for i in range(4)],
        [(1.27, 0.12), (2.17, 0.12), (1.27, -1.03), (2.17, -1.03)],
    ),
    "tall": (
        3.7, 5.0, (0, 0.24, 3.16, 1.74, 0.05), (0, 1.63, 3.1, 0.7), (0.78, 2.26, 1.36),
        [((i - 1.5) * 0.82, -1.06) for i in range(4)],
        [((i - 1.5) * 0.84, -1.84) for i in range(4)],
    ),
}[LAYOUT]
KNOBS = dict(zip(("round", "bounce", "size", "colour"), KNOBS))

still, joined = [], {}
add = still.append

# --- The body, layered like the record player: feet, base, shadow gap, plate.
for x in (-1, 1):
    for y in (-1, 1):
        at = (x * (W / 2 - 0.6), y * (D / 2 - 0.5))
        add(place(lathe("foot", [(0, 0), (0.23, 0), (0.25, 0.02), (0.25, 0.06), (0.22, 0.075)], "rubber", 48), *at))
        add(place(lathe("cone", [(0.22, 0.075), (0.28, 0.085)] + arc(0.27, 0.105, 0.012, -60, 90, 3) + [(0.23, 0.125), (0.23, 0.2)], "metal", 64), *at))
add(slab("base", W, D, R, 0.17, 0.27, "body", 0.02, floor=True))
add(slab("gap", W, D, R, 0.26, 0.335, "dark", 0.004, inset=0.06, lid=False))


def hollow(name, at, size, radius, deep, floor, soft=0.016):
    """The walls and the floor of a place that is sunk into the plate."""
    w, d = size
    wall = [(-soft, TOP)] + [(-soft + ex, TOP - soft + ez) for ex, ez in arc(0, 0, soft, 67.5, 0, 3)]
    add(place(moulding(name, w, d, [radius] * 4, wall + [(0, TOP - deep)], "body"), *at))
    add(place(moulding(name + "-floor", w, d, [radius] * 4, [(0, TOP - deep), (0.02, TOP - deep)], floor, True), *at))


# --- The plate, with a real opening wherever something is sunk into it.
plate = slab("plate", W, D, R, 0.322, TOP, "body", 0.045)
cuts = [((WELL[0], WELL[1]), (WELL[2], WELL[3]), 0.26), ((SCREEN[0], SCREEN[1]), (SCREEN[2], SCREEN[3]), 0.09)]
for (cx, cy), (cw, cd), cr in cuts:
    cutter = place(moulding("cutter", cw + 0.032, cd + 0.032, [cr + 0.016] * 4, [(0, TOP - 0.12), (0, TOP + 0.1)], "body", True), cx, cy)
    # A closed shape, or nothing is cut.
    bpy.context.view_layer.objects.active = cutter
    bpy.ops.object.select_all(action="DESELECT")
    cutter.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.region_to_loop()
    bpy.ops.mesh.edge_face_add()
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    cut = plate.modifiers.new("cut", "BOOLEAN")
    cut.operation, cut.object, cut.solver = "DIFFERENCE", cutter, "EXACT"
    bpy.context.view_layer.objects.active = plate
    bpy.ops.object.modifier_apply(modifier="cut")
    bpy.data.objects.remove(cutter)
# The large flat top decides how light falls on it, not its rounded edges.
plate.data.use_auto_smooth = True
flat = plate.modifiers.new("flat", "WEIGHTED_NORMAL")
flat.weight, flat.keep_sharp = 100, True
bpy.context.view_layer.objects.active = plate
bpy.ops.object.modifier_apply(modifier="flat")
add(plate)
hollow("well", WELL[:2], WELL[2:4], 0.26, WELL[4], "body")
hollow("screen", SCREEN[:2], SCREEN[2:4], 0.09, 0.03, "dark")
# A thin metal line around the glass, like the rings around the keys.
line = [(-0.03, TOP - 0.01)] + [(-0.03 + 0.006 - ex, TOP + ez) for ex, ez in arc(0, 0, 0.006, 0, 90, 2)]
line += [(-0.012 + ex, TOP + ez) for ex, ez in arc(0, 0, 0.006, 90, 0, 2)] + [(-0.004, TOP - 0.012)]
add(place(moulding("screen-ring", SCREEN[2], SCREEN[3], [0.1] * 4, line, "metal"), *SCREEN[:2]))

# --- Four corner screws, and the slot where the paper comes out.
for x in (-1, 1):
    for y in (-1, 1):
        turn = 0.4 + x * 0.7 + y * 1.1
        at = (x * (W / 2 - 0.16), y * (D / 2 - 0.16))
        add(place(lathe("sink", [(0.054, TOP - 0.004), (0.052, TOP + 0.002), (0.042, TOP + 0.002)], "dark", 40), *at))
        add(place(lathe("screw", [(0.045, TOP - 0.002)] + arc(0.037, TOP + 0.004, 0.008, 0, 90, 3) + [(0.02, TOP + 0.013), (0, TOP + 0.013)], "metal", 40), *at))
        # The six-sided hole for the key.
        hole = lathe("hex", [(0.022, TOP + 0.0136), (0, TOP + 0.0136)], "dark", 6)
        hole.rotation_euler = (0, 0, turn)
        add(place(hole, *at))
sx, sy, long = SLOT
add(place(moulding("lips", long + 0.2, 0.2, [0.1] * 4, [(0, TOP - 0.01), (0, TOP + 0.03)] + [(0.018 - ex, TOP + 0.03 + ez) for ex, ez in arc(0, 0, 0.018, 0, 90, 3)] + [(0.05, TOP + 0.048), (0.075, TOP + 0.03), (0.08, TOP + 0.02)], "metal"), sx, sy))
add(place(moulding("gullet", long + 0.06, 0.06, [0.03] * 4, [(0, TOP + 0.02), (0.01, TOP + 0.02)], "dark", True), sx, sy))
# Small teeth to tear it off with, along the front lip.
for i in range(46):
    tooth = lathe("tooth", [(0, 0.0), (0.014, 0.0), (0, 0.024)], "metal", 4)
    add(place(tooth, sx + (i - 22.5) * long / 46, sy - 0.045, TOP + 0.044))

# --- What the keys and the knobs sit in.
kw, kd = KEY
ring = [(0, TOP - 0.01)] + [(0.2 - r, z) for r, z in arc(0.193, TOP + 0.012, 0.007, 0, 90, 3) + arc(0.186, TOP + 0.012, 0.007, 90, 180, 3)] + [(0.021, TOP - 0.02)]
for at in KEYS:
    add(place(moulding("key-ring", kw + 0.05, kd + 0.05, [0.125] * 4, ring, "metal"), *at))
    add(place(moulding("key-gap", kw + 0.012, kd + 0.012, [0.106] * 4, [(0, TOP - 0.01), (0, TOP + 0.002)], "dark", True), *at))
for at in KNOBS.values():
    add(place(lathe("washer", [(0.292, TOP - 0.004)] + arc(0.284, TOP + 0.006, 0.008, 0, 90, 3) + [(0.2, TOP + 0.014)], "dark", 128), *at))

# --- What moves. Each is made once; the page puts it where it belongs.
top = [(0.03 - ex, ez) for ex, ez in arc(0, 0.055, 0.03, 0, 90, 6)]
top += [(0.052, 0.0845), (0.08, 0.0795), (0.115, 0.0755), (0.16, 0.0735)]
joined["key"] = join("key", [moulding("k", kw - 0.012, kd - 0.012, [0.1] * 4, [(0, -0.03)] + top, "key", True)])

skirt = [(0.27, 0.0)] + arc(0.262, 0.03, 0.008, 0, 90, 3) + [(0.24, 0.038)]
high = KNOB[1]
grip = [(0.232, 0.03), (0.232, high - 0.031)] + arc(0.216, high - 0.016, 0.016, 0, 90, 5) + [(0.196, high), (0.186, high - 0.008), (0, high - 0.012)]
knob = [lathe("skirt", skirt, "metal", 128), lathe("grip", grip, "knob", 128)]
for i in range(72):
    t = 2 * math.pi * (i + 0.5) / 72
    # No ribs where the pointer is.
    if abs(math.degrees(t) - 90) < 9:
        continue
    rib = box("rib", (0.013, 0.013, high - 0.086), "knob", 0)
    rib.location = (0.231 * math.cos(t), 0.231 * math.sin(t), high / 2 + 0.005)
    rib.rotation_euler = (0, 0, t + math.pi / 4)
    knob.append(rib)
knob.append(place(box("mark", (0.022, 0.13, 0.008), "mark", 0.003), 0, 0.125, high - 0.0095))
knob.append(place(box("mark-side", (0.022, 0.008, high - 0.081), "mark", 0.003), 0, 0.2325, high / 2 + 0.009))
joined["knob"] = join("knob", knob)
# The hollow on top of one of them shows the colour that it is turned to.
joined["insert"] = join("insert", [lathe("i", [(0.186, high - 0.012), (0.182, high - 0.005), (0.17, high - 0.0025), (0, high - 0.0035)], "insert", 96)])

machine = join("machine", still)
# Nobody sees it from below, so that takes no room in the file or the pictures.
under = bmesh.new()
under.from_mesh(machine.data)
bmesh.ops.delete(under, geom=[face for face in under.faces if face.normal.z < -0.95], context="FACES")
under.to_mesh(machine.data)
under.free()
print("SIZES", {o.name: len(o.data.polygons) for o in bpy.data.objects})

# --- The soft shade, with everything in its place while it is worked out.
daylight(16 if "--quick" in ARGS else 192, 1.6)
stand_ins = []
for name, places in (("key", KEYS), ("knob", KNOBS.values())):
    for at in places:
        made = joined[name].copy()
        bpy.context.collection.objects.link(made)
        made.location = (*at, TOP)
        stand_ins.append(made)
FLOOR = (W + 2.0, D + 2.0)
unwrap(machine)
ground = floor(*FLOOR)
show([machine.name, "floor"] + [made.name for made in stand_ins])
bake(machine, LAYOUT + "-shade", 1024, OUT)
bake(ground, LAYOUT + "-floor", 256, OUT)
for made in stand_ins + [ground]:
    bpy.data.objects.remove(made)
show([made.name for made in bpy.data.objects])

# --- Out it goes, with everything the page needs to know about sizes.
json.dump({
    "size": [W, D], "top": TOP, "well": WELL, "keys": KEYS, "key": KEY, "screen": SCREEN, "slot": SLOT,
    "knobs": KNOBS, "knob": KNOB, "floor": FLOOR,
}, open(os.path.join(OUT, LAYOUT + ".json"), "w"), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, LAYOUT + ".blend"))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, LAYOUT + ".glb"), export_format="GLB", export_yup=True,
    export_apply=False, export_materials="EXPORT", export_texcoords=True,
    export_normals=True, export_animations=False)
