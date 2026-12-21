"""Author the Sunwing variant of the D15 backdrop in Blender 5.3.

blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/skykeep/sunwing.py
gltf-transform meshopt artifacts/game-qa/crown/CrownSunwing.glb src/game/art/assets/crown-sunwing.glb --level medium

Rebuild from the D15 plinth, wheels and belfry. The studio was a visual
reference only. The entire new landmark is one vertex-painted CrownBeacon.
"""
import sys
from math import cos, pi, sin, tau
from pathlib import Path

from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown import COPPER, DUSK, GLINT, HONEY, INK, SEA, export_skyline, pedestal_and_wheels

LAPIS, BLUE, ENAMEL = "15294f", "244678", "287e8a"
BRASS, AMBER, GOLD, PALE = "89402b", "c7772c", "efa849", "ffdc85"
TURQUOISE, STONE, IVORY = "2eb4a0", "cb9171", "ffe3af"
CENTER = 1.05  # Shared D15 wheel center in the authoring frame.


def bands(clock, rows, close=False, flip=False):
    """Connect painted cross sections, optionally around a complete loop."""
    for before, after in zip(rows, rows[1:]):
        for i in range(0 if close else 1, len(before)):
            face = (before[i-1], after[i-1], after[i], before[i])
            clock.faces.append(face[::-1] if flip else face)


def jewel(clock, center, across, up, depth, palette):
    """A faceted lozenge with a bronze back seated in the metalwork."""
    front = across.cross(up).normalized()
    tip, = clock.row([center+front*depth], palette[0])
    back, = clock.row([center-front*max(.064, depth)], BRASS)
    corners = [clock.row([center+offset], color)[0]
               for offset, color in zip((up, -across, -up, across), palette[1:])]
    for i in range(4):
        clock.faces.append((corners[i-1], corners[i], tip))
        clock.faces.append((corners[i], corners[i-1], back))


def chapter_ring(clock):
    # A raised cobalt face bridges the two wheels. Leave clear sky inside
    # the gilt lip, including at the ends of the four longer hour marks.
    clock.dial([(2.36, .08, BRASS), (2.66, .09, COPPER), (3.24, .265, BRASS),
                (3.22, .298, PALE), (3.16, .31, AMBER), (3.13, .307, LAPIS),
                (2.64, .308, BLUE), (2.61, .32, SEA), (2.57, .35, GOLD),
                (2.48, .36, GLINT), (2.42, .32, AMBER), (2.36, .29, BRASS),
                (2.36, .08, BRASS)])
    for i in range(12):
        a = i*tau/12
        radial, tangent = Vector((sin(a), 0, cos(a))), Vector((cos(a), 0, -sin(a)))
        pos = Vector((0, -.355, CENTER)) + radial*2.89
        width, length = (.177, .506) if i % 3 == 0 else (.135, .345)
        jewel(clock, pos, tangent*width, radial*length, .137, (HONEY, PALE, GLINT, BRASS, AMBER))


def coronet(clock):
    # Keep the circlet on its seat. The middle point reaches roughly row
    # 107 in the 390 x 844 centered chase view, below the course panel.
    seat = CENTER+3.56
    clock.turn([(seat+z, r, c) for z, r, c in [
        (-.24, .69, DUSK), (-.15, .803, BRASS), (-.088, .82, PALE),
        (-.02, .78, BRASS), (.06, .804, GOLD), (.188, .826, AMBER),
        (.245, .87, GLINT), (.313, .86, AMBER)]], 24)
    rows = []
    for v, shift, color in [(0, 0, BRASS), (.16, .014, HONEY), (.87, .018, GOLD),
                             (1, .028, PALE), (1, -.052, BRASS), (0, -.052, COPPER)]:
        points = []
        for j in range(48):
            a = j*tau/48
            height = (.5+.5*cos(8*a))**1.52
            peak = .72 + .17*cos(4*a) + .18*cos(a)
            rise = v*(.24+height*peak*.63)
            r = .828+.25*rise+shift
            points.append((r*sin(a), -r*cos(a), seat+.26+.71*rise))
        rows.append(clock.row(points, color))
    bands(clock, rows, close=True, flip=True)
    for i in range(8):
        a = i*tau/8
        out, across = Vector((sin(a), -cos(a), 0)), Vector((cos(a), sin(a), 0))
        size = 1.2 if i == 0 else .94 if i % 2 == 0 else .63
        h = .24+.63*(.72+.17*cos(4*a)+.18*cos(a))
        end = Vector((0, 0, seat+.26+.71*h))+out*(.828+.25*h)
        clock.turn([(end.z-.08, .043, BRASS), (end.z+.032, .058, GOLD)], 6, end.x, end.y)
        tip = end + Vector((0, 0, .071*size))
        jewel(clock, tip, across*(.13*size), Vector((0, 0, .16*size)), .094,
              (GOLD, PALE, AMBER, BRASS, GLINT))
        stone = Vector((0, 0, seat+.106))+out*.814
        jewel(clock, stone, across*.077, Vector((0, 0, .082)), .035,
              (TURQUOISE, PALE, ENAMEL, LAPIS, SEA))
        accent = Vector((0, 0, seat+.488))+out*.921
        jewel(clock, accent, across*(.087*size), Vector((0, 0, .104*size)), .043,
              (ENAMEL, PALE, TURQUOISE, LAPIS, BLUE))


# Tip X, rise above the dial, and half-width. The outer fan, shorter
# middle rank and folded roots overlap in depth, from back to front.
FANS = (
    ((7.55, 5.26, .678), (8.30, 4.14, .743), (8.69, 2.93, .76),
     (8.43, 1.73, .71), (7.83, .54, .646), (6.95, -.46, .53), (5.69, -1.26, .48)),
    ((6.74, 3.82, .545), (7.35, 2.39, .626), (7.20, .94, .589),
     (6.49, -.13, .493), (5.43, -.96, .439)),
    ((5.23, 1.66, .386), (5.69, .64, .422), (5.26, -.31, .36), (4.54, -.85, .323)),
)


def feather(clock, side, tier, i, x, z, width):
    # A cubic spine swings the first two tips almost vertical. The crease
    # and the dark overlap are painted into each bent sheet of gold.
    h = (.36, .05, -.30)[tier]+i*.008
    a = Vector((3.34, h, .075-.065*i))
    b = Vector((4.36-.1*i, h-.01, .36-.29*i))
    c = Vector((x-(.14 if tier == 0 and i < 2 else .625)-.092*i,
                h+.04, z-(2.38-.56*tier)*max(0, 1-i*.146)**2+.15*i))
    d = Vector((x, h+.13, z))

    def surface(t, u, lift=0):
        v = 1-t
        p = a*v**3+b*(3*v*v*t)+c*(3*v*t*t)+d*t**3
        direction = ((b-a)*v**2 + (c-b)*(2*v*t) + (d-c)*t**2).normalized()
        w = width*(.045+.955*max(0, sin(pi*t**1.16))**.73)*(1-.72*max(0, t-.84)/.16)
        p += Vector((-direction.z, 0, direction.x))*w*u
        p.y -= w*(.255*(1-abs(u))+.06*u)+lift
        return (p.x*side, p.y, p.z+CENTER)

    colors = ((BRASS, AMBER, GOLD, PALE, GOLD, AMBER, PALE),
              (INK, BRASS, AMBER, PALE, GOLD, BRASS, GOLD),
              (BRASS, AMBER, GOLD, GLINT, PALE, AMBER, GOLD))[tier]
    rails = (-1, -.81, -.075, .045, .135, .87, 1)
    rows = []
    for t in (0, .2, .41, .62, .79, .91, .965):
        rows.append([clock.row([surface(t, u)], color)[0] for u, color in zip(rails, colors)])
    bands(clock, rows, flip=side < 0)
    apex, = clock.row([surface(1, 0)], PALE)
    for j in range(1, len(rails)):
        face = (rows[-1][j-1], apex, rows[-1][j])
        clock.faces.append(face if side > 0 else face[::-1])

    if tier == 1 and i in (0, 2):
        # Two lacquered teardrops per wing. The backing follows the bent
        # sheet, so the inlay holds together from the side of the shaft.
        center = .704 if i == 0 else .773
        length = .178 if i == 0 else .144
        rows = []
        for k, r, color in [(1, .034, BRASS), (.9, .05, SEA), (.73, .066, TURQUOISE),
                             (.61, .079, ENAMEL), (.52, .086, LAPIS)]:
            edge = []
            for j in range(16):
                angle = j*tau/16
                u = k*.78*sin(angle)*(.93-.29*cos(angle))
                edge.append(surface(center+k*length*cos(angle), u, r+abs(u)*.05))
            rows.append(clock.row(edge, color))
        bands(clock, rows, close=True, flip=side > 0)
        eye, = clock.row([surface(center, 0, .11)], BLUE)
        for j in range(16):
            face = (rows[-1][j-1], rows[-1][j], eye)
            clock.faces.append(face if side > 0 else face[::-1])


def hinge(clock, side):
    # Rolled gold shoulder and a round enamel pin, distinct from the crest.
    x, z = 3.45*side, CENTER+.035
    clock.loft([([(x+r*cos(a*tau/16), -depth, z+r*sin(a*tau/16)) for a in range(16)], color)
                for depth, r, color in [(-.20, .34, BRASS), (.41, .438, INK), (.47, .388, GOLD),
                                        (.49, .33, PALE), (.505, .295, LAPIS), (.542, .166, SEA),
                                        (.59, .103, TURQUOISE)]], cap=True)
    # Two sweeping struts meet below the open center, behind the wheel.
    for y, reach in ((.28, 3.48), (2.2, 3.97)):
        rows = []
        for j in range(9):
            t = j/8
            x = side*(1.45+(reach-1.45)*(1-(1-t)**2))
            z = -2.3+t*.24+t*t*(3.11 if y < 1 else .77)
            yy = .17+(y-.17)*t
            n = Vector((-2*(z+2.3)-.1, 0, side*(reach-1.45)*(1-t)*2)).normalized()
            rows.append([clock.row([Vector((x, yy+d, z))+n*w], col)[0] for w, d, col in [
                (-.15, -.09, BRASS), (-.102, -.15, GOLD), (.076, -.15, SEA),
                (.14, -.09, PALE), (.14, .09, AMBER), (-.15, .09, BRASS)]])
        bands(clock, rows, close=True)


def lantern(clock, side):
    # The two attached lanterns belong to the clock. Distant belfries
    # remain the unchanged, separately instanced CrownBelfry.
    x, y, seat = side*3.97, 2.2, 2.01

    def turn(profile, count=12, dx=0, dy=0):
        clock.turn([(seat+z, r, ink) for z, r, ink in profile], count, x+dx, y+dy)

    turn([(-3.83, .69, DUSK), (-3.56, .811, BRASS), (-3.50, .817, GOLD),
          (-3.46, .70, STONE), (-.69, .706, IVORY), (-.55, .79, AMBER),
          (-.475, .785, PALE), (-.423, .73, LAPIS), (-.22, .74, ENAMEL),
          (-.16, .81, BRASS), (-.06, .86, GOLD), (.055, .88, IVORY), (.14, .766, STONE)], 8)
    # Leave the little bells open to the sky between the stone piers.
    for i in range(6):
        a = (i+.5)*tau/6
        turn([(.128, .151, BRASS), (.28, .115, IVORY), (1.016, .105, STONE),
              (1.14, .141, IVORY), (1.30, .213, STONE)], 6, .648*sin(a), -.648*cos(a))
    turn([(.49, .054, BRASS), (.582, .095, GOLD), (.71, .056, BRASS),
          (.759, .322, AMBER), (.832, .326, PALE), (.936, .225, BRASS),
          (1.125, .178, GOLD), (1.19, .064, BRASS), (1.30, .064, DUSK)], 10)
    turn([(1.266, .794, STONE), (1.365, .877, IVORY), (1.437, .886, AMBER),
          (1.491, .89, PALE), (1.554, .821, BRASS)])
    roof = [(1.542, .81, DUSK), (1.748, .85, LAPIS), (1.978, .76, BLUE),
            (2.24, .541, LAPIS), (2.47, .298, BLUE), (2.789, .075, DUSK)]
    turn(roof, 16)
    for j in range(8):
        a = tau*(j+.25)/8
        courses = []
        for z, r, _ in roof:
            courses.append([clock.row([(x+(r+.016)*sin(a)+w*cos(a),
                                        y-(r+.016)*cos(a)+w*sin(a), seat+z)], col)[0]
                            for w, col in ((-.02, AMBER), (.02, PALE))])
        bands(clock, courses)
    turn([(2.736, .116, BRASS), (2.82, .128, PALE), (2.913, .042, GOLD),
          (3.64, .037, AMBER), (3.716, .077, GOLD), (3.816, .021, GLINT)], 8)
    # A static curved swallowtail on each staff. Both catch the same wind.
    rows = []
    for i in range(10):
        t = i/9
        lift = 3.62-.26*t+sin(10*t)*.08*t
        end = max(0, (t-.77)/.23)
        width = .286-.095*t
        row = []
        for fraction, ink in ((0, "ff9566"), (.15, "ee6544"), (.5, "c64138"), (1, "992d36")):
            notch = end*.235 if fraction == .5 else 0
            p = (x+t*(1.39 if side > 0 else 1.24)-notch, y+.16*sin(8*t),
                 seat+lift-width*fraction-end*.16*fraction)
            row.append(clock.row([p], ink)[0])
        rows.append(row)
    bands(clock, rows, flip=True)


def sunwing():
    clock = pedestal_and_wheels()
    chapter_ring(clock)
    coronet(clock)
    for side in (-1, 1):
        for tier, fan in enumerate(FANS):
            for i, feather_tip in enumerate(fan):
                feather(clock, side, tier, i, *feather_tip)
        hinge(clock, side)
        lantern(clock, side)

    # Fit the silhouette to the existing CrownBeacon placement. Keep the
    # loader's 0.86 world scale, depth and origin, with no extra scene node.
    clock.points = [(.90*x, .90*y, .62+.90*(z-CENTER)) for x, y, z in clock.points]
    obj = clock.link()
    # Share glTF normals along the sweep of a vane and around circular
    # mouldings, keeping each fold and each facet of the stones crisp.
    mesh = obj.data
    mesh.polygons.foreach_set("use_smooth", [True]*len(mesh.polygons))
    mesh.set_sharp_from_angle(angle=pi/8)
    return obj


if __name__ == "__main__":
    export_skyline("CrownSunwing", sunwing)
