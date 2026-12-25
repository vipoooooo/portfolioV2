"""
Models the second photo booth: a cabin of brushed steel with a white machine
inside. x runs along its front, y up, and z out of it, to whoever looks at it.
  Blender --background --python tools/photo-booth/cabin.py -- <folder> <wide or tall>
One unit is ten centimetres; the front is at z = 0. See README.md.
"""
import json
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "record-player")]
from shade import show, unwrap  # noqa: E402
from shapes import arc, box, corners, join, lathe, loft, moulding, obj, place  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT, LAYOUT = ARGS[:2]
QUICK = "--quick" in ARGS
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

# Half the width of the doorway and of the machine, and how high the door is.
# `live` is the upper screen: its middle and its size. Phones get a tall one.
SPEC = {
    "wide": dict(door=4.5, top=6.05, live=(0, 1.0, 5.5, 4.2), tubes=3.55, slant=3.1),
    "tall": dict(door=3.75, top=7.6, live=(0, 1.95, 4.9, 5.3), tubes=3.06, slant=3.9),
}[LAYOUT]
DOOR, TOP, LIVE = SPEC["door"], SPEC["top"], SPEC["live"]
SIDE = DOOR + 0.12
JAMB = 0.85
# The inside of the machine, as (y, z) points from the ceiling to the floor.
WALL_Z = -4.9
CHIN = LIVE[1] - LIVE[3] / 2 - 0.42
BROW = LIVE[1] + LIVE[3] / 2 + 0.92
FRONT_Z = -2.9
SLANT = [(CHIN, WALL_Z + 0.12), (CHIN - SPEC["slant"], FRONT_Z - 0.12)]
LAMP = [(BROW, WALL_Z), (BROW + 1.75, WALL_Z + 1.75)]
FLOOR = CHIN - SPEC["slant"] - 5.8
TRAY = (0, SLANT[1][0] - 1.62, 3.3, 2.1)
DEEP = 1.1

still = []
add = still.append


def flat(name, points, mat):
    """One flat piece, through four points."""
    return obj(name, points, [(0, 1, 2, 3)], mat)


def facing(made, way):
    """Turns a piece so that it looks along `way`."""
    normal = made.data.polygons[0].normal
    if sum(a * b for a, b in zip(normal, way)) < 0:
        made.data.flip_normals()
    return made


def pierced(name, x, y, w, h, hole, z, mat):
    """A flat wall with an opening that has round corners."""
    hx, hy, hw, hh, r = hole
    outer = [(x + px, y + py, z) for px, py in corners(w, h, [0.002] * 4)]
    inner = [(hx + px, hy + py, z) for px, py in corners(hw, hh, [r] * 4)]
    return facing(loft(name, [outer, inner], mat), (0, 0, 1))


def across(name, line, mat, half=SIDE, angle=32):
    """Runs a line of (y, z) points from one side of the machine to the other."""
    verts = [(sx * half, y, z) for y, z in line for sx in (-1, 1)]
    faces = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(line) - 1)]
    made = obj(name, verts, faces, mat)
    for face in made.data.polygons:
        face.use_smooth = True
    made.data.use_auto_smooth = True
    made.data.auto_smooth_angle = math.radians(angle)
    # Everything here is looked at from above and from the front.
    return facing(made, (0, 0.3, 1))


# --- Outside: two broad steel panels and a beam, with a fine gap between them.
WIDE, LOW, HIGH = 26, FLOOR, 24
for sx in (-1, 1):
    side = box("side", (WIDE, HIGH - LOW, JAMB), "steel", 0.035)
    add(place(side, sx * (DOOR + WIDE / 2), (HIGH + LOW) / 2, -JAMB / 2))
beam = box("beam", (2 * DOOR - 0.016, HIGH - TOP, JAMB), "steel", 0.035)
add(place(beam, 0, (HIGH + TOP) / 2, -JAMB / 2))

# --- Inside: walls, ceiling and floor.
for sx in (-1, 1):
    add(facing(flat("wall", [(sx * SIDE, FLOOR, 0), (sx * SIDE, FLOOR, WALL_Z), (sx * SIDE, TOP + 0.5, WALL_Z), (sx * SIDE, TOP + 0.5, 0)], "white"), (-sx, 0, 0)))
add(facing(flat("ceiling", [(-SIDE, TOP + 0.5, 0), (SIDE, TOP + 0.5, 0), (SIDE, TOP + 0.5, WALL_Z), (-SIDE, TOP + 0.5, WALL_Z)], "white"), (0, -1, 0)))
add(facing(flat("ground", [(-SIDE, FLOOR, 0), (SIDE, FLOOR, 0), (SIDE, FLOOR, WALL_Z), (-SIDE, FLOOR, WALL_Z)], "white"), (0, 1, 0)))

# --- The machine: a wall with the upper screen, a slant with the lower one.
x, y, w, h = LIVE
wall_low, wall_high = CHIN, BROW
add(pierced("back", 0, (wall_low + wall_high) / 2, 2 * SIDE, wall_high - wall_low, (x, y, w + 0.34, h + 0.34, 0.16), WALL_Z, "white"))
# The lamp housing leans over whoever stands there.
(ly, lz), (hy, hz) = LAMP
turn = math.atan2(hz - lz, hy - ly)
long = math.hypot(hz - lz, hy - ly)


def leaning(made, y, z, angle):
    """Puts a piece that lies flat on a surface that leans by `angle`."""
    made.rotation_euler = (angle, 0, 0)
    return place(made, 0, y, z)


lamp_w, lamp_h = 2 * SIDE - 0.9, long - 0.5
add(leaning(pierced("housing", 0, 0, 2 * SIDE, long, (0, 0, lamp_w, lamp_h, 0.12), 0, "white"), (ly + hy) / 2, (lz + hz) / 2, turn))
rim = [(0, 0), (0, -0.1), (0.03, -0.12)]
add(leaning(moulding("lampwell", lamp_w, lamp_h, [0.12] * 4, rim, "white"), (ly + hy) / 2, (lz + hz) / 2, turn))
add(across("brow", [(hy, hz), (hy + 0.05, hz + 0.02), (TOP + 0.5, hz + 0.02)], "white"))
# The slant, with round edges above and below.
(sy, sz), (ey, ez) = SLANT
lean = math.atan2(ez - sz, sy - ey)
add(across("ledge", [(CHIN, WALL_Z), (CHIN, WALL_Z + 0.06), (sy - 0.02, sz)], "white"))
slope = math.hypot(ez - sz, sy - ey)
add(across("slant", [(sy - 0.02, sz), (ey, ez), (ey - 0.05, ez + 0.05), (ey - 0.12, FRONT_Z - 0.02), (ey - 0.2, FRONT_Z)], "white", angle=50))
front_high = ey - 0.2
tx, ty, tw, th = TRAY
add(pierced("front", 0, (front_high + FLOOR + 0.9) / 2, 2 * SIDE, front_high - FLOOR - 0.9, (tx, ty, tw, th, 0.42), FRONT_Z, "white"))
# A dark gap at the foot, where the wheels are.
add(facing(flat("foot", [(-SIDE, FLOOR + 0.9, FRONT_Z - 0.4), (SIDE, FLOOR + 0.9, FRONT_Z - 0.4), (SIDE, FLOOR, FRONT_Z - 0.4), (-SIDE, FLOOR, FRONT_Z - 0.4)], "dark"), (0, 0, 1)))
# The door in its front, only a fine line.
for sx in (-1, 1):
    add(place(box("seam", (0.022, front_high - FLOOR - 1.5, 0.008), "dark", 0), sx * (SIDE - 0.42), (front_high + FLOOR + 1.1) / 2, FRONT_Z + 0.001))
add(place(box("seam", (2 * SIDE - 0.84, 0.022, 0.008), "dark", 0), 0, front_high - 0.2, FRONT_Z + 0.001))

# --- Both screens lie in a black frame.
def bezel(w, h, deep):
    path = [(0, -0.05), (0, deep)] + [(0.03 - ex, deep + ez) for ex, ez in arc(0, 0, 0.03, 0, 90, 4)]
    path += [(0.15, deep + 0.03), (0.17, deep - 0.0)]
    return moulding("bezel", w + 0.34, h + 0.34, [0.16] * 4, path, "dark")


add(place(bezel(w, h, 0.03), x, y, WALL_Z))
TOUCH = (2 * SIDE - (2.5 if LAYOUT == "wide" else 1.5), slope - 0.55)
touch_at = ((sy + ey) / 2, (sz + ez) / 2)
add(leaning(bezel(*TOUCH, 0.02), *touch_at, -lean))

# --- The tray: a deep opening with a ring of light around it.
well = [(0, 0.0), (0.05, -0.02), (0.08, -0.1), (0.1, -DEEP + 0.25)]
well += [(0.1 + 0.25 - ex, -DEEP + 0.25 - ez) for ex, ez in arc(0, 0, 0.25, 0, 90, 6)]
inside = moulding("well", tw, th, [0.42] * 4, well, "white", True)
inside.data.flip_normals()
add(place(inside, tx, ty, FRONT_Z))

# --- The camera above the screen, and the holes that it speaks through.
eye = (0, LIVE[1] + LIVE[3] / 2 + 0.55, 0.21)
r = eye[2]
barrel = [(r + 0.05, -0.02), (r + 0.05, 0.05)] + arc(r + 0.02, 0.05, 0.03, 0, 90, 4) + [(r - 0.02, 0.08), (r - 0.05, 0.02), (r - 0.06, -0.06), (0, -0.06)]
add(place(lathe("barrel", barrel, "dark", 64), eye[0], eye[1], WALL_Z))
add(place(lathe("dot", [(0.05, -0.01), (0.05, 0.012), (0, 0.016)], "dark", 24), eye[0] + 0.62, eye[1], WALL_Z))
for sx in (-1, 1):
    for row in range(-2, 3):
        for i in range(5 - abs(row)):
            hx = sx * (SIDE - 1.25) + (i - (4 - abs(row)) / 2) * 0.125
            add(place(lathe("hole", [(0.036, 0.0025), (0, 0.0025)], "dark", 14), hx, front_high - 0.62 - row * 0.108, FRONT_Z))
# The little yellow box where others ask for money.
reader = (SIDE - 0.98, ty - 0.1, 0.62, 0.86)
add(place(box("reader", (reader[2], reader[3], 0.34), "yellow", 0.07), reader[0], reader[1], FRONT_Z + 0.15))
add(place(box("window", (reader[2] - 0.16, 0.36, 0.02), "dark", 0.008), reader[0], reader[1] + 0.16, FRONT_Z + 0.325))

# --- What gives light. Each kind is baked on its own, so that the page can turn
# it up, or give it another colour.
panel = leaning(moulding("panel", lamp_w + 0.04, lamp_h + 0.04, [0.12] * 4, [(0, 0), (0.05, 0.0)], "panel", True), (ly + hy) / 2, (lz + hz) / 2, turn)
panel.location.y += 0.1 * math.sin(turn)
panel.location.z -= 0.1 * math.cos(turn)
tube_high = LIVE[3] + 0.2
half = 0.21
dome = [(0, 0.0), (0, 0.03)] + [(half - half * math.cos(math.radians(a)), 0.03 + 0.1 * math.sin(math.radians(a))) for a in range(15, 76, 12)]
tubes = join("tubes", [place(moulding("tube", 2 * half, tube_high, [half] * 4, dome, "tubes", True), sx * SPEC["tubes"], LIVE[1], WALL_Z) for sx in (-1, 1)])
band = 0.2
round_ = [(0, 0.0), (0, 0.03)] + [(band / 2 - band / 2 * math.cos(math.radians(a)), 0.03 + 0.05 * math.sin(math.radians(a))) for a in range(20, 161, 20)] + [(band, 0.0)]
ring = join("ring", [place(moulding("ring", tw + 2 * band, th + 2 * band, [0.42 + band] * 4, round_, "ring"), tx, ty, FRONT_Z)])
panel = join("panel", [panel])
outer = [part for part in still if part.data.materials[0].name == "steel"]
inner = [part for part in still if part not in outer]
shell, cabin = join("shell", outer), join("cabin", inner)
print("SIZES", {made.name: len(made.data.polygons) for made in bpy.data.objects})

# --- The light inside, worked out for one kind of lamp after the other.
import numpy  # noqa: E402

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 24 if QUICK else 220
scene.cycles.max_bounces = scene.cycles.diffuse_bounces = 5
scene.world = bpy.data.worlds.new("night")
scene.world.color = (0, 0, 0)
WHITE = {"white": 0.78, "steel": 0.4, "dark": 0.03, "yellow": 0.5}
LIGHTS = {"panel": 9, "tubes": 14, "ring": 10}
SKY = 1.5
SIZE = 512 if QUICK else 1024


def shader(name, colour, glow):
    mat = bpy.data.materials[name]
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    if glow is None:
        kind = nodes.new("ShaderNodeBsdfDiffuse")
    else:
        kind = nodes.new("ShaderNodeEmission")
        kind.inputs["Strength"].default_value = glow
    kind.inputs["Color"].default_value = (colour, colour, colour, 1)
    links.new(kind.outputs[0], out.inputs["Surface"])
    return mat


# Some of the light of the hall comes in through the door.
sky = place(flat("sky", [(-9, -7, 0), (9, -7, 0), (9, 11, 0), (-9, 11, 0)], "sky"), 0, 0, 7)
unwrap(cabin)
picture = bpy.data.images.new("light", SIZE, SIZE, float_buffer=True)
layers, scales = [], {}
for one in LIGHTS:
    for name, colour in WHITE.items():
        shader(name, colour, None)
    for name, glow in LIGHTS.items():
        shader(name, 1, glow if name == one else 0)
    shader("sky", 1, SKY if one == "panel" else 0)
    for slot in cabin.material_slots:
        nodes = slot.material.node_tree.nodes
        node = nodes.new("ShaderNodeTexImage")
        node.image = picture
        nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    cabin.select_set(True)
    bpy.context.view_layer.objects.active = cabin
    show(["cabin", "shell", "panel", "tubes", "ring", "sky"])
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=8, use_clear=True)
    values = numpy.empty(SIZE * SIZE * 4, dtype=numpy.float32)
    picture.pixels.foreach_get(values)
    values = values.reshape(SIZE, SIZE, 4)[::-1, :, 0]
    # The brightest spots right beside a lamp may be cut off.
    top = float(numpy.percentile(values[values > 0], 97.5))
    scales[one] = round(top, 4)
    layers.append(numpy.sqrt(numpy.clip(values / top, 0, 1)))
    print("BAKED", one, top)
numpy.save(os.path.join(OUT, LAYOUT + "-light.npy"), (numpy.stack(layers, 2) * 255).astype(numpy.uint8))
bpy.data.objects.remove(sky)
show([made.name for made in bpy.data.objects])

# --- Out it goes, with everything the page needs to know about sizes.
json.dump({
    "door": DOOR, "top": TOP, "side": SIDE, "jamb": JAMB, "floor": FLOOR, "back": WALL_Z, "front": FRONT_Z,
    "live": LIVE, "touch": [0, *touch_at, *TOUCH, -lean], "eye": eye, "brow": BROW, "tray": TRAY, "deep": DEEP,
    "reader": [reader[0], reader[1] + 0.16, FRONT_Z + 0.337, reader[2] - 0.2, 0.3], "light": scales,
}, open(os.path.join(OUT, LAYOUT + ".json"), "w"), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, LAYOUT + ".blend"))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, LAYOUT + ".glb"), export_format="GLB", export_yup=True,
    export_apply=False, export_materials="EXPORT", export_texcoords=True,
    export_normals=True, export_animations=False)
