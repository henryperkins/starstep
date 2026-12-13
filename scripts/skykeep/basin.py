"""Author the Skykeep spring in Blender 5.3 (also tested with 4.5 LTS).

blender --background --factory-startup --python-exit-code 1 --python scripts/skykeep/basin.py

This builds the editable, uncompressed K03 mesh. The live water is a separate
disk at game (0, .946, 10), radius 1.20. Gameplay owns the square support.
"""

from math import cos, pi, sin, sqrt, tau
from pathlib import Path
from random import Random

import bpy


OUT = Path(__file__).resolve().parents[2] / "artifacts/game-qa/skykeep/Basin.glb"
PIVOT = (0, -10, 1)
random = Random(782).uniform


def pigment(hex_code, light=1):
    # Linear light. The narrow occlusion bands belong to the carved object,
    # leaving the direction and movement of the cast shadow to the game.
    def linear(c):
        s = c / 255
        return s / 12.92 if s <= .04045 else ((s + .055) / 1.055) ** 2.4

    return tuple(min(1, linear(c) * light) for c in bytes.fromhex(hex_code)) + (1,)


class Carving:
    def __init__(self, name):
        self.name = name
        self.vertices, self.paint, self.faces = [], [], []

    def vertex(self, xyz, color):
        x, y, h = xyz
        assert max(abs(x), abs(y)) <= 1.70001 and 0 <= h <= 1, xyz
        self.vertices.append((x, y, h - 1))
        self.paint.append(color)
        return len(self.paint) - 1

    def loft(self, layers, *, bottom=False, top=True, closed=True):
        # Each course runs counterclockwise. Shared point colors grade from
        # the darker joint, over the catching edge, into the broad face.
        last = None
        for points in layers:
            loop = [self.vertex(position, color) for position, color in points]
            if last is None:
                if bottom:
                    self.faces.append(loop[::-1])
            else:
                assert len(loop) == len(last)
                for b in range(0 if closed else 1, len(loop)):
                    a = b - 1
                    self.faces.append((last[a], last[b], loop[b], loop[a]))
            last = loop
        if top == "arc":
            for i in range(len(last)//2 - 1):
                self.faces.append((last[i], last[i+1], last[-i-2], last[-i-1]))
        elif top == "fan":
            mid = [sum(self.vertices[i][k] for i in last)/len(last) for k in range(3)]
            mid[2] += 1
            color = [sum(self.paint[i][k] for i in last)/len(last) for k in range(4)]
            index = self.vertex(mid, color)
            self.faces.extend([(last[b-1], last[b], index) for b in range(len(last))])
        elif top:
            self.faces.append(last)

    def link(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        assert not mesh.validate()
        uv = mesh.uv_layers.new(name="Limestone")
        for face in mesh.polygons:
            assert face.area > 1e-8, (self.name, face.index)
            axis = max(range(3), key=lambda i: abs(face.normal[i]))
            u, v = [(1, 2), (0, 2), (0, 1)][axis]
            for loop in face.loop_indices:
                co = self.vertices[mesh.loops[loop].vertex_index]
                uv.data[loop].uv = (co[u] / 1.5, co[v] / 1.5)
        color = mesh.color_attributes.new(name="Paint", type="FLOAT_COLOR", domain="POINT")
        color.data.foreach_set("color", [channel for rgba in self.paint for channel in rgba])
        mat = bpy.data.materials.new(self.name)
        if mat.node_tree is None:  # Blender 4.5
            mat.use_nodes = True
        shader = mat.node_tree.nodes.get("Principled BSDF")
        source = mat.node_tree.nodes.new("ShaderNodeVertexColor")
        source.layer_name = "Paint"
        mat.node_tree.links.new(source.outputs["Color"], shader.inputs["Base Color"])
        mesh.materials.append(mat)
        item = bpy.data.objects.new(self.name, mesh)
        item.location = PIVOT
        bpy.context.scene.collection.objects.link(item)
        return len(mesh.loop_triangles)


def rounded(w, h, r, segments=4):
    for quarter, (u, v) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for index in range(segments + 1):
            a = (quarter + index / segments) * pi / 2
            yield (u * (w - r) + r * cos(a), v * (h - r) + r * sin(a))


def moulding(material, courses, bottom=False, top=False):
    layers = []
    for extent, height, color in courses:
        layers.append([((x, y, height), pigment(color))
                       for x, y in rounded(extent, extent, extent - 1.26, 6)])
    material.loft(layers, bottom=bottom, top=top)


def wall(angle):
    # The southern elevation faces the player on arrival.
    c, s = cos(angle), sin(angle)
    return lambda x, height, out: (x * c + out * s, x * s - out * c, height)


def slab(material, plane, x, h, w, t, r, layers, rough=0):
    rings = []
    for inset, depth, color, shade in layers:
        ring = []
        for u, v in rounded(w - inset, t - inset, max(.012, r - inset * .55), 2):
            local = shade * (1 + v / t * rough + random(-rough, rough) * .55)
            ring.append((plane(x + u, h + v, depth), pigment(color, local)))
        rings.append(ring)
    material.loft(rings, top="fan")


stone, gold, glaze = (Carving("Basin" + name) for name in ("Stone", "Metal", "Enamel"))


def pedestal():
    moulding(stone, [
        (1.64, .000, "77634a"), (1.70, .044, "b9976e"), (1.70, .112, "e1bc86"),
        (1.664, .161, "ffe8bd"), (1.548, .164, "b59672"), (1.545, .177, "9a785b"),
        (1.545, .807, "856451"), (1.608, .812, "896954"), (1.690, .861, "dbc194"),
        (1.70, .891, "efd5ae"), (1.70, .922, "ffe9c6"), (1.673, .952, "fff5d7"),
        (1.645, .955, "e5c6a3"),
    ], bottom=True, top=False)
    # A courtyard-shaped shelf transitions into the circular spring.
    outer = list(rounded(1.645, 1.645, .385, 6))
    stone.loft([
        [((x, y, .955), pigment("f3d9b5")) for x, y in outer],
        [((x * 1.46 / sqrt(x*x + y*y), y * 1.46 / sqrt(x*x + y*y), .955),
          pigment("b59872")) for x, y in outer],
    ], top=False)
    moulding(glaze, [(1.551, .730, "4a5752"), (1.616, .744, "38756e"),
                     (1.619, .781, "266662"), (1.550, .800, "163941")])
    moulding(gold, [(1.621, .780, "a46332"), (1.627, .790, "f4b54e"),
                    (1.628, .805, "ffe596"), (1.595, .815, "a85f30")])

    hues = ("f2d7b0", "ebc69d", "f9e2be", "e3c4a0", "f4dbac", "f4d5ae", "e9c8a2")
    for side in range(4):
        plane = wall(side * pi / 2)
        for row, edges in enumerate(([-1.26, -.45, .43, 1.26], [-1.26, -.72, .06, .83, 1.26])):
            for j, (a, b) in enumerate(zip(edges, edges[1:])):
                face = random(1.579, 1.589)
                tone = hues[(3 * j + side + 2 * row) % len(hues)]
                slab(stone, plane, (a+b)/2, .306 + row * .289, (b-a)/2 - .003, .143,
                     random(.023, .033), [
                         (0, 1.537, "9e7b61", .86), (.003, face-.022, tone, .72),
                         (.024, face, tone, 1.05), (.048, face+.002, tone, .96),
                     ], rough=.085)
        # Wrapped bronze posts, darkened at their feet, gilded near the cap.
        def arc(radius, height, color):
            return [(plane(1.26 + radius * sin(i*pi/16), height, 1.26 + radius * cos(i*pi/16)),
                     pigment(color)) for i in range(9)]
        gold.loft([arc(*row) for row in [
            (.287, .155, "87512d"), (.385, .176, "a96933"), (.392, .225, "ebad55"),
            (.366, .252, "ffe598"), (.341, .267, "8e5531"), (.341, .661, "c78435"),
            (.361, .680, "ffe990"), (.389, .709, "df9138"), (.390, .748, "b47632"),
            (.284, .771, "774127"),
        ]], top=False, closed=False)
        glaze.loft([arc(*row) for row in [
            (.340, .278, "235451"), (.348, .297, "44837e"),
            (.348, .629, "2b6964"), (.340, .645, "103e45"),
        ]], top=False, closed=False)


def pool():
    # Profile runs around the outside and descends into the bowl.
    def band(material, rows):
        material.loft([
            [((r*cos(i*tau/80), r*sin(i*tau/80), h), pigment(color)) for i in range(80)]
            for r, h, color in rows
        ], top=False)
    band(glaze, [(1.519, .940, "28484a"), (1.518, .965, "82694d"),
                 (1.190, .965, "7f705c"), (1.180, .963, "538887"), (1.180, .907, "0e585e")])
    band(gold, [(1.183, .968, "a75b27"), (1.176, .966, "ffe89b"),
                (1.176, .956, "d8993d"), (1.181, .952, "8d5737")])

    tones = ("fff2d5", "f4d5ab", "ffe2b4", "fff5d8", "f5d6ad")
    for i in range(16):
        a0 = (i - .5) * tau / 16
        tone = tones[(i * 3) % len(tones)]
        top = 1 if i % 4 == 0 else random(.991, .999)

        def wedge(inner, outer, inset, height, color, light):
            points = []
            for radius, order in [(outer, range(6)), (inner, reversed(range(6)))]:
                for j in order:
                    a = a0 + inset + j / 5 * (tau/16 - 2 * inset)
                    points.append(((radius*cos(a), radius*sin(a), height),
                                   pigment(color, light * random(.93, 1.04))))
            return points

        stone.loft([
            wedge(1.182, 1.543, .002, .941, "8a6e54", .7),
            wedge(1.182, 1.543, .003, top-.021, tone, .75),
            wedge(1.207, 1.516, .020, top, tone, 1.04),
        ], top="arc")


def sprig(plane, x, y, depth, scale):
    # A long leaf bends west. A smaller shoot and raised vein catch sunlight.
    def point(a, b, d, color):
        return gold.vertex(plane(x+a*scale, y+b*scale, depth+d*scale), pigment(color))

    def leaf(tip, sections, base):
        last = [point(*tip, .004, "fff3a1")]
        for a, center, upper, lower in sections:
            ridge = .009
            wall = [point(a, lower, .007, "b06b23"),
                    point(a, center-ridge, .031, "ffd454"),
                    point(a, center, .029, "8c642c"),
                    point(a, center+ridge, .032, "ffed78"),
                    point(a, upper, .007, "fff4af")]
            if len(last) == 1:
                gold.faces.extend([(last[0], wall[i], wall[i+1]) for i in range(4)])
            else:
                gold.faces.extend([(last[i], wall[i], wall[i+1], last[i+1]) for i in range(4)])
            last = wall
        end = point(*base, .007, "f9b94c")
        gold.faces.extend([(last[i], end, last[i+1]) for i in range(4)])

    leaf((-.478, .171), [(-.320, .113, .160, .007), (-.214, .086, .179, -.038),
                          (-.132, .062, .157, -.057), (-.020, .020, .094, -.064)],
         (.060, -.037))
    leaf((-.260, -.151), [(-.168, -.137, -.098, -.173), (-.075, -.110, -.073, -.159),
                           (.019, -.087, -.057, -.111)], (.068, -.058))
    leaf((.115, -.056), [(.176, .009, .090, -.026), (.229, .065, .141, .014),
                          (.291, .122, .151, .070)], (.356, .164))
    stem = [point(a, b, .020, color) for a, b, color in [
        (.003, -.039, "d78a33"), (.102, -.081, "e8a23d"), (.238, -.135, "f4c255"),
        (.418, -.115, "fff1a2"), (.420, -.083, "ffe496"), (.230, -.092, "fff3a0"),
        (.127, -.047, "ffd461"), (.009, -.003, "fff3a0"),
    ]]
    gold.faces.append(stem)


def palmette(plane, depth, width):
    # Three folds of a palmette emerge from a single bronze seed.
    def point(x, y, z, tone):
        return gold.vertex(plane(x * width, y * width, depth + z), pigment(tone))
    for sign in (-1, 0, 1):
        angle = sign * .955
        dx, dy = sin(angle), cos(angle)
        stem = point(0, -.076, 0, "9b4d2b")
        length = .198 if sign == 0 else .151
        a = point(dx*.10 + .031*dy, dy*.10 - .076 - .031*dx, .002, "db9547")
        b = point(dx*.10 - .031*dy, dy*.10 - .076 + .031*dx, .002, "ffd963")
        tip = point(dx*length, dy*length - .076, .001, "fff3b7")
        crest = point(dx*.093, dy*.093 - .076, .011, "fff4a7")
        gold.faces.extend([(stem, a, crest), (a, tip, crest), (tip, b, crest), (b, stem, crest)])


def ornaments():
    south = wall(0)
    slab(gold, south, 0, .475, .631, .315, .151, [
        (0, 1.554, "72402d", .68), (.002, 1.605, "a5602b", .72),
        (.026, 1.636, "ffe898", 1), (.054, 1.640, "edaa43", 1),
    ])
    slab(glaze, south, 0, .475, .572, .260, .103, [
        (0, 1.638, "28615f", .67), (.016, 1.651, "418c7f", 1),
        (.041, 1.655, "215255", 1),
    ])
    sprig(south, 0, .475, 1.656, 1.08)
    for quarter in range(4):
        angle = (quarter + .5)*pi/2
        # Each corner carries a flush leaf-shaped enamel inlay, framed in gold.
        c, s = cos(angle), sin(angle)

        def seat(x, y, h):
            return ((1.815+y)*c - x*s, (1.815+y)*s + x*c, h)

        def boss(x, y, d):
            return ((1.26*sqrt(2)+d)*c - x*s, (1.26*sqrt(2)+d)*s + x*c, .438+y)

        palmette(lambda x, y, z: seat(-x, y, z), .986, 1)
        palmette(boss, .349, 1.37)
        for material, size, height, shadow, edge, face in [
            (gold, 1, .973, "a26539", "ffe787", "c68931"),
            (glaze, .78, .985, "184443", "5aa99c", "26706a"),
        ]:
            material.loft([
                [(seat(x*size*k, y*size*k, h), pigment(color))
                 for x, y in [(-.240, .039), (0, .202), (.240, .039), (.137, -.106),
                              (0, -.167), (-.137, -.106)]]
                for k, h, color in [(1, height-.021, shadow), (.982, height-.008, edge),
                                   (.924, height, face)]
            ])


bpy.ops.wm.read_factory_settings(use_empty=True)
pedestal()
pool()
ornaments()
triangles = sum(part.link() for part in (stone, gold, glaze))
assert 0 < triangles < 14_000, triangles
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=str(OUT), export_format="GLB", export_yup=True, export_texcoords=True,
    # Use the linked Paint RGB. ACTIVE also exports an unused alpha in 5.3.
    export_normals=True, export_vertex_color="MATERIAL", export_materials="EXPORT",
    export_cameras=False, export_lights=False,
)
print(f"{OUT}: {triangles} triangles, {OUT.stat().st_size} bytes")
