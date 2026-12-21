"""Author Skykeep's restoration and the static victory emblem in Blender 5.3.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/skykeep/restoration.py
gltf-transform meshopt artifacts/game-qa/restoration/Restoration.glb src/game/art/assets/restored-sky.glb --level medium

The two exported parts use vertex colour. The compass at the centre of the
medal is drawn by the live game, so the Blender insert is for the UI only.
"""
import sys
from math import cos, pi, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown import AQUA, COPPER, DUSK, Enamel, GLINT, HONEY, INK, JADE, SEA
from sunwing import AMBER, BRASS, CENTER, FANS, GOLD, LAPIS, PALE, TURQUOISE, coronet, feather

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "artifacts/game-qa/restoration"
ASSETS = ROOT / "src/game/art/assets"


def mount(piece, x, z, profile, count=32, cap=False):
    piece.loft([([(x+r*cos(tau*i/count), -d, z+r*sin(tau*i/count))
                  for i in range(count)], colour) for r, d, colour in profile], cap=cap)


def star(piece, x, z, radius, depth, warm):
    # A folded four-point star. The dark foot separates its pale facets
    # from the clouds even in full sun.
    def points(r, d):
        return [(x+r*cos(tau*i/8)*(.27 if i % 2 else .83), -d,
                 z+r*sin(tau*i/8)*(.27 if i % 2 else 1)) for i in range(8)]
    piece.loft([(points(radius*1.08, depth), LAPIS),
                (points(radius, depth+.028), AMBER if warm else SEA),
                (points(radius*.89, depth+.049), GLINT if warm else AQUA)])
    edge = piece.row(points(radius*.89, depth+.049), "fff9cc" if warm else "e4ffef")
    face = piece.row(points(radius*.5, depth+.114), HONEY if warm else TURQUOISE)
    core, = piece.row([(x, -depth-.17, z)], "fffee4")
    for i in range(8):
        piece.faces.append((edge[i-1], edge[i], face[i], face[i-1]))
        piece.faces.append((face[i-1], face[i], core))


def diadem():
    piece = Enamel("SunwingDiadem")
    # Low relief fitted to the existing dial. Flatten the bent sheets
    # in depth, retaining the chased edges and enamel eyes of Sunwing.
    for side in (-1, 1):
        first = len(piece.points)
        for tier, fan in enumerate(FANS):
            for i, tip in enumerate(fan):
                feather(piece, side, tier, i, *tip)
        for j in range(first, len(piece.points)):
            x, y, z = piece.points[j]
            piece.points[j] = (side*(.565+.59*(abs(x)-3.34)), -.153+y*.141, .042+.262*(z-CENTER))
        mount(piece, .715*side, .034, [
            (.187, .12, DUSK), (.202, .207, BRASS), (.177, .234, PALE), (.149, .25, GOLD),
            (.134, .258, INK), (.099, .267, SEA), (.065, .279, TURQUOISE), (.026, .29, AQUA),
        ], 12, True)
    mount(piece, 0, 0, [
        (.494, -.016, BRASS), (.666, -.016, DUSK), (.694, .081, BRASS),
        (.667, .132, PALE), (.636, .15, GOLD), (.619, .155, LAPIS),
        (.562, .155, SEA), (.544, .176, PALE), (.503, .16, GOLD),
        (.493, .124, COPPER), (.494, -.016, BRASS),
    ], 48)
    for i in range(24):
        a = tau*i/24
        mount(piece, .59*cos(a), .59*sin(a),
              [(.021, .156, AMBER), (.013, .169, GLINT)], 6, True)
    first = len(piece.points)
    coronet(piece)
    for j in range(first, len(piece.points)):
        x, y, z = piece.points[j]
        piece.points[j] = (x*.772, -.191+y*.122, .514+(z-CENTER-3.32)*.796)
    obj = piece.link()
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.set_sharp_from_angle(angle=pi/8)
    return obj


def constellations():
    # A pair of eight-star wings behind the keep. Leave the central sky
    # open over the crown. Each strand is a ribbon with a darker underside.
    piece = Enamel("SunwingStars")
    nodes = [(1.35, 13.82, .51), (3.06, 14.93, .26), (4.97, 14.29, .36),
             (6.91, 16.52, .65), (8.73, 15.53, .25), (11.01, 17.28, .43),
             (13.57, 17.08, .25), (15.32, 18.76, .61)]
    for side in (-1, 1):
        for i, (x, z, r) in enumerate(nodes):
            star(piece, side*x, z, r, .07, i % 3 != 1)
            if i == 0:
                continue
            px, pz, _ = nodes[i-1]
            for k, col in enumerate((AMBER, "fff2ba")):
                a = Vector((side*px, -k*.018, pz))
                b = Vector((side*x, -k*.018, z))
                n = Vector((z-pz, 0, side*(px-x))).normalized()*(.042 if k == 0 else .024)
                piece.faces.append(piece.row([a-n, b-n, b+n, a+n], col))
    return piece.link()


def render_emblem():
    insert = Enamel("VictoryInsert")
    mount(insert, 0, 0, [(.503, .012, INK), (.505, .081, BRASS), (.48, .117, HONEY),
                         (.448, .13, LAPIS), (.406, .13, SEA)], 48, True)
    star(insert, 0, 0, .417, .14, True)
    mount(insert, 0, 0, [(.11, .258, SEA), (.075, .321, JADE), (.029, .358, AQUA)], 8, True)
    insert.link()
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=(0, -9, .48), rotation=(pi/2, 0, 0))
    scene.camera = bpy.context.object
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 8.1
    scene.world = bpy.data.worlds.new("Courtyard light")
    scene.world.color = (.55, .61, .7)
    for x, y, z, energy, hue in [
        (-3, -5, 5, 510, (1, .887, .73)), (3, -4, 1.2, 183, (.72, .90, 1)),
        (1, 1, 4, 465, (1, .8, .55)),
    ]:
        bpy.ops.object.light_add(type='AREA', location=(x, y, z))
        lamp = bpy.context.object
        lamp.rotation_euler = (-lamp.location).to_track_quat('-Z', 'Y').to_euler()
        lamp.data.energy, lamp.data.color, lamp.data.size = energy, hue, 3.5
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_x, scene.render.resolution_y = 1280, 420
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 94
    scene.render.filepath = str(ASSETS / "sunwing-medal.webp")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "Restoration.blend"))
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Run in a separate --background --factory-startup process")
    OUT.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    diadem()
    stars = constellations()
    bpy.ops.export_scene.gltf(filepath=str(OUT / "Restoration.glb"), export_format="GLB",
                              export_vertex_color="MATERIAL", export_yup=True, export_materials="EXPORT",
                              export_normals=True, export_cameras=False, export_lights=False)
    stars.hide_render = True
    render_emblem()
