"""Skykeep course tokens. Run from the game root in Blender 5.3 background mode.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 -P scripts/skykeep/kingdom-journal.py -- artifacts/game-qa/tokens
The new directory contains the editable scene, a proof and the runtime
WebP. Compare the proof at 44 and 88 px before copying the WebP to
src/game/art/assets. The original course-journal.webp is the Before view.
"""
import sys
from math import cos, sin, pi, tau
from pathlib import Path

import bpy

sys.path.insert(0, str(Path.cwd() / "scripts" / "skykeep"))
from journal import keep, meadow, isles, ember, crown, arrange, puff, island, mount, star
from journal import MOSS, LEAF, LIME, WHITE, AQUA, COPPER, Enamel, GLINT, HONEY, INK, JADE, SEA
from journal import AMBER, BRASS, GOLD, IVORY, LAPIS, PALE, STONE, TURQUOISE

WINE, RUBY, PINE, CREAM, LILAC = "833646", "ed5744", "00675e", "fff1c2", "6851a2"


def gate(p, x, y, z, width, height, tint):
    for a, scale, base, lid in [(0, 1.18, BRASS, GLINT), (.06, .97, INK, tint)]:
        w = width * scale
        arch = [(x-w, z), (x+w, z)] + [
            (x+w*cos(pi*j/8), z+height+w*sin(pi*j/8)) for j in range(9)]
        p.cut(arch, y + a, .041, base, lid, bevel=.86)


def tower(p, x, y, h, r, roof, glass):
    p.turn([(-.11, r, STONE), (h*.12, r*.89, WHITE), (h*.69, r*.89, IVORY),
            (h*.76, r*1.16, BRASS), (h*.79, r*1.16, GLINT),
            (h, r*1.1, WHITE), (h+r*.11, r*1.2, GOLD),
            (h+r*.3, r, roof), (h+1.82*r, r*.09, roof)], 10, x, y)
    puff(p, x, y, h+1.86*r, r*.21, BRASS, HONEY, GLINT)
    gate(p, x, .87*r-y, h*.22, r*.49, h*.26, glass)


def spring():
    # The gatehouse retains its cloth flag. Echo the new turquoise bowl
    # and pale fountain arcs against its older dark, round base.
    p = Enamel("The west court • Spring and gate stones")
    for side in (-1, 1):
        tower(p, .917*side, .18, .87, .229, SEA, JADE)
        for i in range(3):
            x = side*(.553+.224*i)
            puff(p, x, -.27, .19+.09*(i % 2), .232-i*.017, PINE, LEAF, LIME)
    p.turn([(-.14, .38, SEA), (-.05, .525, BRASS), (.07, .526, GOLD), (.112, .545, CREAM),
            (.18, .554, GLINT), (.21, .46, PINE), (.226, .425, TURQUOISE)], 12, 0, -.842)
    for s in (-1, 1):
        arc = [(s*.339*i/8, .23+.346*(1-(i/8)**2)) for i in range(9)]
        p.cut(arc+[(x, z-.087) for x, z in reversed(arc)], 1.034, .051, AQUA, WHITE)
    puff(p, 0, -.932, .611, .117, JADE, AQUA, WHITE)
    star(p, 0, .061, .146, 1.413, True)
    return [*keep(), p.link()]


def grove():
    p = Enamel("Meadow Rise • Orchard terrace")
    # The flower still heads the trail. Use the orchard's forked trunks,
    # sour green shoulders and two matte fruit colours behind it.
    island(p, .695, .4, .58, .685, True)
    p.cut([(.56, .37), (.85, .37), (.789, 1.16), (1.105, 1.63),
           (.964, 1.68), (.705, 1.43), (.42, 1.64), (.34, 1.51), (.605, 1.14)],
          -.24, .178, "63332c", "ac5a2e")
    for x, y, z, r in [(.464, .32, 1.816, .535), (1.017, .31, 1.763, .586), (.744, .437, 2.235, .52),
                       (1.25, .398, 1.63, .306), (.912, .027, 1.592, .386)]:
        puff(p, x, y, z, r, MOSS, "489f51", LIME, .88)
    for x, z, r, tint in [(.61, 1.971, .172, RUBY), (1.173, 1.758, .15, HONEY),
                          (.956, 1.411, .144, RUBY), (.96, 2.276, .145, HONEY)]:
        puff(p, x, -.391, z, r, WINE, tint, AMBER if tint == RUBY else GLINT)
        puff(p, x-.038, -.516, z+.073, .037, GOLD, GLINT, WHITE)
    return [*meadow(), p.link()]


def dome():
    p = Enamel("Ring Isles • Observatory dome")
    island(p, 1.02, .42, .622, .708)
    p.turn([(.61, .415, INK), (.76, .455, GOLD), (.812, .421, WHITE),
            (1.208, .421, PALE), (1.263, .504, HONEY), (1.302, .524, GLINT),
            (1.326, .496, SEA), (1.519, .43, TURQUOISE), (1.688, .293, SEA),
            (1.765, .09, AQUA), (1.803, .081, PALE)], 12, 1.039, .18)
    puff(p, 1.039, .18, 1.836, .096, BRASS, GOLD, GLINT)
    gate(p, 1.07, .232, .821, .134, .198, LAPIS)
    p.cut([(1.078, 1.31), (1.192, 1.31), (1.13, 1.73), (1.039, 1.89), (.989, 1.72)],
          .335, .043, BRASS, HONEY)
    # A slotted spyglass over the right-hand brass lip.
    for a, b, r, color in [(0,.73,.096,TURQUOISE),(.55,.74,.145,HONEY),(.74,.817,.123,INK)]:
        p.cut([(1.04+u*.871-v*.491, 1.44+u*.491+v*.871) for u,v in
               [(a,-r), (b,-r), (b,r), (a,r)]], .391, .045, BRASS, color)
    for x,z,r in [(-.847, 1.537, .123), (-.395, 1.832, .089), (.441, 1.558, .105)]:
        star(p, x, z, r, .274, False)
    return [*isles(), p.link()]


def forge():
    p = Enamel("Ember Stair • Twin Chimneys")
    for x, y, h, r in [(-.993,.313,1.286,.31), (.838,.387,1.665,.362)]:
        row = [(-.315,r*1.31,INK), (.086,r*1.34,"70343c"), (.211,r*1.12,"d38052"),
               (h*.69,r*.839,"88433e"), (h*.723,r*.986,INK), (h*.795,r*.953,AMBER),
               (h*.821,r*.803,HONEY), (h,r*.756,WINE), (h+.044,r,INK),
               (h+.154,r,COPPER), (h+.213,r,GLINT), (h+.214,r*.667,INK)]
        p.turn(row, 8, x, y)
        gate(p, x, r-y+.043, .303, r*.4, .275, "ff7621")
        puff(p,x,y,h+.253,r*.315, "bd2023",AMBER,GLINT)
    x,z=.762,-.076
    for j in range(9):
        a = tau*j/9
        p.cut([(x+u*cos(a)-v*sin(a), z+u*sin(a)+v*cos(a)) for u,v in
               [(.28,-.091),(.431,-.082),(.431,.082),(.28,.091)]], .424, .081, INK, HONEY)
    mount(p,x,z,[(.368,.452,INK),(.331,.532,COPPER),(.268,.574,GLINT),(.226,.565,BRASS),
                 (.216,.573,LAPIS),(.153,.59,INK),(.118,.625,AMBER)],18,True)
    return [*ember(), p.link()]


def ascent():
    p = Enamel("Crown • Bell spire and compass")
    tower(p,0,.783,1.38,.446,LILAC,TURQUOISE)
    for side in (-1,1):
        x=side*.733
        tower(p,x,.714,.863,.246,LAPIS,LILAC)
        p.cut([(x,.14),(x+side*.19,-.171),(x+side*.213,-.812),(x,-.623),
               (x-side*.209,-.817),(x-side*.176,-.118)], .203,.051,BRASS,LILAC)
    mount(p,0,0,[(.34,.213,BRASS),(.361,.235,HONEY),(.308,.27,GLINT),(.25,.283,SEA)],28,True)
    star(p,0,0,.445,.297,True)
    return [*crown(), p.link()]


def render(out):
    out.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, (build, tilt, angle) in enumerate([(spring,.184,-.102),(grove,.211,.119),
                                             (dome,.19,-.171),(forge,.22,-.139),(ascent,.063,.05)]):
        arrange(i, build, tilt, angle)
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=(0,-18,0), rotation=(pi/2,0,0))
    scene.camera = bpy.context.object
    scene.camera.data.type = "ORTHO"
    scene.camera.data.ortho_scale = 20
    scene.world = bpy.data.worlds.new("Kingdom skylight")
    scene.world.color = (.654,.721,.832)
    for x,y,z,power,color,size in [(-6,-7,8,1280,(1,.91,.764),13), (6,-7,4,667,(.7,.85,1),10),
                                   (0,5,8,1740,(1,.784,.576),13), (1,-10,3,360,(1,.861,.762),16)]:
        bpy.ops.object.light_add(type="AREA", location=(x,y,z))
        lamp = bpy.context.object
        lamp.rotation_euler = (-lamp.location).to_track_quat("-Z","Y").to_euler()
        lamp.data.energy, lamp.data.color, lamp.data.size = power, color, size
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.seed = 521
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = 1280,256
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 93
    scene.render.filepath = str(out / "kingdom-journal.webp")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "Kingdom Journal.blend"))
    bpy.ops.render.render(write_still=True)
    scene.render.image_settings.file_format = "PNG"
    bpy.data.images["Render Result"].save_render(str(out / "proof.png"), scene=scene)


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Use an isolated background Blender process")
    render(Path(sys.argv[sys.argv.index("--")+1]).resolve())
