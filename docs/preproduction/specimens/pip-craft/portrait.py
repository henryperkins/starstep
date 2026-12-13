"""Display the exported glTF in a separate softbox studio. Blender 4.3+."""
from pathlib import Path
import math
import sys
import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
folder = Path(args[0]).resolve()
draft = "--draft" in args
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(folder / "pip-craft.glb"))
pip = next(obj for obj in scene.objects if obj.type == "MESH")
assert len(pip.material_slots) == 1
assert abs(min(v.co.z for v in pip.data.vertices) + 0.58) < 0.00001

scene.render.engine = "CYCLES"
scene.cycles.samples = 8 if draft else 72
scene.cycles.max_bounces = 4
scene.cycles.use_denoising = False
scene.cycles.adaptive_threshold = .026
scene.cycles.seed = 101
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = -.94
scene.cycles.sample_clamp_indirect = 2.5
scene.world = bpy.data.worlds.new("Canvas")
scene.world.color = (.85, .81, .75)
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.resolution_percentage = 100

bpy.ops.mesh.primitive_plane_add(size=500, location=(0, 0, -.5801))
base = bpy.context.object
paper = bpy.data.materials.new("Ivory")
paper.diffuse_color = (.87, .80, .73, 1)
if paper.node_tree is None:  # Blender 4.5 and earlier
    paper.use_nodes = True
surface = paper.node_tree.nodes.get("Principled BSDF")
surface.inputs["Emission Color"].default_value = (1, .92, .82, 1)
surface.inputs["Emission Strength"].default_value = .33
base.data.materials.append(paper)

def point_at(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()

def light(name, location, energy, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.shape, data.size, data.color = energy, "DISK", size, color
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = location
    point_at(obj, (0, 0, .18))
    return obj

key = light("Key", (-2.4, -3.7, 4.5), 335, 3.6, (1, .945, .86))
bounce = light("Bounce", (2.2, -2.5, 1.4), 73, 2.1, (.86, .93, 1))
edge = light("Edge", (1.8, 1.9, 3.3), 260, 2.5, (1, .88, .7))

bpy.ops.object.camera_add(location=(0, -7.5, .9))
camera = scene.camera = bpy.context.object
camera.data.type = "ORTHO"
camera.data.ortho_scale = 1.66
point_at(camera, (0, 0, .095))
scene.render.resolution_x = 600 if draft else 1200
scene.render.resolution_y = 720 if draft else 1440
pip.rotation_mode = "XYZ"
pip.rotation_euler.z = math.radians(-38)
scene.render.filepath = str(folder / "Pip-portrait.png")
bpy.ops.render.render(write_still=True)
