"""Shapes for the record player. One unit is ten centimetres, z points up."""
import math
import bmesh
import bpy


def obj(name, verts, faces, mat, uvs=None):
    """uvs: one (u, v) per vertex, kept as the 'detail' layer."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    # Every face looks outwards.
    shape = bmesh.new()
    shape.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(shape, faces=shape.faces)
    shape.to_mesh(mesh)
    shape.free()
    layer = mesh.uv_layers.new(name="detail")
    if uvs:
        for loop in mesh.loops:
            layer.data[loop.index].uv = uvs[loop.vertex_index]
    made = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(made)
    made.data.materials.append(material(mat))
    if not uvs:
        box_uv(made)
    return made


def material(name):
    return bpy.data.materials.get(name) or bpy.data.materials.new(name)


def box_uv(made, along=None):
    """Flat projection from the side a face looks to; u runs along the grain."""
    mesh = made.data
    layer = mesh.uv_layers["detail"]
    for face in mesh.polygons:
        n = [abs(c) for c in face.normal]
        axis = n.index(max(n))
        a, b = [i for i in range(3) if i != axis]
        if along is not None and b == along:
            a, b = b, a
        for loop in face.loop_indices:
            co = mesh.vertices[mesh.loops[loop].vertex_index].co
            layer.data[loop].uv = (co[a], co[b])


def smooth(made, angle=32):
    mesh = made.data
    for face in mesh.polygons:
        face.use_smooth = True
    mesh.use_auto_smooth = True
    mesh.auto_smooth_angle = math.radians(angle)
    return made


def place(made, x=0, y=0, z=0):
    made.location = (x, y, z)
    return made


def bevel(made, width, segments=3):
    mod = made.modifiers.new("bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(35)
    mod.harden_normals = False
    normal = made.modifiers.new("normal", "WEIGHTED_NORMAL")
    normal.keep_sharp = True
    return made


def lathe(name, profile, mat, steps=96, cap=True):
    """Turns (radius, height) points, from the inside bottom up and around."""
    verts, uvs, faces = [], [], []
    runs = [0]
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        runs.append(runs[-1] + math.hypot(r1 - r0, z1 - z0))
    for i in range(steps + 1):
        turn = 2 * math.pi * i / steps
        for (r, z), run in zip(profile, runs):
            verts.append((r * math.cos(turn), r * math.sin(turn), z))
            uvs.append((i / steps, run))
    size = len(profile)
    for i in range(steps):
        for j in range(size - 1):
            a = i * size + j
            b = (i + 1) * size + j
            face = (a, b, b + 1, a + 1)
            # Where it meets the axis, two corners are one.
            if profile[j][0] == 0:
                face = (a, b + 1, a + 1)
            elif profile[j + 1][0] == 0:
                face = (a, b, a + 1)
            faces.append(face)
    return smooth(obj(name, verts, faces, mat, uvs))


def arc(cx, cz, r, start, end, steps=5):
    """Points of a rounded edge, in degrees."""
    out = []
    for i in range(steps + 1):
        t = math.radians(start + (end - start) * i / steps)
        out.append((cx + r * math.cos(t), cz + r * math.sin(t)))
    return out


def disc(name, radius, height, mat, edge=0.02, steps=64, dish=0.0, bottom=0.0):
    """A round knob or plate with a soft upper edge, its top a little hollow."""
    profile = [(radius, bottom)] + arc(radius - edge, height - edge, edge, 0, 90)
    if dish:
        inner = radius - edge * 2.2
        profile += [(inner, height), (inner - dish, height - dish * 0.45), (0, height - dish * 0.55)]
    else:
        profile += [(0, height)]
    return lathe(name, profile, mat, steps)


def box(name, size, mat, edge=0.02, along=None, segments=3):
    x, y, z = [s / 2 for s in size]
    verts = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    made = obj(name, verts, faces, mat)
    box_uv(made, along)
    if edge:
        bevel(made, edge, segments)
    return smooth(made, 40)


def outline(width, depth, radius, middle, steps=14, straight=10):
    """A rounded rectangle, as points with the direction they look out to."""
    out = []
    w, d = width / 2 - radius, depth / 2 - radius
    corners = [(w, d, 0), (-w, d, 90), (-w, -d, 180), (w, -d, 270)]
    for index, (cx, cy, start) in enumerate(corners):
        for i in range(steps + 1):
            t = math.radians(start + 90 * i / steps)
            out.append((cx + radius * math.cos(t), cy + radius * math.sin(t), math.cos(t), math.sin(t)))
        nx, ny, nstart = corners[(index + 1) % 4]
        t = math.radians(start + 90)
        ax, ay = cx + radius * math.cos(t), cy + radius * math.sin(t)
        bx, by = nx + radius * math.cos(t), ny + radius * math.sin(t)
        for i in range(1, straight):
            p = i / straight
            out.append((ax + (bx - ax) * p, ay + (by - ay) * p, math.cos(t), math.sin(t)))
    return out


def corners(width, depth, radii, steps=20):
    """A rectangle around the middle, each corner as round as asked."""
    out = []
    for (sx, sy, start), radius in zip([(1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)], radii):
        cx, cy = sx * (width / 2 - radius), sy * (depth / 2 - radius)
        for i in range(steps + 1):
            t = math.radians(start + 90 * i / steps)
            out.append((cx + radius * math.cos(t), cy + radius * math.sin(t)))
    return out


def moulding(name, width, depth, radii, profile, mat, lid=False):
    """Runs (inset, height) points around a rectangle with round corners."""
    rings = []
    for inset, z in profile:
        around = [max(radius - inset, 0.002) for radius in radii]
        rings.append([(x, y, z) for x, y in corners(width - 2 * inset, depth - 2 * inset, around)])
    return loft(name, rings, mat, 40, (False, lid))


def loft(name, rings, mat, angle=32, fill=(False, False)):
    """Skins closed rings of points that all have the same count."""
    count = len(rings[0])
    verts = [v for ring in rings for v in ring]
    faces = []
    for r in range(len(rings) - 1):
        for i in range(count):
            j = (i + 1) % count
            faces.append((r * count + i, r * count + j, (r + 1) * count + j, (r + 1) * count + i))
    if fill[0]:
        faces.append(tuple(reversed(range(count))))
    if fill[1]:
        faces.append(tuple((len(rings) - 1) * count + i for i in range(count)))
    return smooth(obj(name, verts, faces, mat), angle)


def slab(name, width, depth, radius, low, high, mat, edge=0.04, well=None, inset=0.0, floor=False, lid=True):
    """The body: a rounded plate, with a round well (x, y, r, depth) if asked."""
    path = outline(width - 2 * inset, depth - 2 * inset, radius - inset, None)
    ring = lambda o, z: [(x - nx * o, y - ny * o, z) for x, y, nx, ny in path]
    rings = [ring(edge * 0.6, low), ring(0, low + edge * 0.6)]
    for ex, ez in arc(0, high - edge, edge, 0, 90):
        rings.append(ring(edge - ex, ez))
    if well:
        wx, wy, wr, wd = well
        turns = [math.atan2(y - wy, x - wx) for x, y, _, _ in path]
        circle = lambda r, z: [(wx + r * math.cos(t), wy + r * math.sin(t), z) for t in turns]
        soft = 0.018
        # In between, so that no face is long and thin.
        outer, inner = rings[-1], circle(wr + soft, high)
        for part in (0.35, 0.7):
            rings.append([tuple(a + (b - a) * part for a, b in zip(p, q)) for p, q in zip(outer, inner)])
        for ex, ez in arc(wr + soft, high - soft, soft, 90, 180, 4):
            rings.append(circle(ex, ez))
        rings += [circle(wr, high - wd), circle(wr * 0.4, high - wd)]
    return loft(name, rings, mat, 40, (floor, lid))


def tube(name, points, radius, mat, steps=20, cap=True):
    """A round bar along a path that runs mostly along y."""
    from mathutils import Vector
    path = [Vector(p) for p in points]
    rings = []
    for i, p in enumerate(path):
        along = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        side = along.cross(Vector((0, 0, 1)))
        side = side.normalized() if side.length > 1e-3 else Vector((1, 0, 0))
        up = side.cross(along)
        r = radius[i] if isinstance(radius, (list, tuple)) else radius
        rings.append([tuple(p + r * (math.cos(t) * side + math.sin(t) * up))
                      for t in [2 * math.pi * k / steps for k in range(steps)]])
    return loft(name, rings, mat, 40, (cap, cap))


def turn_to_y(made):
    """Lays a turned part down, so that its axis runs along y."""
    made.rotation_euler = (math.radians(-90), 0, 0)
    return made


def apply(made):
    bpy.ops.object.select_all(action="DESELECT")
    made.select_set(True)
    bpy.context.view_layer.objects.active = made
    for mod in list(made.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return made


def join(name, parts, origin=(0, 0, 0)):
    """One object, turning around `origin`."""
    for part in parts:
        apply(part)
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    made = bpy.context.view_layer.objects.active
    made.name = made.data.name = name
    bpy.context.scene.cursor.location = origin
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    made.data.use_auto_smooth = True
    made.data.auto_smooth_angle = math.radians(40)
    return made
