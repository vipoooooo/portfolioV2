"""The camera, the wall and the two lights: a window by day, a glimmer at night."""
import math

import bpy
from mathutils import Matrix, Vector
from shapes import obj

VIEW = 8.8
"""How many centimetres the picture is wide, with room for the shadow."""


def aim(made, place, at=(0, 0, 0.5)):
    """Puts something at `place` and lets its -z look at `at`, with y up."""
    back = (Vector(place) - Vector(at)).normalized()
    side = Vector((0, 1, 0)).cross(back).normalized()
    made.matrix_world = Matrix.Translation(place) @ Matrix((side, back.cross(side), back)).transposed().to_4x4()
    return made


def lamp(name, place, size, watts, tone, at=(0, 0, 0.5), mirror=False):
    data = bpy.data.lights.new(name, "AREA")
    data.shape, data.size, data.size_y = "RECTANGLE", *size
    data.energy, data.color = watts, tone
    made = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(made)
    # Some are only there for the metal to mirror.
    made.visible_diffuse = not mirror
    return aim(made, place, at)


def room(top, side, floor):
    """What is around: the metal mirrors it, and it fills the shadows."""
    world = bpy.context.scene.world
    world.use_nodes = True
    tree = world.node_tree
    tree.nodes.clear()
    split = tree.nodes.new("ShaderNodeSeparateXYZ")
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    scale = tree.nodes.new("ShaderNodeMapRange")
    scale.inputs["From Min"].default_value = -1
    back = tree.nodes.new("ShaderNodeBackground")
    out = tree.nodes.new("ShaderNodeOutputWorld")
    points = ramp.color_ramp.elements
    points[0].position, points[0].color = 0.28, (*floor, 1)
    points[1].position, points[1].color = 0.85, (*top, 1)
    points.new(0.5).color = (*side, 1)
    links = tree.links
    links.new(tree.nodes.new("ShaderNodeTexCoord").outputs["Generated"], split.inputs[0])
    links.new(split.outputs["Y"], scale.inputs["Value"])
    links.new(scale.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], back.inputs[0])
    links.new(back.outputs[0], out.inputs[0])


def dark_again():
    for made in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(made)


def day():
    dark_again()
    room((0.6, 0.62, 0.66), (0.27, 0.265, 0.26), (0.06, 0.045, 0.035))
    lamp("window", (-14, 12, 29), (8, 9), 8600, (1.0, 0.975, 0.94))
    lamp("front", (13, -3, 34), (16, 9), 1500, (0.95, 0.97, 1.0), mirror=True)
    # Behind the camera, or the end of the lever is a black dot.
    lamp("fill", (0, 2, 62), (44, 40), 2200, (0.97, 0.98, 1.0), mirror=True)


def night():
    dark_again()
    room((0.16, 0.14, 0.12), (0.07, 0.06, 0.05), (0.025, 0.02, 0.016))
    lamp("glow", (-12, 12, 26), (5, 7), 6500, (1.0, 0.74, 0.48))
    lamp("rim", (13, 4, 27), (4, 16), 3200, (1.0, 0.84, 0.66), mirror=True)
    lamp("fill", (0, 2, 62), (44, 40), 6500, (1.0, 0.86, 0.68), mirror=True)


LIGHTS = {"day": day, "night": night}


def stage(pixels, samples):
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("room")
    wall = obj("wall", [(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [(0, 1, 2, 3)], "wall")
    # Only the shadow on it is kept.
    wall.is_shadow_catcher = True
    eye = bpy.data.cameras.new("eye")
    camera = bpy.data.objects.new("eye", eye)
    bpy.context.collection.objects.link(camera)
    # Straight on, so that the lever stands upright like a letter.
    far = 60
    aim(camera, (0, 0, far), (0, 0, 0))
    eye.sensor_width = 36
    eye.lens = 36 * far / VIEW
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.seed = 1
    scene.render.resolution_x = scene.render.resolution_y = pixels
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Filmic"
    scene.view_settings.look = "Medium High Contrast"
    return scene
