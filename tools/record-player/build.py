"""
Models the record player and the crate, and bakes the soft shade around them.
  Blender --background --python tools/record-player/build.py -- <folder>
One unit is ten centimetres. See README.md next to this file.
"""
import json
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import (apply, arc, bevel, box, disc, join, lathe, loft, material,  # noqa: E402
                    moulding, obj, outline, place, slab, tube, turn_to_y)

OUT = sys.argv[sys.argv.index("--") + 1]
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

# The numbers that the page needs too; they are written to deck.json.
W, D, R = 4.5, 3.69, 0.34
TOP = 0.62
SPINDLE = (-0.432, -0.052)
PIVOT = (1.629, 0.970)
WELL = 1.6
RECORD = 1.51
MAT_TOP = TOP + 0.115
DISC_TOP = MAT_TOP + 0.022
ARM_UP = TOP + 0.35
REACH = 2.46
START = (-1.89, -1.476)
# Back and next share one frame: where it is, its size, and the gap between them.
# It lies clear of the platter, and of the head of the arm while that rests.
SKIP, SKIP_SIZE, SPLIT = (1.07, -1.54), (0.82, 0.32), 0.022
SPEED = (1.09, 1.45)
FADER = (2.045, -0.9, 0.95)
# How far the arm is turned in while it rests, in radians.
PARKED = 0.08

deck, joined = [], {}
add = deck.append

# --- The body: feet, a base layer, a shadow gap and the thick top plate.
for x in (-1, 1):
    for y in (-1, 1):
        at = (x * (W / 2 - 0.55), y * (D / 2 - 0.5))
        add(place(lathe("foot", [(0, 0), (0.25, 0), (0.27, 0.02), (0.27, 0.06), (0.24, 0.075)], "rubber", 48), *at))
        add(place(lathe("cone", [(0.24, 0.075), (0.3, 0.085)] + arc(0.29, 0.105, 0.012, -60, 90, 3) + [(0.25, 0.125), (0.25, 0.2)], "metal", 64), *at))
add(slab("base", W, D, R, 0.19, 0.3, "body", 0.02, inset=0.03, floor=True, lid=False))
add(slab("gap", W, D, R, 0.29, 0.34, "dark", 0.004, inset=0.06, lid=False))
add(slab("plate", W, D, R, 0.325, TOP, "body", 0.045, (*SPINDLE, WELL, 0.09), lid=False))
# A thin lip around the well.
add(place(lathe("lip", [(1.655, TOP - 0.01)] + arc(1.648, TOP + 0.004, 0.007, 0, 90, 3)
                + arc(1.608, TOP + 0.004, 0.007, 90, 180, 3) + [(1.601, TOP - 0.03)], "dark", 192), *SPINDLE))

# --- Under the arm: a stepped tower with a knurled ring.
tower = []
tower.append(lathe("foundation", [(0.425, TOP - 0.01)] + arc(0.41, TOP + 0.05, 0.015, 0, 90) + [(0.33, TOP + 0.065)], "metal", 128))
tower.append(lathe("collar", [(0.325, TOP + 0.05), (0.325, TOP + 0.13)] + arc(0.31, TOP + 0.13, 0.015, 0, 90) + [(0.2, TOP + 0.145)], "dark", 128))
for i in range(72):
    t = 2 * math.pi * i / 72
    rib = box("rib", (0.012, 0.012, 0.062), "dark", 0)
    rib.location = (0.325 * math.cos(t), 0.325 * math.sin(t), TOP + 0.098)
    rib.rotation_euler = (0, 0, t + math.pi / 4)
    tower.append(rib)
tower.append(lathe("post", [(0.13, TOP + 0.14), (0.13, TOP + 0.2)], "metal", 48))
# The little wheel that keeps the arm from sliding inwards.
tower.append(place(disc("skate", 0.085, TOP + 0.13, "metal", 0.01, 48, 0.02, TOP + 0.05), 0.37, -0.02))
tower.append(place(disc("skate-foot", 0.105, TOP + 0.085, "dark", 0.01, 48, 0, TOP - 0.01), 0.37, -0.02))
# The lever that lowers the needle.
tower.append(place(box("lever-block", (0.09, 0.2, 0.12), "dark", 0.015), 0.3, -0.36, TOP + 0.05))
lever = tube("lever", [(0.36, -0.34, TOP + 0.085), (0.4, -0.38, TOP + 0.1), (0.41, -0.5, TOP + 0.16), (0.41, -0.62, TOP + 0.2)], [0.014, 0.014, 0.014, 0.02], "metal", 12)
tower.append(lever)
for part in tower:
    part.location.x += PIVOT[0]
    part.location.y += PIVOT[1]
deck += tower

# --- The arm, straight, with its head turned in along the groove.
HEAD = 0.5
OFFSET = math.radians(23)
long = math.sqrt(REACH**2 - (HEAD * math.sin(OFFSET))**2) - HEAD * math.cos(OFFSET)
slant = math.atan2(HEAD * math.sin(OFFSET), long + HEAD * math.cos(OFFSET))
# While the arm points straight to the front, the needle is right below that
# line; the bar runs a little to the right of it.
axis = lambda s, z=0: (s * math.sin(slant), -s * math.cos(slant), z)

rest = (PIVOT[0] + 1.2 * math.sin(slant - PARKED), PIVOT[1] - 1.2 * math.cos(slant - PARKED))
add(place(disc("rest-foot", 0.075, TOP + 0.02, "metal", 0.008, 40, 0, TOP - 0.01), *rest))
add(place(lathe("rest-post", [(0.026, TOP), (0.026, TOP + 0.24)], "metal", 24), *rest))
for side in (-1, 1):
    add(place(box("rest-side", (0.022, 0.07, 0.12), "dark", 0.008), rest[0] + side * 0.06, rest[1], TOP + 0.33))
add(place(box("rest-floor", (0.142, 0.07, 0.03), "dark", 0.008), rest[0], rest[1], TOP + 0.265))

# --- Knobs and keys: what they sit in, then what moves.
add(place(lathe("start-ring", [(0.2, TOP - 0.01)] + arc(0.193, TOP + 0.012, 0.007, 0, 90, 3) + arc(0.186, TOP + 0.012, 0.007, 90, 180, 3) + [(0.179, TOP - 0.02)], "metal", 96), *START))
joined["start"] = join("start", [place(disc("s", 0.174, TOP + 0.03, "key", 0.012, 96, 0.03, TOP - 0.02), *START)], (*START, TOP))

# Two keys in one frame, made like the start button: the same ring around them
# and the same hollow on top, but split in the middle.
RIM = 0.025
sw, sd = SKIP_SIZE
frame = [(0, TOP - 0.01)] + [(0.2 - r, z) for r, z in arc(0.193, TOP + 0.012, 0.007, 0, 90, 3) + arc(0.186, TOP + 0.012, 0.007, 90, 180, 3)]
add(place(moulding("skip-ring", sw, sd, [sd / 2] * 4, frame + [(0.021, TOP - 0.02)], "metal"), *SKIP))
add(place(moulding("skip-floor", sw - 0.04, sd - 0.04, [sd / 2 - 0.02] * 4, [(0, TOP - 0.01), (0, TOP + 0.002)], "dark", True), *SKIP))
kw, kd = (sw - 2 * RIM - SPLIT) / 2, sd - 2 * RIM
SKIPS = {name: (SKIP[0] + side * (kw + SPLIT) / 2, SKIP[1]) for name, side in (("back", -1), ("next", 1))}
for name, at in SKIPS.items():
    # The corners at the split are only a little round.
    radii = [kd / 2 if (x < 0) == (name == "back") else 0.028 for x in (1, -1, -1, 1)]
    top = [(0.012 - ex, ez) for ex, ez in arc(0, TOP + 0.018, 0.012, 0, 90)]
    top += [(0.0264, TOP + 0.03), (0.041, TOP + 0.0232), (0.0564, TOP + 0.0165), (0.1, TOP + 0.0146)]
    key = moulding(name, kw, kd, radii, [(0, TOP - 0.02)] + top, "key", True)
    joined[name] = join(name, [place(key, *at)], (*at, TOP))

knob = [disc("k", 0.155, 0.13, "knob", 0.012, 96, 0.02), disc("k2", 0.185, 0.035, "metal", 0.008, 96)]
for i in range(56):
    t = 2 * math.pi * i / 56
    rib = box("rib", (0.012, 0.012, 0.08), "knob", 0)
    rib.location = (0.155 * math.cos(t), 0.155 * math.sin(t), 0.075)
    rib.rotation_euler = (0, 0, t + math.pi / 4)
    knob.append(rib)
knob.append(place(box("mark", (0.018, 0.1, 0.012), "mark", 0.002), 0, 0.09, 0.127))
speed = join("speed", knob, (0, 0, 0))
speed.location = (*SPEED, TOP)
joined["speed"] = speed

# The lamp that lights the edge of the platter.
LAMP = (0.70, 1.52)
add(place(disc("lamp", 0.075, TOP + 0.17, "metal", 0.014, 64, 0, TOP - 0.01), *LAMP))
add(place(disc("lamp-foot", 0.105, TOP + 0.02, "dark", 0.008, 64, 0, TOP - 0.01), *LAMP))
toward = math.atan2(SPINDLE[1] - LAMP[1], SPINDLE[0] - LAMP[0])
window = box("window", (0.02, 0.07, 0.05), "glow", 0.006)
window.rotation_euler = (0, 0, toward)
add(place(window, LAMP[0] + 0.07 * math.cos(toward), LAMP[1] + 0.07 * math.sin(toward), TOP + 0.1))

fx, fy, flong = FADER
slot = slab("slot", 0.05, flong + 0.1, 0.0249, TOP - 0.01, TOP + 0.004, "dark", 0.003)
add(place(slot, fx, fy))
cap = [bevel(box("cap", (0.2, 0.13, 0.085), "knob", 0), 0.02), place(box("line", (0.17, 0.012, 0.01), "mark", 0.002), 0, 0, 0.042)]
fader = join("fader", [place(c, c.location.x, c.location.y, c.location.z + 0.05) for c in cap])
fader.location = (fx, fy, TOP)
joined["fader"] = fader

# --- The platter, with dots around its edge, and the rubber mat on it.
rim = [(1.2, TOP - 0.06), (1.545, TOP - 0.06), (1.555, TOP - 0.05), (1.555, TOP + 0.03)]
rim += arc(1.549, TOP + 0.036, 0.006, 0, 40, 2) + arc(1.512, TOP + 0.088, 0.008, 40, 90, 3)
rim += [(1.485, TOP + 0.096), (1.48, TOP + 0.09), (0, TOP + 0.09)]
joined["platter"] = join("platter", [place(lathe("rim", rim, "platter", 192), *SPINDLE)], (*SPINDLE, 0))
rings = [(1.478, TOP + 0.088), (1.478, MAT_TOP - 0.004), (1.472, MAT_TOP)]
for r in (1.36, 1.25, 1.14, 1.03, 0.92, 0.81, 0.70):
    rings += [(r + 0.02, MAT_TOP), (r + 0.012, MAT_TOP - 0.008), (r - 0.012, MAT_TOP - 0.008), (r - 0.02, MAT_TOP)]
rings += [(0.52, MAT_TOP), (0.51, MAT_TOP - 0.012), (0, MAT_TOP - 0.012)]
joined["mat"] = join("mat", [place(lathe("rubber", rings, "rubber", 112), *SPINDLE)], (*SPINDLE, 0))
add(place(lathe("spindle", [(0.036, MAT_TOP - 0.02), (0.036, DISC_TOP + 0.05)] + arc(0.014, DISC_TOP + 0.05, 0.022, 0, 90) + [(0, DISC_TOP + 0.072)], "metal", 32), *SPINDLE))

# --- What turns with the arm but does not tip.
yoke = [
    lathe("housing", [(0.12, TOP + 0.19), (0.19, TOP + 0.19)] + arc(0.19, TOP + 0.205, 0.015, -90, 0, 3)
          + [(0.205, TOP + 0.27)], "dark", 96),
    lathe("cap", [(0.215, TOP + 0.41)] + arc(0.205, TOP + 0.455, 0.018, 0, 90) + [(0.16, TOP + 0.473), (0.155, TOP + 0.467), (0, TOP + 0.467)], "knob", 96),
    lathe("core", [(0.115, TOP + 0.2), (0.115, TOP + 0.42)], "dark", 64),
    lathe("cap-under", [(0, TOP + 0.41), (0.215, TOP + 0.41)], "dark", 96),
]
for side in (-1, 1):
    yoke.append(place(box("cheek", (0.07, 0.26, 0.2), "dark", 0.012), side * 0.15, 0, TOP + 0.34))
    screw = lathe("screw", [(0, 0), (0.03, 0), (0.03, 0.02), (0.02, 0.026), (0, 0.022)], "metal", 24)
    screw.rotation_euler = (0, math.radians(90 * side), 0)
    yoke.append(place(screw, side * 0.183, 0, TOP + 0.35))
for part in yoke:
    apply(part)
    part.rotation_euler = (0, 0, slant)
made = join("yoke", yoke, (0, 0, 0))
made.location = (*PIVOT, 0)
joined["yoke"] = made

# --- What tips: bar, weight, head and needle. Its own zero is the bearing.
arm = [tube("bar", [(0, 0.34, 0), (0, 0.1, 0), (0, -long * 0.5, 0), (0, -long + 0.16, 0)], 0.036, "satin", 28)]
arm.append(place(box("bearing", (0.15, 0.17, 0.09), "metal", 0.014), 0, 0, 0))
arm.append(tube("stub", [(0, 0.3, 0), (0, 0.6, 0), (0, 0.78, 0)], 0.028, "metal", 20))
weight = [(0.03, 0), (0.17, 0)] + arc(0.17, 0.018, 0.018, -90, 0, 3) + [(0.188, 0.07), (0.182, 0.076), (0.182, 0.086), (0.188, 0.092), (0.188, 0.27)]
weight += arc(0.17, 0.27, 0.018, 0, 90, 3) + [(0.06, 0.288), (0.055, 0.28), (0.02, 0.28)]
arm.append(place(turn_to_y(lathe("weight", weight, "knob", 96)), 0, 0.42, 0))
arm.append(place(turn_to_y(lathe("dial", [(0.03, 0), (0.128, 0), (0.14, 0.012), (0.14, 0.06), (0.03, 0.06)], "metal", 96)), 0, 0.36, 0))
arm.append(place(turn_to_y(lathe("sleeve", [(0.036, 0), (0.05, 0.004), (0.05, 0.13), (0.044, 0.136), (0.03, 0.136)], "metal", 40)), 0, -long + 0.06, 0))
arm.append(place(turn_to_y(lathe("nut", [(0.03, 0), (0.058, 0.004), (0.058, 0.055), (0.03, 0.06)], "satin", 12)), 0, -long + 0.01, 0))
for part in arm:
    apply(part)
    part.rotation_euler = (0, 0, slant)

head = []
half, tip = 0.1, 0.075
plan = [(-0.04, 0.05), (0.06, half), (0.42, half), (0.6, tip)]
corners = [(w, -s) for s, w in plan] + [(-w, -s) for s, w in reversed(plan)]
shell = loft("shell", [[(x, y, -0.034) for x, y in corners], [(x, y, 0.0) for x, y in corners]], "metal", 40, (True, True))
bevel(shell, 0.008, 2)
head.append(shell)
for side in (-1, 1):
    for s in (0.24, 0.36):
        head.append(place(disc("bolt", 0.022, 0.012, "satin", 0.004, 20), side * 0.045, -s, 0))
    head.append(place(box("cut", (0.022, 0.13, 0.004), "dark", 0), side * 0.045, -0.13, 0.0))
head.append(place(box("cartridge", (0.165, 0.3, 0.1), "dark", 0.012), 0, -0.38, -0.085))
head.append(place(box("holder", (0.12, 0.2, 0.055), "accent", 0.01), 0, -0.46, -0.15))
low = DISC_TOP - ARM_UP
head.append(tube("cantilever", [(0, -0.42, -0.168), (0, -HEAD, low + 0.02)], 0.007, "metal", 8))
head.append(place(lathe("needle", [(0, low), (0.004, low + 0.006), (0.009, low + 0.03), (0, low + 0.032)], "metal", 10), 0, -HEAD, 0))
head.append(tube("finger", [(0.09, -0.4, -0.016), (0.16, -0.41, -0.014), (0.22, -0.43, 0.005), (0.255, -0.45, 0.045)], [0.013, 0.012, 0.012, 0.015], "metal", 12))
for part in head:
    apply(part)
    part.rotation_euler = (0, 0, slant - OFFSET)
    part.location = axis(long)
made = join("arm", arm + head, (0, 0, 0))
made.location = (*PIVOT, ARM_UP)
joined["arm"] = made

# --- The crate: oak slats on four posts.
CRATE = (3.55, 2.3, 1.06)
cw, cd, ch = CRATE
wood, count = [], 0


def board(size, at, along):
    global count
    made = box("board", size, "wood", 0.014, along, 2)
    for loop in made.data.uv_layers["detail"].data:
        # No two boards show the same grain.
        loop.uv = (loop.uv[0] + count * 1.37, loop.uv[1] + count * 0.61)
    count += 1
    wood.append(place(made, *at))


thick, high = 0.085, 0.47
for level in (0, 1):
    z = 0.06 + high / 2 + level * (high + 0.075)
    for side in (-1, 1):
        board((cw, thick, high), (0, side * (cd / 2 - thick / 2), z), 0)
        board((thick, cd - 2 * thick, high), (side * (cw / 2 - thick / 2), 0, z), 1)
for x in (-1, 1):
    for y in (-1, 1):
        board((0.16, 0.16, ch - 0.02), (x * (cw / 2 - thick - 0.08), y * (cd / 2 - thick - 0.08), ch / 2), 2)
        # Two nails a slat.
        for level in (0, 1):
            z = 0.06 + high / 2 + level * (high + 0.075)
            for up in (-0.12, 0.12):
                nail = lathe("nail", [(0, 0.004), (0.018, 0.004), (0.022, 0)], "metal", 14)
                nail.rotation_euler = (math.radians(90 if y < 0 else -90), 0, 0)
                wood.append(place(nail, x * (cw / 2 - 0.14), y * (cd / 2 + 0.001), z + up))
for i in range(5):
    board((cw - 2 * thick, 0.4, 0.05), (0, (i - 2) * 0.42, 0.075), 0)
crate = join("crate", wood)

# --- One mesh for everything on the deck that never moves.
still = join("deck", deck)
print("SIZES", {o.name: len(o.data.polygons) for o in bpy.data.objects})

# --- The soft shade that daylight leaves in corners and under things.
SHADE = 1024
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 16 if "--quick" in sys.argv else 192
scene.cycles.use_denoising = False
scene.world = bpy.data.worlds.new("sky")
scene.world.light_settings.distance = 2.2


def bake(made, name, size):
    """Bakes the shade into its own picture; needs a layer called 'shade'."""
    image = bpy.data.images.new(name, size, size)
    for slot in made.material_slots:
        mat = slot.material
        mat.use_nodes = True
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        mat.node_tree.nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    made.select_set(True)
    bpy.context.view_layer.objects.active = made
    bpy.ops.object.bake(type="AO", margin=6, use_clear=True)
    image.filepath_raw = os.path.join(OUT, name + ".png")
    image.file_format = "PNG"
    image.save()
    for slot in made.material_slots:
        nodes = slot.material.node_tree.nodes
        for node in [n for n in nodes if n.type == "TEX_IMAGE"]:
            nodes.remove(node)


def unwrap(made):
    layer = made.data.uv_layers.new(name="shade")
    made.data.uv_layers.active = layer
    bpy.ops.object.select_all(action="DESELECT")
    made.select_set(True)
    bpy.context.view_layer.objects.active = made
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004)
    bpy.ops.object.mode_set(mode="OBJECT")


def show(names):
    for made in bpy.data.objects:
        made.hide_render = made.name not in names


def floor(width, depth):
    made = obj("floor", [(-width / 2, -depth / 2, 0), (width / 2, -depth / 2, 0), (width / 2, depth / 2, 0), (-width / 2, depth / 2, 0)], [(0, 1, 2, 3)], "floor")
    layer = made.data.uv_layers.new(name="shade")
    for loop, uv in zip(layer.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop.uv = uv
    made.data.uv_layers.active = layer
    return made


FLOORS = {"deck": (W + 2.4, D + 2.4), "crate": (cw + 2.4, cd + 2.4)}
for made, seen in ((still, ["deck", "platter", "mat", "speed", "start", "fader", "back", "next"]), (crate, ["crate"])):
    unwrap(made)
    ground = floor(*FLOORS[made.name])
    show(seen + ["floor"])
    bake(made, made.name + "-shade", SHADE)
    bake(ground, made.name + "-floor", 256)
    bpy.data.objects.remove(ground)
show([o.name for o in bpy.data.objects])

# --- Out it goes, with everything the page needs to know about sizes.
json.dump({
    "size": [W, D], "top": TOP, "spindle": SPINDLE, "pivot": PIVOT, "reach": REACH, "parked": PARKED,
    "armUp": ARM_UP, "discTop": DISC_TOP, "record": RECORD, "ring": [1.601, 1.655],
    "start": START, "back": SKIPS["back"], "next": SKIPS["next"], "speed": SPEED, "fader": FADER, "lamp": LAMP, "crate": CRATE,
    "floors": FLOORS,
}, open(os.path.join(OUT, "deck.json"), "w"), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "deck.blend"))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "deck.glb"), export_format="GLB", export_yup=True,
    export_apply=False, export_materials="EXPORT", export_texcoords=True,
    export_normals=True, export_animations=False)
