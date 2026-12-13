# Renders the bottom menus' 3D icons in Blender from Phosphor's solid drawings (decision 0056).
# Started by scripts/make-tab-icons.mjs, which crops and sizes the pictures afterwards.
import json
import math
import os
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :]
PHOSPHOR_FILL, OUT, JOBS = args[0], args[1], json.loads(args[2])
os.makedirs(OUT, exist_ok=True)

# Matte grey when not chosen, glossy navy (cream in dark mode) when chosen.
FINISHES = {
    "light-off": ("#7d8796", 0.55, 0.0),
    "light-on": ("#1d3456", 0.3, 0.7),
    "dark-off": ("#9aa6b8", 0.55, 0.0),
    "dark-on": ("#f0e6d2", 0.32, 0.6),
}


def linear(hex_colour):
    channels = [int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels) + (1.0,)


def material(finish):
    colour, roughness, coat = FINISHES[finish]
    made = bpy.data.materials.new(finish)
    shader = next(n for n in made.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = linear(colour)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Coat Weight"].default_value = coat
    shader.inputs["Coat Roughness"].default_value = 0.12
    return made


def solid_icon(name, finish):
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=os.path.join(PHOSPHOR_FILL, f"{name}-fill.svg"))
    parts = [o for o in bpy.data.objects if o not in before and o.type == "CURVE"]
    for part in parts:
        part.data.extrude = 0.0018
        part.data.bevel_depth = 0.0012
        part.data.bevel_resolution = 6
        part.data.materials.clear()
        part.data.materials.append(material(finish))
    corners = [o.matrix_world @ Vector(c) for o in parts for c in o.bound_box]
    low = Vector((min(p.x for p in corners), min(p.y for p in corners), 0))
    high = Vector((max(p.x for p in corners), max(p.y for p in corners), 0))
    root = bpy.data.objects.new("root", None)
    bpy.context.scene.collection.objects.link(root)
    for part in parts:
        part.location -= (low + high) / 2
        part.parent = root
    scale = 1.8 / max(high.x - low.x, high.y - low.y)
    root.scale = (scale, scale, scale)
    # Stood upright, facing the camera.
    root.rotation_euler = (math.radians(90), 0, 0)
    return [root, *parts]


def light(name, place, energy, size, colour=(1, 1, 1)):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.energy, lamp.size, lamp.color = energy, size, colour
    holder = bpy.data.objects.new(name, lamp)
    holder.location = place
    holder.rotation_euler = (Vector((0, 0, 0)) - Vector(place)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(holder)


def set_up_scene():
    scene = bpy.context.scene
    for leftover in list(bpy.data.objects):
        bpy.data.objects.remove(leftover, do_unlink=True)
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 2.4
    height, turn = math.radians(14), math.radians(-24)
    camera.location = (10 * math.cos(height) * -math.sin(turn), -10 * math.cos(height) * math.cos(turn), 10 * math.sin(height))
    camera.rotation_euler = (Vector((0, 0, 0)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(camera)
    scene.camera = camera
    light("key", (-4, -5, 5), 900, 4)
    light("fill", (5, -4, 1), 300, 5, (1.0, 0.97, 0.92))
    light("rim", (2, 5, 4), 700, 3)
    world = bpy.data.worlds.new("world")
    scene.world = world
    background = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    background.inputs["Color"].default_value = (0.9, 0.88, 0.85, 1)
    background.inputs["Strength"].default_value = 0.4
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 128
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.view_settings.view_transform = "AgX"
    return scene


scene = set_up_scene()
for name in JOBS:
    for finish in FINISHES:
        made = solid_icon(name, finish)
        bpy.context.view_layer.update()
        scene.render.filepath = os.path.join(OUT, f"{name}-{finish}.png")
        bpy.ops.render.render(write_still=True)
        for thing in made:
            bpy.data.objects.remove(thing, do_unlink=True)
