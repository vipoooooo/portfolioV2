"""
Models the table clock at the end of the About page.
  Blender --background --python tools/clock/build.py -- <folder> [--quick]
One unit is ten centimetres. See README.md next to this file.
"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "record-player")]
from shade import bake, daylight, floor, show, unwrap  # noqa: E402
from shapes import arc, box, join, lathe, loft, moulding, obj, place  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT = ARGS[0]
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

# Everything is made lying on its back, with the dial looking up, and is stood
# up at the end. `DEEP` is from back to front, `DIAL` how high the dial lies.
W, H, DEEP = 4.7, 2.1, 1.05
RIM = 0.105
DIAL = DEEP - 0.36
FOOT = (0.27, 0.15, 0.86)
OPEN = (W - 2 * RIM, H - 2 * RIM)
MIDDLE = FOOT[1] + H / 2
# Where the light comes from: right, in front, above.
WINDOW = (4.6, -8.4, 6.8)

still = []
add = still.append

# --- The case: one square profile, run around the dial.
edge, soft = 0.012, 0.008
outside = [(0.012, 0), (0, 0.012)] + [(edge - ex, DEEP - edge + ez) for ex, ez in arc(0, 0, edge, 0, 90, 3)]
inside = [(RIM - soft + ex, DEEP - soft + ez) for ex, ez in arc(0, 0, soft, 90, 0, 3)] + [(RIM, DIAL)]
add(moulding("case", W, H, [0.016] * 4, outside + inside, "case"))
back = moulding("back", W, H, [0.016] * 4, [(0.014, 0.001), (0.02, 0.001)], "case", True)
add(back)

# --- The dial. The page prints on it, so it keeps its own coordinates.
w, h = OPEN[0] / 2, OPEN[1] / 2
corners = [(-w, -h), (w, -h), (w, h), (-w, h)]
add(obj("dial", [(x, y, DIAL) for x, y in corners], [(0, 1, 2, 3)], "dial", [(0, 0), (1, 0), (1, 1), (0, 1)]))
# The nut that holds the works.
add(lathe("nut", [(0.115, DIAL - 0.002)] + arc(0.107, DIAL + 0.022, 0.008, 0, 90, 3) + [(0.075, DIAL + 0.03), (0.07, DIAL + 0.024), (0, DIAL + 0.024)], "brass", 64))

# --- Two feet, a little behind the front.
for x in (-1, 1):
    foot = box("foot", (FOOT[0], FOOT[1] + 0.02, FOOT[2]), "case", 0.01)
    add(place(foot, x * (W / 2 - 0.17 - FOOT[0] / 2), -H / 2 - FOOT[1] / 2 + 0.01, DEEP - 0.02 - FOOT[2] / 2))


def hand(name, tip, high, mat="hand", tail=0.25, wide=0.083, at=0.085, thick=0.022):
    """A long kite, widest just past the middle, with a low ridge along it."""
    def ring(grow, z):
        long = tip + tail
        return [(0, tip + grow * 2.4, z), (-wide - grow, at, z), (0, -tail - grow * 1.6, z), (wide + grow, at, z)]
    made = loft(name, [ring(0, 0), ring(0, thick - 0.006), ring(-0.006, thick)], mat, 20, (True, True))
    made.location = (0, 0, high)
    return join(name, [made])


moving = [
    hand("hour", 0.625, 0.055),
    hand("minute", 0.85, 0.095),
]
# The second hand is a thin wire with a round cap over everything.
wire = [(-0.0105, 0.0), (0.0105, 0.0), (0.0065, 0.747), (-0.0065, 0.747)]
needle = loft("needle", [[(x, y, z) for x, y in wire] for z in (0.142, 0.152)], "yellow", 20, (True, True))
cap = lathe("cap", [(0.0585, 0.128)] + arc(0.0485, 0.178, 0.01, 0, 90, 4) + [(0, 0.189)], "yellow", 64)
moving.append(join("second", [needle, cap]))

clock = join("clock", still)
# The large flat faces decide how light falls on them, not their thin edges.
flat = clock.modifiers.new("flat", "WEIGHTED_NORMAL")
flat.weight, flat.keep_sharp = 100, True
bpy.context.view_layer.objects.active = clock
bpy.ops.object.modifier_apply(modifier="flat")
print("SIZES", {made.name: len(made.data.polygons) for made in bpy.data.objects})

# --- Stand it up: what was up now looks to the front.
def stand(made, x, y, z):
    made.rotation_euler = (math.radians(90), 0, 0)
    made.location = (x, y, z)
    bpy.ops.object.select_all(action="DESELECT")
    made.select_set(True)
    bpy.context.view_layer.objects.active = made
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


stand(clock, 0, DEEP / 2, MIDDLE)

# --- The soft shade in the case and on the table.
daylight(16 if "--quick" in ARGS else 256, 1.1)
FLOOR = (W + 2.4, DEEP + 2.4)
unwrap(clock)
ground = floor(*FLOOR)
show([clock.name, "floor"])
bake(clock, "shade", 1024, OUT)
bake(ground, "floor", 256, OUT)
bpy.data.objects.remove(ground)
# How much of a wide window, up on the right, each spot on the dial sees. The
# page's own shadows cannot be this soft.
bpy.context.scene.world.color = (0, 0, 0)
sun = bpy.data.objects.new("window", bpy.data.lights.new("window", "SUN"))
sun.data.angle, sun.data.energy = math.radians(52), 4.2
sun.rotation_euler = Vector(WINDOW).to_track_quat("Z", "Y").to_euler()
bpy.context.collection.objects.link(sun)
bake(clock, "window", 1024, OUT, "DIFFUSE")
bpy.data.objects.remove(sun)
for made in moving:
    # The hands turn around their own middle, on the dial.
    stand(made, 0, 0, 0)
show([made.name for made in bpy.data.objects])

json.dump({
    "size": [W, H, DEEP], "open": OPEN, "middle": MIDDLE, "dial": DIAL - DEEP / 2,
    "foot": FOOT[1], "floor": FLOOR,
}, open(os.path.join(OUT, "clock.json"), "w"), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "clock.blend"))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "clock.glb"), export_format="GLB", export_yup=True,
    export_apply=False, export_materials="EXPORT", export_texcoords=True,
    export_normals=True, export_animations=False)
