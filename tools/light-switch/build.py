"""
Photographs the light switch for the menu, by day and at night.
  Blender --background --python tools/light-switch/build.py -- <folder> [day or night] [--look]
One unit is a centimetre. See README.md next to this file.
"""
import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "record-player")]
import materials  # noqa: E402
from light import LIGHTS, stage  # noqa: E402
from parts import build  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT = ARGS[0]
# --look makes a few large pictures to judge the model by.
LOOK = "--look" in ARGS
FRAMES, SWING = 13, 48
"""Pictures from up to down, and how far the lever leans in the first and the last.
It rests in the second and the last but one, so that it can shoot past a little."""
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

for make in (materials.nickel, materials.dark, materials.wall):
    make()
switch, lever = build()
scene = stage(480 if LOOK else 320, 48 if LOOK else 112)
for light in [name for name in LIGHTS if name in ARGS] or LIGHTS:
    LIGHTS[light]()
    for frame in ((1, 11) if LOOK else range(FRAMES)):
        lever.rotation_euler = (math.radians(-SWING + 2 * SWING * frame / (FRAMES - 1)), 0, 0)
        scene.render.filepath = os.path.join(OUT, f"{light}-{frame:02d}.png")
        bpy.ops.render.render(write_still=True)
if LOOK:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "switch.blend"))
