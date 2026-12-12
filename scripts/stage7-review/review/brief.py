"""Build the dated Stage 7 handoff from unmodified PNGs and the approved decision packet."""

import csv
import hashlib
import io
import os
from datetime import datetime
import json
import struct
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from pypdf import PdfReader
from reportlab import rl_config
from reportlab.lib import colors
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as ReportFont
from reportlab.pdfgen import canvas

root = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2])
if out.exists():
    raise FileExistsError(out)


def read_record(name):
    return json.loads((root / name).read_text(encoding="utf-8"))


m = read_record("Reference/manifest.json")
touch = read_record("Touch/manifest.json")
owner = read_record("meadow-reference.json")
d8 = owner["d8"]
assert d8["status"] == "conditional" and not owner["batch"]["authorized"]
assert owner["material"]["selectedProfile"] is None
assert m["reference"] == d8["filename"] and m["outputs"][m["reference"]] == d8["sha256"]
assert m["runtime"] == owner["runtime"] == touch["runtime"]
assert m["outputs"] == read_record("Checks/repeat.json")["outputs"]
# Date the reproducible PDF using the latest repeated capture.
stamp = datetime.fromisoformat(
    read_record("Checks/repeat.json")["capturedAt"].replace("Z", "+00:00")
)
os.environ["SOURCE_DATE_EPOCH"] = str(int(stamp.timestamp()))
rl_config.useA85 = False
for short, family, weight in (
    ("Body", "outfit", 420),
    ("Strong", "outfit", 625),
    ("Title", "baloo2", 700),
):
    font = TTFont(root / "Inputs/Materials/Device/assets" / (family + ".woff2"))
    font = instantiateVariableFont(font, {"wght": weight}, inplace=True)
    for record in font["name"].names:
        if record.nameID == 6:
            record.string = f"{family}-{weight}".encode(record.getEncoding())
    font.flavor = None
    memory = io.BytesIO()
    font.save(memory)
    memory.seek(0)
    pdfmetrics.registerFont(ReportFont(short, memory))

W, H = 1024, 704
L, R = 38, 986
c = canvas.Canvas(
    str(out), pagesize=(W, H), pageCompression=1, invariant=1, initialFontName="Body"
)
c.setAuthor("Starstep")
c.setTitle("Starstep | Stage 7 decision handoff")
c.setCreator("Starstep | Stage 7 art review")
c.setSubject("Signed game 61adf95, approved Pip, provisional toon A")
paper, ink, forest, rust, quiet, hair = (
    "#F9F5E9",
    "#193D35",
    "#164F42",
    "#A43C27",
    "#48625A",
    "#C9D0BC",
)
straw, mint, cream, gold = "#F0E9D6", "#E2EDDA", "#FFFBF0", "#FFCC68"
shown = set()


def color(x):
    return colors.HexColor(x)


def rect(x, y, w, h, fill, r=0):
    c.setFillColor(color(fill))
    c.roundRect(x, H - y - h, w, h, r, stroke=0, fill=1)


def stroke(x, y, u, v, fill=hair, width=0.9):
    c.setStrokeColor(color(fill))
    c.setLineWidth(width)
    c.line(x, H - y, u, H - v)


def text(x, y, value, size=14, font="Body", fill=ink, limit=None, align="left"):
    value = str(value)
    n = pdfmetrics.stringWidth(value, font, size)
    if limit and n > limit + 0.1:
        raise ValueError(
            f"Line exceeds {limit} with width {n:.2f} on {c.getPageNumber()} / {value}"
        )
    if (
        x - (n if align == "right" else n / 2 if align == "center" else 0) < 0
        or x + (n if align == "left" else n / 2 if align == "center" else 0) > W
    ):
        raise ValueError(f"Page overflow / {value}")
    c.setFillColor(color(fill))
    c.setFont(font, size)
    {"left": c.drawString, "right": c.drawRightString, "center": c.drawCentredString}[
        align
    ](x, H - y, value)
    return n


def para(x, y, w, value, size=14, lead=18.5, rows=3, fill=ink, font="Body"):
    lines = simpleSplit(value, font, size, w)
    if len(lines) > rows:
        raise ValueError(f"Too many lines on page {c.getPageNumber()} / {lines}")
    for i, s in enumerate(lines):
        text(x, y + lead * i, s, size, font, fill, w)
    return y + lead * (len(lines) - 1)


def shape(pts, fill):
    p = c.beginPath()
    for i, (x, y) in enumerate(pts):
        (p.lineTo if i else p.moveTo)(x, H - y)
    p.close()
    c.setFillColor(color(fill))
    c.drawPath(p, fill=1, stroke=0)


def star(x, y, n, fill, center):
    shape(
        [
            (x + k * n, y + j * n)
            for k, j in (
                (0, -1),
                (0.25, -0.25),
                (1, 0),
                (0.25, 0.25),
                (0, 1),
                (-0.25, 0.25),
                (-1, 0),
                (-0.25, -0.25),
            )
        ],
        fill,
    )
    rect(x - n * 0.145, y - n * 0.145, n * 0.29, n * 0.29, center, n * 0.145)


def chrome(num, tag, title, sub):
    c.bookmarkPage("p" + str(num))
    c.addOutlineEntry(title, "p" + str(num), level=0)
    rect(0, 0, W, H, paper)
    star(L + 10, 27, 11, rust, paper)
    text(L + 30, 32, "STARSTEP", 15, "Title", forest)
    text(L + 125, 31, "M2     /     STAGE 7 PREPARATION", 11, "Strong", quiet)
    text(R, 31, tag, 11, "Strong", rust, 500, "right")
    stroke(L, 45, R, 45)
    text(L, 83, title, 36, "Title", forest, 948)
    text(L, 106, sub, 15, "Body", quiet, 948)
    stroke(L, 665, R, 665)
    text(
        L,
        687,
        "Signed game  61adf95      /      Art references  91dd8e9      /      Skykeep  3929f59",
        11.5,
        "Strong",
        quiet,
    )
    text(
        R,
        687,
        f"12 DEC 2026            {num:02}    /    03",
        11,
        "Strong",
        quiet,
        240,
        "right",
    )


def finish():
    c.showPage()


def plate(x, y, w, folder, name):
    p = root / folder / name
    buf = p.read_bytes()
    manifest = m if folder == "Reference" else touch
    assert hashlib.sha256(buf).hexdigest() == manifest["outputs"][name]
    shown.add(name)
    iw, ih = struct.unpack(">II", buf[16:24])
    h = w * ih / iw
    # Paths would change the PDF object names when the packet is extracted elsewhere.
    c.drawImage(ImageReader(io.BytesIO(buf)), x, H - y - h, w, h, mask="auto")
    return y + h


def label(x, y, s, w=460, fill=forest):
    text(x, y, s, 13.5, "Strong", fill, w)


inv = read_record("Checks/inventory-source.json")
assert inv["summary"]["pending"] == 0 and inv["summary"]["gapApprovals"] == 5
orders = [
    e for e in inv["entries"] if e["id"] == "hero.pip" or e["id"].startswith("terrain.")
]
assert len(orders) == 7 and all(x["assignee"] is None for x in orders)
assert len({s for row in orders for s in row["supports"]}) == 32
assert sum(x["charge"] == "initial.shared" for x in inv["entries"]) == 19
groups = {
    "Pip": ["Pip.glb"],
    "Grass and soil": ["meadow.png", "sod.png", "bank.png"],
    "Timber": ["timber.png", "grain.png"],
}
with (root / "Inputs/Materials/reports/network.csv").open() as f:
    net = list(csv.DictReader(f))


def amount(profile, group, key):
    found = [
        r
        for r in net
        if r["profile"] == profile and r["path"].split("/")[-1] in groups[group]
    ]
    assert len(found) == len(groups[group])
    return sum(int(r[key]) for r in found)


fields = ["raw_bytes", "encoded_bytes", "transfer_bytes"]
counts = {key: {col: amount("desktop", key, col) for col in fields} for key in groups}
for profile in ("portrait", "landscape"):
    for group in groups:
        assert all(counts[group][col] == amount(profile, group, col) for col in fields)
assert (
    counts["Pip"]["raw_bytes"] == 333756 and counts["Pip"]["transfer_bytes"] == 260350
)
maps = sum(counts[s]["transfer_bytes"] for s in ("Grass and soil", "Timber"))
assert maps == 1082738


def block(x, y, width, heading, copy):
    text(x, y, heading, 21, "Title", forest, width)
    para(x, y + 22, width, copy, 14, 18.5, 5)


audited = read_record("Checks/fixtures.json")
assert (audited["passed"], audited["rejected"], audited["productionCertified"]) == (
    11,
    95,
    False,
)
assert inv["summary"]["approved"] == 57
assert read_record("Software-check.json")["intervals"] == 11520
for view, expected in (
    ("portrait", (5240, 848, 12, 7)),
    ("landscape", (1322, 185, 31, 13)),
):
    series = touch["profiles"][view]["visible"]
    assert [v["tick"] for v in series] == list(range(609, 615))
    assert (
        series[4]["graybox"],
        series[4]["A"],
        series[5]["grassBeforeHud"],
        series[5]["grassClear"],
    ) == expected

chrome(
    1,
    "OWNER DECISIONS     /     D8 CONDITIONAL",
    "Meadow Rise at the signed camera",
    "The owner accepted the named PNG for D8 if toon A is selected after testing. The final material choice remains open.",
)
label(L, 138, "01   /   Signed graybox")
label(523, 138, "02   /   Approved Pip and provisional toon A")
rest = m["runs"][0]["frames"][0]["variants"]
assert rest["A"]["file"] == d8["filename"]
plate(L, 150, 463, "Reference", rest["graybox"]["file"])
plate(523, 150, 463, "Reference", m["reference"])
text(
    L,
    433,
    "Same grounded center (0, 0.58, 18)     /     yaw 0     /     pitch 0.32 rad     /     vertical field 52°     /     distance 5.7     /     1920 × 1080, no HUD",
    13.5,
    "Strong",
    quiet,
    948,
)
rect(L, 451, 948, 78, mint, 7)
text(54, 477, d8["filename"], 20, "Title", forest, 480)
text(
    970,
    477,
    "Exact file required    /    12 December 2026",
    13,
    "Strong",
    forest,
    420,
    "right",
)
text(54, 509, "SHA-256     " + d8["sha256"], 14, "Strong", ink, 910)
block(
    L,
    562,
    452,
    "What changed",
    "The 0.58-unit post clears the first coin. The pom still blocks 37 of 475 rays. Stamped gold, moss critters and the approved Pip join the signed sky and lighting. The two unsupported M05 trees are omitted.",
)
block(
    523,
    562,
    463,
    "What stays under review",
    "M03 stays in place. Half its trunk base rests on the signed shelf. Its west edge extends 0.0403 units beyond the painted cap. A different image or treatment requires a new filename decision.",
)
finish()

chrome(
    2,
    "ART-02     /     PHYSICAL CHECKS PENDING",
    "The ring returns one tick before landing",
    "A scripted touch replay reaches the grass at tick 614 with eight health and no crest. The visibility question still needs a player.",
)
for i, (name, kind, tick) in enumerate(
    [
        ("Graybox  ·  613", "graybox", 613),
        ("Pip  ·  612", "A", 612),
        ("Pip  ·  613", "A", 613),
        ("Pip  ·  614", "A", 614),
    ]
):
    x = L + i * 161
    label(x, 139, name, 150)
    plate(x, 150, 151, "Touch", f"portrait-{kind}-{tick}.png")
text(700, 175, "Timber Trail", 24, "Title", forest)
para(
    700,
    201,
    283,
    "The marker disappears from ticks 596 through 612 in both presentations. At 613, Pip leaves fewer marker pixels visible than the graybox.",
    14.5,
    19,
    5,
)
stroke(700, 296, 984, 296)
label(700, 318, "Marker pixels outside the HUD", 284)
for y, a, b, cc in [
    (341, "Tick 613", "Graybox", "Pip"),
    (363, "Portrait", "5,240", "848"),
    (385, "Landscape", "1,322", "185"),
]:
    text(700, y, a, 13.5, "Strong" if y == 341 else "Body", ink)
    text(884, y, b, 13.5, "Strong", ink, 100, "right")
    text(984, y, cc, 13.5, "Strong", ink, 84, "right")
stroke(700, 396, 984, 396)
para(
    700,
    420,
    284,
    "At contact the HUD leaves 7 of 12 grass samples visible in portrait and 13 of 31 in landscape. Check the hint, feet and ring on the same physical phone.",
    14,
    18.5,
    5,
)
stroke(L, 501, R, 501)
block(
    L,
    532,
    455,
    "Six timed exports",
    "Keep signed and fitted geometry separate. Run A–B–B–A, cold and warm, on a desktop and the same phone in both orientations. Check p95 at 20 ms or less on desktop and 40 ms or less on mobile, with at least 30 sustained fps on the phone.",
)
block(
    523,
    532,
    463,
    "Two live observations",
    "On the phone, try the jump in each orientation and save the observations separately. The 11,520 archived timing intervals and all images here came from software rendering. No physical results have been supplied.",
)
finish()

chrome(
    3,
    "PRODUCTION     /     ASSIGNMENTS AND RELEASE PENDING",
    "62 decisions recorded, no batch released",
    "The project owner approved 57 M2 dispositions and five gap bindings. The six M3 orders remain deferred.",
)
for i, (n, title) in enumerate(
    [
        (20, "Author"),
        (16, "Reuse"),
        (14, "Procedural"),
        (6, "Defer"),
        (1, "Remove"),
        (5, "Bind gaps"),
    ]
):
    x = L + 158 * i
    rect(x, 129, 150 if i < 5 else 158, 61, mint if i < 3 else straw, 6)
    text(x + 13, 168, n, 28, "Title", forest)
    text(x + 57, 165, title, 14, "Strong", ink, 92)
para(
    L,
    217,
    948,
    "The 50 active orders include six sound and ambience orders. The separate bridge trim is removed. Its inset paint stays on the deck.",
    14,
    19,
    2,
)
text(L, 261, "Proposed first batch", 24, "Title", forest)
text(
    R,
    259,
    "Seven existing orders   /   One export study and three samples",
    14,
    "Strong",
    quiet,
    560,
    "right",
)
for y, title, copy in [
    (
        295,
        "Pip export study",
        "Preserve the approved original. Check a duplicate for the body origin, sole height, clasp, boots and tail bands. Return a size forecast before rigging.",
    ),
    (
        349,
        "Grass and soil",
        "Use M00 and M01 to check nine placements. Keep the dark bank below the crown. Check the grass catch at MP00 and the lip from both directions.",
    ),
    (
        403,
        "Limestone",
        "Use one cap and face treatment for nine placements. Keep seams below the edge. Test the practice walls in color and grayscale.",
    ),
    (
        457,
        "Timber",
        "Study M07 with a reused underside across 14 placements. Keep the launch stripe at Z 9.84, the edge at 9.90 and the five-unit receiving deck.",
    ),
]:
    stroke(L, y - 20, R, y - 20)
    text(L, y, title, 15, "Strong", forest, 205)
    para(252, y, 725, copy, 14, 18, 2)
stroke(L, 492, R, 492)
block(
    L,
    522,
    452,
    "Pip has 16,244 raw bytes left",
    "The static GLB uses 333,756 of 350,000 bytes and 10,376 triangles. The validator accepted 11 controls and rejected 95 malformed fixtures. The production hero still needs its own import checks.",
)
block(
    523,
    522,
    463,
    "Five maps would exceed the shared budget",
    "The five grass and timber maps transferred 1,082,738 bytes. Loading all five at startup would exceed the 450,000-byte shared allowance by 632,738 bytes before stone or other shared assets.",
)
rect(L, 617, 948, 33, forest, 5)
text(
    52,
    639,
    "Owner hold     /     No assignees or production release. Stage 8 recruitment, integration and deployment remain outside this work.",
    13,
    "Strong",
    cream,
    920,
)
finish()
c.save()
reader = PdfReader(out)
assert len(reader.pages) == 3 and len(shown) == 6
copy = "\n".join(p.extract_text() for p in reader.pages)
for required in [
    d8["filename"],
    d8["sha256"],
    "62 decisions",
    "11,520",
    "632,738",
    "No assignees",
]:
    assert required in copy, required
print(out.name, out.stat().st_size, hashlib.sha256(out.read_bytes()).hexdigest())
