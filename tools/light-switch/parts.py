"""The parts of the light switch: z points from the wall to whoever looks at it."""
import math

import bmesh
import bpy
from shapes import arc, join, lathe, place

FACE = 0.0
"""Where the wall is."""
PIVOT = FACE + 0.12
THICK = 1.3
"""The lever is thicker than in real life: the page shows it 4 pixels wide."""


def knurl(made, radius, teeth, deep):
    """Cuts fine teeth into the outside of a turned part."""
    for vertex in made.data.vertices:
        x, y, _ = vertex.co
        far = math.hypot(x, y)
        if far > radius - 0.02:
            wave = 0.5 + 0.5 * math.cos(teeth * math.atan2(y, x))
            vertex.co.x *= 1 - deep * wave / far
            vertex.co.y *= 1 - deep * wave / far


def nut():
    """A knurled nut, the threaded neck in it, and the hollow for the lever."""
    top = FACE + 0.3
    outside = [(1.1, FACE - 0.02), (1.1, top - 0.07), (1.055, top - 0.015), (1.03, top)]
    # The flat is a trace hollow, so that light runs across it.
    ring = lathe("nut", outside + [(0.94, top - 0.006), (0.84, top - 0.002)] + arc(0.8, top - 0.03, 0.03, 90, 180, 4) + [(0.765, top - 0.16), (0.69, top - 0.16)], "nickel", 84 * 6)
    knurl(ring, 1.1, 84, 0.04)
    high = top + 0.13
    neck = [(0.70, top - 0.17), (0.70, high - 0.05)] + arc(0.65, high - 0.05, 0.05, 0, 90, 5)
    neck += [(0.56, high + 0.004)] + arc(0.52, high - 0.035, 0.035, 90, 180, 5) + [(0.47, FACE + 0.1), (0.47, FACE - 0.1)]
    well = lathe("well", [(0.48, FACE + 0.02), (0, FACE + 0.02)], "dark", 48)
    return [ring, lathe("neck", neck, "nickel", 192), well]


def lever():
    """Turns around its own origin: the ball inside the neck."""
    long = 2.85
    shape = [(0, -0.3)] + arc(0, 0, 0.31, -80, 50, 10)
    shape += [(0.175, 0.29), (0.165, 0.4), (0.165, 0.55), (0.205, 0.6), (0.21, 0.66), (0.19, 0.71)]
    # From the thin neck it swells to its thickest just before the end.
    for i in range(9):
        p = i / 8
        shape.append((0.2 + 0.155 * (p * p * (3 - 2 * p)) ** 0.8, 0.78 + p * (long - 1.18)))
    r = 0.355
    shape += [(r * math.cos(t), long - 0.4 + (0.4 * math.sin(t) if t > 0 else 0)) for t in [math.radians(a) for a in range(8, 90, 7)]]
    shape = [(r * THICK, z) for r, z in shape]
    return place(lathe("lever", shape + [(0, long)], "nickel", 128), 0, 0, PIVOT)


def build():
    """The still part and the lever."""
    return join("switch", nut()), lever()
