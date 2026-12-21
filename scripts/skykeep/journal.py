"""Render the five course miniatures as one transparent, five-cell WebP.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 -P scripts/skykeep/journal.py
"""
from math import cos, sin, pi, tau
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown import AQUA, COPPER, DUSK, Enamel, GLINT, HONEY, INK, JADE, SEA
from restoration import ASSETS, ROOT, diadem, mount, star
from sunwing import AMBER, BRASS, GOLD, IVORY, LAPIS, PALE, STONE, TURQUOISE

OUT = ROOT / "artifacts/game-qa/campaign"
MOSS, LEAF, LIME, WHITE = "225646", "66ae44", "c6db59", "fff9dd"


def puff(part, x, y, z, radius, shade, color, top, height=1):
    part.turn([(z+radius*h*height, radius*r, pigment) for h, r, pigment in [
        (-.94, .28, shade), (-.67, .74, shade), (-.22, .98, color),
        (.35, .95, color), (.75, .66, top), (.97, .23, top),
    ]], 10, x, y)


def island(p, x, y, z, r, grass=False):
    p.turn([(z+r*h, r*s, color) for h, s, color in (
        (-.72, .13, INK), (-.61, .44, "805070"), (-.35, .81, "a67065"),
        (-.27, .92, BRASS), (-.22, .95, HONEY), (-.16, .95, GLINT),
        (-.15, 1, MOSS if grass else SEA), (-.046, 1.02, LEAF if grass else JADE),
        (0, .94, LIME if grass else AQUA),
    )], 10, x, y)


def keep():
    p = Enamel("Skykeep • The gatehouse")
    island(p, 0, 0, 0, 1)
    for x, y, h, r in [(-.59, .23, .63, .34), (.63, .1, .85, .30), (0, -.17, 1.10, .53)]:
        p.turn([(-.12, r, STONE), (h*.06, r, STONE), (h*.12, r*.91, IVORY),
                (h*.77, r*.91, IVORY), (h*.83, r*1.12, STONE), (h*.98, r*1.12, WHITE),
                (h, r*1.19, BRASS), (h+.067, r*1.18, GOLD), (h+.085, r*1.2, GLINT),
                (h+.1, r*1.21, LAPIS), (h+.17, r, SEA), (h+1.48*r, r*.16, TURQUOISE),
                (h+1.6*r, r*.11, PALE)], 12, x, y)
        puff(p, x, y, h+1.6*r, .086, BRASS, GOLD, GLINT)
        w = r*.36
        arch = [(x-w, 0), (x+w, 0)] + [(x+w*cos(pi*i/8), h*.46+w*sin(pi*i/8)) for i in range(9)]
        p.cut(arch, r*.82-y, .052, COPPER, LAPIS, bevel=.77)
    p.turn([(1.94, .032, BRASS), (2.61, .032, HONEY)])
    p.cut([(0, 2.52), (.42, 2.60), (.94, 2.45), (.44, 2.23), (0, 2.15)],
          .028, .082, "ac253d", "fa4851")
    star(p, 0, .77, .153, .66, True)
    return [p.link()]


def meadow():
    p = Enamel("Meadow Rise • The flower trail")
    island(p, -.1, 0, 0, 1.06, True)
    island(p, .73, .33, .41, .52, True)
    # Two tilted leaves, a brass seed head and a double row of carved petals.
    p.turn([(-.03, .105, MOSS), (1.04, .069, LEAF)], 9, -.29, .04)
    for sign, z in [(1, .26), (-1, .08)]:
        p.cut([(-.29+sign*x, z+h) for x, h in [(0, 0), (.38, .035), (.67, .25),
              (.82, .62), (.41, .56), (.12, .31)]], .1, .11, MOSS, "82cc47")
    for x, z, r, depth in [(-.3, 1.36, .84, .1), (.75, .75, .39, .04)]:
        for i in range(9):
            t = tau*i/9
            petal = [(x+r*(u*cos(t)-v*sin(t)), z+r*(u*sin(t)+v*cos(t)))
                     for u, v in [(.21, 0), (.57, -.234), (.91, -.19), (1.03, 0), (.91, .19), (.57, .234)]]
            p.cut(petal, depth, r*.17, "ec872f", WHITE if x < 0 else "ff6472", bevel=.79)
        mount(p, x, z, [(r*.49, depth+.08, BRASS), (r*.47, depth+.18, AMBER),
                        (r*.39, depth+.25, HONEY), (r*.23, depth+.31, GLINT)], 16, True)
    return [p.link()]


def isles():
    p = Enamel("Ring Isles • Through the clouds")
    island(p, -.57, 0, 0, .77)
    island(p, .72, .35, .44, .6)
    # Open toroidal arch with a raised gold lip and a suspended compass star.
    mount(p, -.18, 1.01, [(.73, -.2, COPPER), (1.04, -.2, BRASS), (1.09, .023, GOLD),
                          (1.06, .14, GLINT), (.98, .18, GOLD), (.87, .22, "f09530"),
                          (.81, .21, PALE), (.76, .15, GLINT), (.73, -.2, BRASS)], 36)
    star(p, -.18, 1.03, .55, .27, True)
    for x, y, z, r in [(-.84, -.29, .27, .41), (-.47, -.35, .16, .3), (-1.15, -.24, .11, .26),
                       (.79, -.04, .61, .45), (1.14, 0, .56, .29), (.46, -.10, .53, .24)]:
        puff(p, x, y, z, r, "6698d1", "cbf2ff", WHITE, .9)
    return [p.link()]


def ember():
    p = Enamel("Ember Stair • The Vault")
    for i in range(3):
        x, z = -.84 + .76*i, -.36 + .39*i
        p.turn([(-1.03+.12*i, .18, INK), (-.78+.12*i, .46, "512842"),
                (z-.26, .5, "924039"), (z-.2, .51, "ef4822"), (z-.16, .52, HONEY),
                (z-.125, .56, INK), (z-.04, .56, "99413e"), (z, .52, "e58349")], 8, x, .28*i)
    for x, z, scale in [(-.83, .04, .28), (.08, 1, 1.22)]:
        for d, k, outer, face in [(0, 1, "b52f2b", "ff5b1b"), (.16, .64, "ff8011", "ffce3b"),
                                   (.32, .35, HONEY, WHITE)]:
            points = [(-.1, -.59), (-.49, -.4), (-.68, .03), (-.47, .64), (-.34, .27),
                      (-.053, .75), (-.18, 1.27), (.39, .82), (.54, .19), (.72, .49),
                      (.78, -.028), (.53, -.44), (.21, -.59)]
            p.cut([(x+u*k*scale, z+((v+.59)*k-.59)*scale+.025*d) for u, v in points],
                  d+.15, .15*scale, outer, face, bevel=.77)
    star(p, 1.04, 1.86, .23, .14, True)
    return [p.link()]


def crown():
    insert = Enamel("Crown of Skykeep • Sunwing")
    # Keep the full wings on the actual clock. On the small course token,
    # sweep the outer feathers up to frame a larger dial over its tower.
    clock = diadem()
    for v in clock.data.vertices:
        x, y, z = v.co
        reach = max(0, abs(x)-.72)
        v.co.x -= (.57 if x > 0 else -.57)*reach
        v.co.z += reach*.37
    clock.data.update()
    island(insert, 0, .36, -.98, 1.03)
    insert.turn([(-1, .79, BRASS), (-.9, .8, PALE), (-.86, .63, GOLD),
                 (-.77, .62, LAPIS), (-.71, .56, TURQUOISE), (-.2, .57, SEA),
                 (-.14, .71, GOLD), (-.07, .69, GLINT)], 12, 0, .41)
    for x in (-1, 1):
        puff(insert, .66*x, .16, -.83, .38, "747bad", "d3d6ff", WHITE, .86)
        puff(insert, 1*x, .22, -.88, .23, "747bad", "d3d6ff", WHITE, .72)
        star(insert, 1.24*x, 1.29, .21, .29, True)
    mount(insert, 0, 0, [(.51, .01, INK), (.51, .12, LAPIS), (.45, .13, SEA)], 32, True)
    star(insert, 0, 0, .445, .14, True)
    return [clock, insert.link()]


def arrange(index, build, tilt, azimuth):
    # Project each miniature into its own cell with a fixed transparent gutter.
    group = build()
    rot = Matrix.Rotation(tilt, 4, 'X') @ Matrix.Rotation(azimuth, 4, 'Z')
    points = [rot @ v.co for obj in group for v in obj.data.vertices]
    low, high = [Vector([f(p[i] for p in points) for i in range(3)]) for f in (min, max)]
    span = high - low
    center = (low+high)*.5
    scale = 3.62/max(span.x, span.z)
    for obj in group:
        obj.rotation_euler = rot.to_euler()
        obj.location = Vector(((index-2)*4, 0, 0))-center*scale
        obj.scale = (scale,)*3
        shader = obj.data.materials[0].node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = .38


def render():
    OUT.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, (build, tilt, angle) in enumerate([(keep, .23, -.18), (meadow, .23, .22), (isles, .26, -.28),
                                             (ember, .22, -.17), (crown, .046, .02)]):
        arrange(i, build, tilt, angle)
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=(0, -18, 0), rotation=(pi/2, 0, 0))
    scene.camera = bpy.context.object
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 20
    scene.world = bpy.data.worlds.new("Sky light")
    scene.world.color = (.61, .68, .78)
    for x, y, z, power, color, size in [
        (-5, -6, 9, 1380, (1, .88, .74), 13), (6, -7, 3, 850, (.7, .81, 1), 10),
        (2, 4, 7, 1670, (1, .81, .61), 14),
    ]:
        bpy.ops.object.light_add(type='AREA', location=(x, y, z))
        lamp = bpy.context.object
        lamp.rotation_euler = (-lamp.location).to_track_quat('-Z', 'Y').to_euler()
        lamp.data.energy, lamp.data.color, lamp.data.size = power, color, size
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'
    scene.render.resolution_x, scene.render.resolution_y = 1600, 320
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 94
    scene.render.filepath = str(ASSETS / "course-journal.webp")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "Course Journal.blend"))
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Run in an isolated background Blender session")
    render()
