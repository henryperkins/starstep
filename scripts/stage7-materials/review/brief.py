"""Create the five-page offline review from original captures using PDF placement and clipping."""

import csv
import io
import json
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from pypdf import PdfReader
from reportlab import rl_config
from reportlab.lib import colors
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as ReportFont
from reportlab.pdfgen import canvas

root = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else root / "Trial.pdf"
out.parent.mkdir(exist_ok=True, parents=True)
rl_config.useA85 = False
for short, family, weight in (
    ("Body", "outfit", 420),
    ("Strong", "outfit", 625),
    ("Title", "baloo2", 700),
):
    font = TTFont(root / "Device" / "assets" / (family + ".woff2"))
    font = instantiateVariableFont(font, {"wght": weight}, inplace=True)
    # Distinct PostScript names keep ReportLab from sharing one face across weights.
    for record in font["name"].names:
        if record.nameID == 6:
            record.string = f"{family}-{weight}".encode(record.getEncoding())
    font.flavor = None
    memory = io.BytesIO()
    font.save(memory)
    memory.seek(0)
    pdfmetrics.registerFont(ReportFont(short, memory))

width, height = 960, 640
c = canvas.Canvas(
    str(out), pagesize=(width, height), pageCompression=1, invariant=0, initialFontName="Body"
)
c.setAuthor("Starstep")
c.setCreator("Starstep / ART-02 review")
c.setTitle("Starstep | Toon and matte | ART-02")
c.setSubject("Stage 7 preproduction material trial at signed revision 61adf95")
paper, ink, forest, rust = "#F8F5EC", "#233D3B", "#154E44", "#A63F30"
line, muted = "#D5D4C8", "#516660"
images = {}


def paint(col):
    return colors.HexColor(col)


def rect(x, y, w, h, color, radius=0):
    c.setFillColor(paint(color))
    c.roundRect(x, height - y - h, w, h, radius, stroke=0, fill=1)


def rule(x, y, w, color=line, thick=0.85):
    rect(x, y, w, thick, color)


def tx(x, y, text, size=13, font="Body", color=ink, maxw=None, right=False):
    w = pdfmetrics.stringWidth(text, font, size)
    if maxw is not None and w > maxw + 0.05:
        raise ValueError("Line overflow %.1f / %.1f in %s" % (w, maxw, text))
    c.setFillColor(paint(color))
    c.setFont(font, size)
    fn = c.drawRightString if right else c.drawString
    fn(x, height - y, text)


def para(x, y, w, s, size=13.5, lead=18, rows=4, color=ink, font="Body"):
    lines = simpleSplit(s, font, size, w)
    if len(lines) > rows:
        raise ValueError("Paragraph overflow %s" % lines)
    for i, text in enumerate(lines):
        tx(x, y + i * lead, text, size, font, color, w)
    return y + lead * len(lines)


def header(number, label, subject, outline):
    rect(0, 0, width, height, paper)
    rect(36, 19, 23, 23, rust, 10)
    c.saveState()
    c.translate(36, height - 19)
    c.scale(0.5, -0.5)
    c.setFillColor(paint("#FFF2CE"))
    leaf = c.beginPath()
    leaf.moveTo(23, 32)
    leaf.curveTo(20, 23, 20, 12, 36, 9)
    leaf.curveTo(36, 21, 33, 27, 26, 28)
    for x, y in [(30, 16), (25, 24), (23, 32)]:
        leaf.lineTo(x, y)
    leaf.moveTo(20, 31)
    leaf.curveTo(11, 30, 9, 25, 9, 18)
    leaf.curveTo(16, 18, 20, 21, 21, 29)
    leaf.lineTo(14, 22)
    leaf.lineTo(20, 31)
    c.drawPath(leaf, stroke=0, fill=1)
    c.restoreState()
    tx(65, 37, "Starstep", 23, "Title", forest)
    tx(166, 34, "ART-02   /   " + label.upper(), 11.2, "Strong", rust)
    tx(924, 34, "STAGE 7     /     61adf95     /     12 DEC 2026", 11, "Strong", muted, right=True)
    rule(36, 53, 888)
    tx(36, 93, subject, 35, "Title", forest, 888)
    key = "p" + str(number)
    c.bookmarkPage(key)
    c.addOutlineEntry(outline, key)


def footer(number, detail):
    rule(36, 595, 888)
    tx(36, 618, detail, 11.5, "Body", muted, 802)
    tx(924, 618, f"{number:02d}    /    05", 11.5, "Strong", forest, right=True)
    c.showPage()


def label(x, y, mode, width=0, small=""):
    tone = forest if mode == "A" else rust
    rect(x, y, 21, 21, tone, 5)
    tx(x + 5.4, y + 15, mode, 13.6, "Strong", "#FFFFFF")
    tx(x + 29, y + 15, "Toon" if mode == "A" else "Matte", 15.4, "Strong", tone)
    if small:
        tx(x + width, y + 15, small, 11.8, "Body", muted, width - 94, True)


def image(shot, mode, x, y, w, h, view="landscape", scope="signed", focus=None, radius=8):
    path = root / "visual" / view / scope / shot / (mode + ".png")
    if path not in images:
        with path.open("rb") as f:
            data = f.read(24)
        images[path] = (int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big"))
    iw, ih = images[path]
    if focus:
        cx, cy, source_w = focus
        ratio = w / source_w
    else:
        cx, cy, ratio = iw / 2, ih / 2, max(w / iw, h / ih)
    left = cx * ratio - w / 2
    up = cy * ratio - h / 2
    if min(left, up, iw * ratio - w - left, ih * ratio - h - up) < -0.1:
        raise ValueError("Crop beyond source " + str(path))
    c.saveState()
    clip = c.beginPath()
    clip.roundRect(x, height - y - h, w, h, radius)
    c.clipPath(clip, stroke=0, fill=0)
    c.drawImage(
        str(path),
        x - left,
        height - y + up - ih * ratio,
        width=iw * ratio,
        height=ih * ratio,
        mask="auto",
    )
    c.restoreState()


def caption(x, y, s, color=forest):
    tx(x, y, s, 18.3, "Title", color, 437)


def rows(name):
    with (root / "reports" / (name + ".csv")).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


overview = json.loads((root / "reports/overview.json").read_text())
assert overview["captures"]["intervals"] == 11520
assert overview["signed"]["outline"]["B"] == 24 and overview["signed"]["n"] == 36
assert overview["signed"]["turf"] == {"A": 25, "B": 0, "tied": 1, "absent": 10}
visual = {(r["scope"], r["shot"]): r for r in rows("visual") if r["profile"] == "landscape"}
cap = {
    r["piece"]: r
    for r in rows("pip-parts")
    if r["scope"] == "signed" and r["profile"] == "desktop" and r["shot"] == "light"
}


def readout(shot, mode, field="outline", scope="signed"):
    return format(float(visual[(scope, shot)][field + "_" + mode]), ".1f")


def stone(scope):
    return (
        "Stone edge contrast     A "
        + readout("gate", "A", "stone", scope)
        + "     B "
        + readout("gate", "B", "stone", scope)
    )


pair = [("A", 36), ("B", 486)]
header(1, "Material trial", "Keep toon as the working default", "Meadow Rise arrival")
for mode, x in pair:
    label(
        x,
        111,
        mode,
        438,
        "Signed gradient" if mode == "A" else "Standard material, zero metalness",
    )
    image("arrival", mode, x, 141, 438, 202)
    image("light", mode, x, 363, 133, 165, view="desktop", focus=(960, 603, 268))
    if mode == "A":
        caption(x + 149, 382, "The costume stays distinct")
        para(
            x + 149,
            405,
            282,
            "The cream brim stands out against the knit cap. Pip’s muzzle, scarf and cuffs hold their color in shade.",
            13.8,
            18.5,
            4,
        )
    else:
        caption(x + 149, 382, "The outline gains contrast", rust)
        para(
            x + 149,
            405,
            284,
            "The darker coat stands out against the bright sky. The cream brim and muzzle lose light, even with the same paint.",
            13.8,
            18.5,
            4,
        )
    column = mode + "_mean"
    gap = float(cap["folded cuff"][column]) - float(cap["knit crown"][column])
    tx(x + 149, 496, f"{gap:.0f} levels", 22, "Title", forest if mode == "A" else rust)
    tx(x + 149, 516, "Mean brightness gap from cap to brim", 12.2, "Body", muted, 286)
rule(36, 545, 888)
tx(
    36,
    566,
    "Toon separates grass from soil more clearly in 25 of 26 measurable views, with one tie. Matte gives Pip a stronger outline in 24 of 36.",
    13.3,
    "Strong",
    forest,
    888,
)
tx(
    36,
    583,
    "Each signed pair uses the approved Pip, identical paint, geometry, pose, camera and lights. Only the material finish changes.",
    13.2,
    "Body",
    ink,
    888,
)
footer(
    1,
    "Landscape arrival and a second desktop pose  /  Art 91dd8e9  /  Physical measurements and the owner’s choice remain open.",
)

header(2, "Landing cues", "Pip stands out against soil and timber in toon", "Wall and deck")
for mode, x in pair:
    label(x, 110, mode, 438, "Pip outline contrast on a 0 to 255 scale")
    image("wall", mode, x, 140, 438, 139, focus=(570, 292, 506))
    caption(x, 302, "At the wall   /   " + readout("wall", mode), forest if mode == "A" else rust)
    image("slide", mode, x, 318, 438, 159, focus=(526, 308, 570))
    caption(
        x,
        501,
        "M07 slide at tick 2349   /   " + readout("slide", mode),
        forest if mode == "A" else rust,
    )
rule(36, 518, 888)
para(
    36,
    542,
    420,
    "At all three sizes, toon kept Pip’s outline clearer at the wall, on the deck, above the first step and during the slide. Matte led at touchdown.",
    13.3,
    18,
    3,
)
para(
    486,
    542,
    432,
    "Both finishes show the same static pose limits. The paw reaches 0.050 units into the wall. The paw and cuff enter M07 by up to 0.043 units during the slide.",
    13.3,
    18,
    3,
)
footer(
    2,
    "Landscape crops  /  Outline contrast is the mean absolute brightness difference between Pip’s edge and nearby scenery.",
)

header(3, "Touch views", "The same touchdown in both orientations", "Touch HUD and touchdown")
for mode, x in [("A", 36), ("B", 251)]:
    label(x, 111, mode)
    image("land", mode + "-HUD", x, 141, 202, 437, view="portrait")
for mode, y in [("A", 111), ("B", 356)]:
    label(482, y, mode, 442, "M01 touchdown at replay tick 416")
    image("land", mode + "-HUD", 482, y + 28, 442, 204)
footer(
    3,
    "Signed HUD and touch controls  /  Simulated 390 x 844 and 844 x 390 CSS pixels  /  The same stride lifts the soles by 0.039 units.",
)

header(
    4, "Skykeep", "Matte defines the stone. Toon brightens the leaf.", "G1 and the sealed study"
)
for mode, x in [("A", 36), ("B", 299)]:
    label(x, 111, mode)
    image("gate", mode, x, 140, 249, 197, focus=(569.5, 187, 466))
    image("gate", mode, x, 358, 249, 218, scope="fit", focus=(569.5, 187, 425))
tx(577, 161, "SIGNED GEOMETRY", 11.8, "Strong", rust)
caption(577, 190, "The existing G1 frame")
para(
    577,
    214,
    336,
    "The darker matte finish separates the stone from the wall. The signed text stays untouched. The leaf uses the original painted tablet on the short banner.",
    13.6,
    18.7,
    5,
)
tx(577, 314, stone("signed"), 13.3, "Strong", forest, 338)
rule(577, 345, 347)
tx(577, 376, "SEPARATE STUDY", 11.8, "Strong", rust)
caption(577, 405, "One opaque destination sign")
para(
    577,
    429,
    336,
    "The archived study fills the opening in front of solid K01. Toon keeps the leaf and name brighter. Both finishes share this study mesh. These images are excluded from the signed comparison.",
    13.6,
    18.7,
    6,
)
tx(577, 561, stone("fit"), 13.3, "Strong", forest, 338)
footer(
    4,
    "Landscape crops  /  The original terrain caps and G1 opening are preserved in the main trial. Study forms change no collision.",
)

header(
    5,
    "Measurements",
    "Software timings and remaining device checks",
    "Workload and hardware review",
)
tx(
    36,
    120,
    "SOFTWARE WEBGL    /    SIGNED GEOMETRY    /    FRAME INTERVALS IN MS",
    11.3,
    "Strong",
    rust,
)
fields = ["Viewport", "Pass", "A p50", "A p95", "A p99", "B p50", "B p95", "B p99"]
coords = [45, 185, 392, 495, 596, 702, 805, 908]
rect(36, 134, 888, 28, forest, 5)
for i, title in enumerate(fields):
    tx(coords[i], 153, title, 12.7, "Strong", "#FFFFFF", right=i >= 2)
summary = rows("summary")
toon_lower = overlap = signed_intervals = 0
for i, (profile, condition) in enumerate(
    (p, k) for p in ("desktop", "portrait", "landscape") for k in ("cold", "warm")
):
    block = [
        r
        for r in summary
        if r["profile"] == profile and r["pass"] == condition and r["scope"] == "signed"
    ]
    assert [b["mode"] for b in block] == ["A", "B"]
    assert all(b["software"] == "true" and b["frame_n"] == "480" for b in block)
    signed_intervals += sum(int(b["frame_n"]) for b in block)
    toon_lower += float(block[0]["frame_p95"]) < float(block[1]["frame_p95"])
    ranges = [sorted([float(b["p95_run1"]), float(b["p95_run2"])]) for b in block]
    overlap += max(t[0] for t in ranges) <= min(t[1] for t in ranges)
    values = [profile.title(), condition] + [
        format(float(r["frame_" + q]), ".1f") for r in block for q in ("p50", "p95", "p99")
    ]
    y = 162 + 27 * i
    if i % 2 == 0:
        rect(36, y, 888, 27, "#EEEDE2")
    for j, value in enumerate(values):
        tx(
            coords[j],
            y + 18,
            value,
            13.3,
            "Strong" if j in (3, 6) else "Body",
            forest if j == 3 else rust if j == 6 else ink,
            right=j >= 2,
        )
rule(36, 324, 888)
browser = json.loads((root / "timings/manifest.json").read_text())["browser"].split(".")[0]
para(
    36,
    345,
    882,
    f"Chromium {browser} used SwiftShader. Each row pools two 240-frame passes per finish. Toon had a lower p95 in {toon_lower} of 6 rows. The repeat ranges overlapped in {overlap} rows. A physical GPU may behave differently.",
    13.7,
    18,
    2,
)
caption(36, 401, "What was measured")
para(
    36,
    424,
    418,
    f"The table covers {signed_intervals:,} signed frames. Across all 11,520 frames including the separate study, replay states and draw counts matched. Matte held one extra texture.",
    13.4,
    18,
    4,
)
art_bytes = overview["transfer"]["encoded"]
total_bytes = overview["devicePage"]["encoded"]
para(
    36,
    507,
    418,
    f"Pip and the seven painted maps used {art_bytes:,} encoded bytes. The full test page used {total_bytes:,} bytes. The browser reused all eight assets on every warm pass.",
    13.4,
    18,
    4,
)
caption(486, 401, "What still needs a device")
para(
    486,
    424,
    432,
    "Use the local kit on a reference desktop and the same phone in both orientations. Check desktop p95 at or below 20 ms and phone p95 at or below 40 ms with sustained 30 fps or better.",
    13.4,
    18,
    4,
)
para(
    486,
    507,
    432,
    "Measure real game downloads separately. Then record the owner’s material choice. The Meadow D8 reference and any production work require separate approval.",
    13.4,
    18,
    4,
)
footer(
    5,
    "The full archive includes the interactive comparisons, per-run variance, input hashes, source guide and device kit.",
)

c.save()
pdf = PdfReader(out)
assert len(pdf.pages) == 5 and len(pdf.outline) == 5
text = "\n".join(p.extract_text() for p in pdf.pages)
assert all(
    key in text
    for key in [
        "61adf95",
        "11,520",
        "SwiftShader",
        f"{art_bytes:,}",
        "0.043",
        "24 of 36",
        "25 of 26",
    ]
)
print(out.name, len(pdf.pages), "pages", out.stat().st_size, "bytes")
