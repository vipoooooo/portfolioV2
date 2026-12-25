"""Nickel for the light switch. One unit is a centimetre."""
import bpy
from shapes import material


class Graph:
    """Small helper to write shader nodes in a few lines."""

    def __init__(self, name):
        mat = material(name)
        mat.use_nodes = True
        self.tree = mat.node_tree
        self.skin = self.tree.nodes["Principled BSDF"]

    def add(self, kind, inputs=(), **settings):
        node = self.tree.nodes.new("ShaderNode" + kind)
        for key, value in settings.items():
            setattr(node, key, value)
        for key, value in dict(inputs).items():
            self.set(node, key, value)
        return node

    def set(self, node, key, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, node.inputs[key])
        else:
            node.inputs[key].default_value = value

    def look(self, **inputs):
        for key, value in inputs.items():
            self.set(self.skin, key.replace("_", " "), value)

    def math(self, how, a, b=0.0):
        return self.add("Math", {0: a, 1: b}, operation=how).outputs[0]

    def ramp(self, value, *stops):
        node = self.add("ValToRGB", {"Fac": value})
        points = node.color_ramp.elements
        while len(points) < len(stops):
            points.new(0.5)
        for point, (at, tone) in zip(points, stops):
            point.position = at
            point.color = (*tone, 1) if isinstance(tone, tuple) else (tone, tone, tone, 1)
        return node.outputs[0]

    def noise(self, vector, scale, detail=4.0, rough=0.5, bend=0.0):
        return self.add("TexNoise", {"Vector": vector, "Scale": scale, "Detail": detail, "Roughness": rough, "Distortion": bend}).outputs["Fac"]

    def stretch(self, scale, turn=(0, 0, 0), at=(0, 0, 0)):
        """Object coordinates, squeezed; the grain runs along y."""
        place = self.add("TexCoord").outputs["Object"]
        return self.add("Mapping", {"Vector": place, "Location": at, "Rotation": turn, "Scale": scale}).outputs[0]


def nickel(name="nickel", rough=0.16, tone=(0.74, 0.70, 0.63)):
    g = Graph(name)
    # Hand marks and fine polishing, or it looks like a drawing.
    worn = g.noise(g.stretch((3, 3, 3)), 2.0, 5, 0.6)
    g.look(Base_Color=(*tone, 1), Metallic=1.0, Roughness=g.ramp(worn, (0.3, rough * 0.7), (0.75, rough * 1.5)))


def dark():
    Graph("dark").look(Base_Color=(0.012, 0.011, 0.010, 1), Roughness=0.6)


def wall():
    Graph("wall").look(Base_Color=(0.82, 0.82, 0.82, 1), Roughness=0.9)
