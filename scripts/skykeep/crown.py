"""Build the D15 sky clock and belfry in an isolated Blender 5.3 process.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/skykeep/crown.py
gltf-transform meshopt artifacts/game-qa/crown/Crown.glb src/game/art/assets/crown.glb --level medium

Both meshes are backdrop pieces. The game instances the belfry outside the
playable corridor. The open clock stands beyond the terrace, so the gold crest
can turn in front of clear sky. The .blend retains editable vertex paint.
"""
from math import cos, pi, sin, tau
from pathlib import Path

import bpy


OUT = Path(__file__).resolve().parents[2] / "artifacts/game-qa/crown"
INK, COPPER, HONEY, GLINT = "49324b", "a45130", "f4ae47", "ffed9b"
DUSK, SEA, JADE, AQUA = "232844", "164554", "258e8d", "81ddbf"


def pigment(code):
    def linear(b):
        s = b / 255
        return s / 12.92 if s <= .04045 else ((s + .055) / 1.055) ** 2.4
    return tuple(linear(c) for c in bytes.fromhex(code)) + (1,)


class Enamel:
    def __init__(self, name):
        self.name = name
        self.points, self.colors, self.faces = [], [], []

    def row(self, points, color):
        start = len(self.points)
        self.points.extend(points)
        indices = range(start, len(self.points))
        self.colors.extend([pigment(color)] * len(indices))
        return list(indices)

    def loft(self, layers, cap=False, reverse=False):
        last = None
        for points, color in layers:
            row = self.row(points, color)
            if last is not None:
                for j in range(len(row)):
                    face = (last[j-1], last[j], row[j], row[j-1])
                    self.faces.append(face[::-1] if reverse else face)
            elif cap:
                self.faces.append(row[::-1])
            last = row
        if cap:
            self.faces.append(last)

    def turn(self, profile, steps=12, x=0, y=0):
        # Inset the seam by half a facet so one side faces the viewer.
        angles = [tau * (j + .5) / steps for j in range(steps)]
        self.loft([([(x + r*cos(a), y + r*sin(a), z) for a in angles], ink)
                   for z, r, ink in profile], cap=True)

    def dial(self, profile, steps=64):
        # A profiled ring normal to the south, with an open center.
        self.loft([([(r*cos(i*tau/steps), -depth, 1.05 + r*sin(i*tau/steps))
                     for i in range(steps)], color)
                   for r, depth, color in profile])

    def cut(self, outline, depth, relief, color, face, transform=None, bevel=.83):
        # A shallow gilt setting with a second, inset face.
        if transform is None:
            transform = lambda u, v, d: (u, -d, v)
        cx = sum(x for x, y in outline) / len(outline)
        cy = sum(y for x, y in outline) / len(outline)
        area = sum(outline[i-1][0]*p[1] - p[0]*outline[i-1][1] for i, p in enumerate(outline))
        outline = outline if area > 0 else outline[::-1]
        self.loft([([transform(cx + (u-cx)*k, cy + (v-cy)*k, d) for u, v in outline], ink)
                   for k, d, ink in [(1, depth, color), (bevel, depth + relief, face)]], cap=True)

    def link(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        assert not mesh.validate()
        assert all(p.area > 1e-8 for p in mesh.polygons)
        paint = mesh.color_attributes.new(name="Paint", type="FLOAT_COLOR", domain="POINT")
        paint.data.foreach_set("color", [v for rgba in self.colors for v in rgba])
        mat = bpy.data.materials.new(self.name)
        shader = mat.node_tree.nodes.get("Principled BSDF")
        brush = mat.node_tree.nodes.new("ShaderNodeVertexColor")
        brush.layer_name = "Paint"
        mat.node_tree.links.new(brush.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj


def pedestal_and_wheels():
    clock = Enamel("CrownBeacon")
    # Stepped plinth, recessed teal belt and stone seat beneath the dial.
    clock.turn([(-30, 1.65, DUSK), (-6, 1.65, "68577a"), (-4.4, 1.98, "997884"),
                (-4.25, 2.25, INK), (-4.05, 2.25, HONEY), (-4, 2.04, GLINT),
                (-3.93, 2, DUSK), (-3.24, 2, JADE), (-3.16, 2.31, COPPER),
                (-3, 2.31, GLINT), (-2.95, 2.22, "ffdfb0"), (-2.81, 1.77, COPPER),
                (-2.3, 1.5, DUSK)], 16)
    clock.dial([(2.7, -.12, INK), (3.38, -.12, COPPER), (3.42, .03, HONEY),
                (3.39, .19, GLINT), (3.26, .26, HONEY), (3.23, .19, COPPER),
                (3.19, .15, DUSK), (2.91, .15, SEA), (2.86, .25, GLINT),
                (2.76, .25, HONEY), (2.7, .19, COPPER), (2.7, -.12, INK)])
    clock.dial([(2.49, -.06, INK), (2.55, .03, JADE), (2.53, .065, AQUA),
                (2.48, .065, HONEY), (2.49, -.06, INK)], 48)
    return clock


def beacon():
    clock = pedestal_and_wheels()
    for i in range(48):
        a = tau*i/48
        def radial(u, r, depth):
            return (r*cos(a)-u*sin(a), -depth, 1.05 + r*sin(a)+u*cos(a))
        if i % 4:
            w = .021 if i % 2 else .034
            clock.cut([(-w, 2.94), (w, 2.94), (w, 3.07), (-w, 3.07)],
                      .135, .04, COPPER, GLINT, radial)
            continue
        long = i % 12 == 0
        r = 1.9 if long else 2.33
        clock.cut([(-.23, 3.08), (0, r), (.23, 3.08), (0, 3.53)],
                  -.08, .43, COPPER, GLINT, radial)
        clock.cut([(-.115, 3.04), (0, r + .28), (.115, 3.04), (0, 3.33)],
                  .35, .07, SEA, AQUA, radial)
    # Three peaks, their outer edges picked out in yellow glass. The two
    # vanes at each side leave a clear silhouette around the clock.
    for side in (-1, 1):
        def mirror(u, v, d):
            return (side*u, -d, v)
        for i, (x, y, length) in enumerate([(2.94, 1.6, 2.94), (3.17, .97, 2.17), (3.04, .4, 1.69)]):
            feather = [(x, y), (x+.28, y+.74), (x+length, y+.74+length*.27), (x+length-.62, y+.33)]
            clock.cut(feather, -.28, .22, COPPER, GLINT, mirror)
            clock.cut([(x+.31, y+.14), (x+.44, y+.54), (x+length-.35, y+.54+length*.27),
                       (x+length-.7, y+.46)], -.055, .11, SEA, AQUA if i == 0 else JADE, mirror)
        clock.cut([(side*x, y) for x, y in [(.54, 4.09), (1.98, 5.03), (1.64, 3.54)]],
                  -.14, .26, COPPER, HONEY)
    clock.cut([(-.91, 4.05), (0, 5.98), (.91, 4.05), (0, 3.72)], -.2, .38, COPPER, GLINT)
    clock.cut([(-.47, 4.32), (0, 5.44), (.47, 4.32), (0, 4.07)], .185, .22, SEA, AQUA)
    return clock.link()


def belfry():
    tower = Enamel("CrownBelfry")
    tower.turn([(-32, 1.52, "67577e"), (-7.4, 1.52, "b39292"), (-6.9, 1.66, "f4d6b6"),
                (-6.78, 1.67, "fff0ca"), (-6.72, 1.53, "927076"), (-1.82, 1.53, "e6c7aa"),
                (-1.65, 1.76, "b78c70"), (-1.48, 1.8, "ffebbd"), (-1.36, 1.72, COPPER),
                (-1.28, 1.64, HONEY), (-1.2, 1.58, SEA), (-.5, 1.58, JADE),
                (-.43, 1.76, DUSK), (-.31, 1.81, "f7d9a0"), (-.14, 1.87, "fff2c2"),
                (0, 1.85, COPPER)], 8)
    window = [(-.41, -1.24), (-.41, .88), (-.31, 1.11), (0, 1.37), (.31, 1.11), (.41, .88), (.41, -1.24)]
    for i in range(8):
        a = tau*i/8
        def wall(u, h, depth):
            return (depth*cos(a)-u*sin(a), depth*sin(a)+u*cos(a), h)
        def lancet(k):
            return [(u*k, v*k-3.89) for u,v in window]
        tower.cut(lancet(1.18), 1.396, .11, "97535b", "fff0cd", wall)
        tower.cut(lancet(.93), 1.508, .025, "95544c", DUSK, wall)
        tower.cut(lancet(.53), 1.534, .02, COPPER, "ffdc81", wall)
        tower.cut([(-.34, -.83), (0, -1.18), (.34, -.83), (0, -.53)], 1.45, .11, COPPER, GLINT, wall)
    # Curved eaves with five separately painted courses taper into a needle.
    profile = [(-.08, 2.13, DUSK), (.06, 2.13, HONEY)]
    for i in range(5):
        h = i*.82 + .1
        r = .26 + 1.86 * (1-i/5)**1.65
        end = .26 + 1.86 * (1-(i+1)/5)**1.65
        profile += [(h, r, "283557"), (h+.11, r, "6198ae"), (h+.79, end-.085, "326282")]
    profile += [(4.22, .31, COPPER), (4.34, .28, GLINT), (4.45, .19, HONEY),
                (4.78, .32, COPPER), (5.07, .13, GLINT), (6.12, .026, HONEY)]
    tower.turn(profile, 8)
    tower.cut([(.04, 5.36), (1.64, 5.02), (1.15, 5.42), (1.59, 5.74), (.04, 5.99)],
              -.015, .04, "8b354c", "e56356")
    return tower.link()


def export_skyline(stem, make_beacon):
    if not bpy.app.background:
        raise RuntimeError("Use a separate --background --factory-startup Blender process")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    clock, tower = make_beacon(), belfry()
    OUT.mkdir(parents=True, exist_ok=True)
    # Separate the parts in the editable file. Both export at the origin.
    tower.location.x = 10
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / (stem + ".blend")))
    tower.location.x = 0
    bpy.ops.export_scene.gltf(filepath=str(OUT / (stem + ".glb")), export_format="GLB", export_yup=True,
                              export_vertex_color="MATERIAL", export_materials="EXPORT",
                              export_normals=True, export_cameras=False, export_lights=False)
    print({o.name: len(o.data.loop_triangles) for o in (clock, tower)})


if __name__ == "__main__":
    export_skyline("Crown", beacon)
