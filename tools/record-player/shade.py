"""The soft shade that daylight leaves in corners and under things."""
import math
import os

import bpy
from shapes import obj


def daylight(samples, far=2.2):
    """An even sky; `far` is how far away something still takes light."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.world = bpy.data.worlds.new("sky")
    scene.world.light_settings.distance = far


def bake(made, name, size, out, light="AO"):
    """
    Bakes the shade into its own picture in `out`; needs a layer called 'shade'.
    With "DIFFUSE" it is the light that falls straight on it instead.
    """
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
    only = {"DIRECT"} if light == "DIFFUSE" else set()
    bpy.ops.object.bake(type=light, pass_filter=only, margin=6, use_clear=True)
    image.filepath_raw = os.path.join(out, name + ".png")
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
