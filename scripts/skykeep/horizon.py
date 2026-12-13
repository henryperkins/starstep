"""Build an editable 360-degree Skykeep study with Blender 5.3 EEVEE.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P scripts/skykeep/horizon.py
"""
from math import cos, pi, radians, sin, tau
from pathlib import Path
from random import Random
import sys

import bpy


if bpy.app.version < (5, 3, 0):
    raise RuntimeError("EEVEE panoramas require Blender 5.3 or later")

OUT = Path(__file__).resolve().parents[2] / "artifacts/game-qa/skykeep/horizon"
OUT.mkdir(parents=True, exist_ok=True)
draft = "--draft" in sys.argv
rand = Random(2117).uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.eevee.taa_render_samples = 4 if draft else 16
scene.eevee.use_shadows = False
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x = 2048 if draft else 4096
scene.render.resolution_y = scene.render.resolution_x // 2
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 86
scene.render.filepath = str(OUT / ("draft.webp" if draft else "horizon.webp"))
bpy.ops.object.camera_add(rotation=(pi / 2, 0, 0))
camera = scene.camera = bpy.context.object
camera.name = "Above the cloud sea"
camera.data.type = "PANO"
camera.data.panorama_type = "EQUIRECTANGULAR"
camera.data.clip_end = 600

# Preserve the painted value groups independently of the viewer's sun angle.
paint = bpy.data.materials.new("Sky gouache")
nodes = paint.node_tree.nodes
nodes.clear()
source = nodes.new("ShaderNodeVertexColor")
source.layer_name = "Gouache"
ink = nodes.new("ShaderNodeEmission")
output = nodes.new("ShaderNodeOutputMaterial")
source.location.x, output.location.x = -300, 300
paint.node_tree.links.new(source.outputs["Color"], ink.inputs["Color"])
paint.node_tree.links.new(ink.outputs[0], output.inputs["Surface"])


def mix(a, b, t):
    t = min(1, max(0, t))
    return tuple(x + (y - x) * t for x, y in zip(a, b))


class Layer:
    """Local x runs along the horizon, y away from the eye, z upward."""
    def __init__(self, name, angle=0, depth=0, height=0, haze=0):
        self.name, self.angle, self.depth, self.height = name, radians(angle), depth, height
        self.haze = haze
        self.xyz, self.rgba, self.faces = [], [], []

    def vertex(self, x, y, z, rgb):
        self.xyz.append((x, y, z))
        tint = mix(rgb, (184, 215, 248), self.haze)
        self.rgba.extend((*(max(0, min(255, c)) / 255 for c in tint), 1))

    def rings(self, count, levels, sample):
        for j, level in enumerate(levels):
            start = len(self.xyz)
            for i in range(count):
                self.vertex(*sample(level, tau * i / count))
                if j:
                    a, b = start + i, start + (i + 1) % count
                    self.faces.append((a - count, b - count, b, a))

    def attach(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.xyz, [], self.faces)
        colors = mesh.color_attributes.new(name="Gouache", type="BYTE_COLOR", domain="POINT")
        colors.data.foreach_set("color_srgb", self.rgba)
        mesh.materials.append(paint)
        obj = bpy.data.objects.new(self.name, mesh)
        scene.collection.objects.link(obj)
        obj.location = (self.depth * sin(self.angle), self.depth * cos(self.angle), self.height)
        obj.rotation_euler.z = -self.angle


def sky_point(level, a):
    degrees, rgb = level
    r = radians(degrees)
    glow = max(0, cos(a - 0.9)) ** 7 * max(0, cos(2 * r))
    return (430 * cos(r) * sin(a), 430 * cos(r) * cos(a), 430 * sin(r),
            mix(rgb, (255, 246, 215), glow * .34))


air = Layer("Daybreak")
air.rings(128, [
    (-90, (119, 166, 220)), (-46, (156, 191, 234)), (-15, (201, 224, 251)),
    (-3, (229, 243, 255)), (3, (190, 222, 253)), (14, (122, 184, 244)),
    (36, (69, 138, 223)), (65, (51, 113, 198)), (90, (49, 96, 180)),
], sky_point)
air.attach()


def billow(layer, x, y, z, width, depth, height, shadow, sun, detail=20):
    phase = rand(-pi, pi)

    def point(j, a):
        v = pi * (j / (detail // 2) - .5)
        u, w, h = cos(v) * cos(a), cos(v) * sin(a), sin(v)
        curls = sin(u * 5 + 2 * w + phase) * sin(5 * h - 2 * w) + .4 * sin(11 * w + 6 * h)
        f = 1 + .056 * curls
        value = .33 + .54 * h - .27 * u - .14 * w + .07 * curls
        rgb = mix(shadow, sun, value)
        return x + width * u * f, y + depth * w * f, z + height * h * f, rgb

    layer.rings(detail, range(detail // 2 + 1), point)


# Broken banks of cloud, with a few detached wisps. Leave long quiet gaps
# along the skyline so the direction of the gate paths stays clear.
for row, (count, distance, low, high) in enumerate([
    (23, 265, -9, 15), (16, 155, -61, -24), (10, 84, -65, -42),
    (10, 235, 41, 138),
]):
    for i in range(count):
        angle = (i + rand(-.3, .3)) * 360 / count
        clouds = Layer(f"Cloud shelf {row + 1}.{i + 1:02}", angle, distance,
                       rand(low, high), .25 if row == 0 else .06)
        size = rand(9, 24) if row == 3 else rand(12, 27)
        for j in range(11):
            offset = (j - 5) * .48
            r = size * rand(.58, 1.3) * (1 - abs(offset) * .27)
            billow(clouds, size * offset, rand(-9, 9), r * .38, r * 1.45, r, r,
                   (156, 189, 233), (255, 253, 244))
        for j in range(5):
            billow(clouds, rand(-3, 3) * size, -12 - j * 2, rand(-7, 1),
                   size * rand(.5, 1.9), size * .4, size * rand(.08, .24),
                   (182, 207, 241), (248, 250, 255), 14)
        clouds.attach()


def lathe(layer, x, y, sections, shadow, sun, sides=14, rock=False):
    phase = rand(0, pi)

    def sample(section, a):
        h, r = section
        value = .47 - .38 * cos(a) - .16 * sin(a)
        if rock:
            r *= 1 + .14 * sin(5 * a + phase) + .06 * sin(9 * a)
            value += .17 * sin(7 * a) + rand(-.06, .06)
        return x + r * cos(a), y + r * sin(a), h, mix(shadow, sun, value)

    layer.rings(sides, sections, sample)


def turret(layer, x, y, scale, tall):
    def profile(sections, dark, bright, sides=12):
        lathe(layer, x, y, [(z * scale, r * scale) for z, r in sections], dark, bright, sides)

    h = tall
    profile([(-.4, 1.1), (.6, 1), (h - .5, .94), (h, 1.15), (h + 1, 1.15)],
            (111, 131, 178), (255, 237, 195))
    for b in (.35, h, h + .87):
        profile([(b, .98), (b + .13, 1.24), (b + .25, 1.24), (b + .29, .99)],
                (109, 126, 157), (255, 236, 193))
    for a in (-.72, -1.62, -2.52):
        px, py = x + scale * .915 * cos(a), y + scale * .915 * sin(a)
        billow(layer, px, py, scale * (h - 1.16), .16 * scale, .16 * scale, .46 * scale,
               (65, 88, 124), (87, 109, 155), 8)
    roof = ((116, 90, 131), (231, 139, 98)) if tall > 4 else ((47, 96, 142), (70, 165, 177))
    profile([(h + 1, 1.58), (h + 1.2, 1.57), (h + 2.1, .76),
             (h + 2.16, .87), (h + 3.78, 0)], *roof)
    profile([(h + 3.64, .08), (h + 4.4, .04), (h + 4.55, 0)],
            (140, 136, 147), (255, 233, 147), 6)
    if tall > 4:
        for dx, dz in [(0, 4.46), (1.42, 4.17), (0, 3.88)]:
            layer.vertex(x + scale * dx, y, (h + dz) * scale, (206, 100, 73))
        n = len(layer.xyz)
        layer.faces.append((n - 3, n - 2, n - 1))


def isle(name, angle, depth, height, radius, towers=0):
    layer = Layer(name, angle, depth, height, .39 if depth < 120 else .68)
    r = radius
    # The split spires hang below soft tree canopies, without a hard play edge.
    for i in range(10):
        a = tau * i / 9
        dx, dy = (.62 * r * cos(a), .62 * r * sin(a)) if i else (0, 0)
        w = r * rand(.28, .42) if i else .72 * r
        fall = r * rand(.55, 1.28) if i else 1.5 * r
        lathe(layer, dx, dy, [(-fall, .08 * w), (-.61 * fall, .69 * w),
              (-.36 * fall, .74 * w), (-.29 * fall, w), (-.07 * r, w), (0, .75 * w)],
              (72, 100, 155), (157, 184, 199), 11, rock=True)
    billow(layer, 0, 0, -.085 * r, r, r, .18 * r, (41, 122, 133), (169, 196, 114))
    if towers:
        turret(layer, -.14 * r, 0, r * .184, 5.1)
    if towers > 1:
        turret(layer, .26 * r, -.11 * r, r * .154, 3.9)
        turret(layer, -.52 * r, .17 * r, r * .11, 3.2)
    for i in range(22):
        a, d = tau * i / 22, rand(.6, .93) * r
        x, y = d * cos(a), d * sin(a)
        s = rand(.07, .23) * r
        if i % 4 == 1:
            lathe(layer, x, y, [(-.08 * r, s * .4), (0, .76 * s), (3.35 * s, 0)],
                  (32, 93, 120), (93, 158, 127), 9)
        else:
            billow(layer, x, y, .34 * s, s, s, s * 1.09,
                   (39, 112, 119), (148, 189, 95), 10)
    layer.attach()


for i, (bearing, z, r, towers) in enumerate([
    (-155, -6, 8, 0), (-108, 5, 11, 2), (-79, -12, 6, 0), (-50, -2, 8.6, 1),
    (12, -12, 7, 0), (42, 2, 9, 2), (92, -6, 12, 0), (149, -3, 10, 1),
]):
    isle(f"Outer watch {i + 1}", bearing, 103, z, r, towers)

for i in range(19):
    isle(f"Far grove {i + 1:02}", 19 * i + rand(-7, 7), 181, rand(-21, 12),
         rand(4, 12), int(i % 5 == 0))

if not draft:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "Skykeep.blend"), compress=True)
bpy.ops.render.render(write_still=True)

if not draft:
    # Keep the cloud banks but remove landmarks that blur at lower resolution.
    for obj in scene.objects:
        if obj.name.startswith(("Far grove", "Outer watch")):
            obj.hide_render = True
    scene.render.resolution_x, scene.render.resolution_y = 1024, 512
    scene.render.image_settings.quality = 38
    scene.render.filepath = str(OUT / "clouds.webp")
    bpy.ops.render.render(write_still=True)
