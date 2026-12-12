"""Build the route review. Draw the original PNGs directly and place all text in the PDF."""

import csv
import hashlib
import io
import json
import struct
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
out = root / "Meadow-Routes.pdf"
m = json.loads((root / "manifest.json").read_text())
stats = json.loads((root / "reports/verification.json").read_text())
frames = {}
with (root / "reports/frames.csv").open() as f:
    for row in csv.DictReader(f):
        frames[row["profile"], row["route"], int(row["tick"]), row["variant"]] = row
assert len(frames) == 303 and stats["states"] == 16611
rl_config.useA85 = False
for short, family, weight in (
    ("Body", "outfit", 420),
    ("Strong", "outfit", 625),
    ("Title", "baloo2", 700),
):
    font = TTFont(root / "fonts" / (family + ".woff2"))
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
c = canvas.Canvas(str(out), pagesize=(W, H), pageCompression=1, invariant=1, initialFontName="Body")
c.setAuthor("Starstep")
c.setTitle("Meadow Rise | Three route studies")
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
    {"left": c.drawString, "right": c.drawRightString, "center": c.drawCentredString}[align](
        x, H - y, value
    )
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
    text(L + 125, 31, "MEADOW RISE     /     STAGE 7", 11, "Strong", quiet)
    text(R, 31, tag, 11, "Strong", rust, 500, "right")
    stroke(L, 45, R, 45)
    text(L, 84, title, 36, "Title", forest, 948)
    text(L, 106, sub, 15, "Body", quiet, 948)
    stroke(L, 665, R, 665)
    text(
        L,
        687,
        "Signed game  61adf95      /      Approved Pip      /      Toon A study",
        11.5,
        "Strong",
        quiet,
    )
    text(R, 687, f"12 DEC 2026            {num:02}    /    08", 11, "Strong", quiet, 240, "right")


def finish():
    c.showPage()


def plate(x, y, w, profile, route, tick, variant="held", hud=True, crop=None):
    row = frames[profile, route, tick, variant]
    name = row["hud" if hud else "image"]
    p = root / name
    buf = p.read_bytes()
    assert hashlib.sha256(buf).hexdigest() == m["outputs"][name]
    shown.add(name)
    iw, ih = struct.unpack(">II", buf[16:24])
    sx, sy, sw, sh = (0, 0, iw, ih) if crop is None else crop
    assert sx >= 0 and sy >= 0 and sx + sw <= iw and sy + sh <= ih
    k = w / sw
    h = k * sh
    c.saveState()
    box = c.beginPath()
    box.roundRect(x, H - y - h, w, h, 5)
    c.clipPath(box, stroke=0, fill=0)
    c.drawImage(str(p), x - sx * k, H - y + sy * k - ih * k, iw * k, ih * k, mask="auto")
    c.restoreState()
    c.setStrokeColor(color("#879989"))
    c.setLineWidth(0.45)
    c.roundRect(x, H - y - h, w, h, 5, fill=0, stroke=1)
    return y + h


def label(x, y, s, w=460, fill=forest):
    text(x, y, s, 13.5, "Strong", fill, w)


def go(x, y, w, h, n):
    c.linkRect("", "p" + str(n), (x, H - y - h, x + w, H - y), relative=0, thickness=0)


# A single honest full frame. The conclusions refer to three independent toggles.
chrome(
    1,
    "OWNER REVIEW    /    ROUTE STUDIES",
    "Meadow Rise",
    "Three visual decisions at the signed chase camera. Each art pair shares its lighting, collision and inputs.",
)
plate(L, 130, 622, "desktop", "coins", 305, "rim", False)
text(L, 501, "Rest view    /    Tick 305    /    Desktop, no HUD", 13, "Strong", forest)
para(
    L,
    524,
    615,
    "This frame combines the short post and stamped gold. It previews the proposed treatment. The original arrival and its reference filename remain intact.",
    14.5,
    19,
    2,
)
for i, (n, topic, desc, y) in enumerate(
    (
        (
            2,
            "Two floating trees",
            "Keep them out of the hedge view. Check the summit trunk separately.",
            130,
        ),
        (
            4,
            "A safe catch",
            "The jump works. Check the camera and landing marker after a miss.",
            267,
        ),
        (
            7,
            "The first coin",
            "Shorten the post for visibility. Review the stamped gold separately for contrast.",
            404,
        ),
    )
):
    x = 687
    stroke(x, y, R, y, forest, 1.4)
    text(x, y + 23, f"0{i+1}     /     PAGE {n}", 11, "Strong", rust)
    text(x, y + 55, topic, 24, "Title", forest, 298)
    para(x, y + 76, 295, desc, 14.5, 18.5, 3)
    go(x, y, 300, 124, n)
rect(L, 571, 948, 75, forest, 8)
star(L + 28, 608, 13, gold, forest)
text(L + 53, 600, "Review only", 20, "Title", cream)
para(
    L + 53,
    625,
    860,
    "The paired device trial, final material choice, D8 reference and production release remain open. See page 8 for the handoff.",
    14,
    16,
    1,
    cream,
)
go(L, 571, 948, 75, 8)
finish()

# Directional controls.
chrome(
    2,
    "01    /    ART/MR-V04",
    "The hedge from both directions",
    "Both trees sit west of the grass. From the sand, the opposite wall can make them look rooted. Compare each row at the same tick.",
)
for x, v, lab in ((L, "trees", "Both trees"), (522, "held", "Candidate with both omitted")):
    label(x, 134, lab + "    /    West turn, tick 1298")
    plate(x, 144, 464, "landscape", "west", 1298, v)
    label(x, 386, lab + "    /    Return, tick 1570")
    plate(x, 396, 464, "landscape", "hedge", 1570, v)
text(L, 633, "45 matched pairs", 15, "Strong", rust)
para(
    183,
    633,
    803,
    "The sampled landing points are identical with and without the trees. Pip returns to M00 at tick 1795. Both crests survive a reload and health stays full.",
    14,
    18,
    2,
)
finish()

# Real measured trunk polygons. Draw the plan at an enlarged scale to expose the lip.
chrome(
    3,
    "01    /    ART/MR-V04",
    "Three trunks, two placement decisions",
    "The two trees beside M05 miss the shelf entirely. The summit trunk on M03 straddles the edge, even with the wider grass cap.",
)
label(L, 137, "M05    /    Tick 1298", 210)
label(273, 137, "M03    /    Tick 672", 210)
plate(L, 148, 215, "portrait", "west", 1298, "trees")
plate(273, 148, 215, "portrait", "summit", 672)
text(L, 640, "Portrait    /    Both views include the signed controls.", 13, "Strong", quiet, 453)
x = 518
text(x, 154, "West of the hedge", 23, "Title", forest)
para(
    x,
    178,
    465,
    "The west edge is at X 8.70. The table measures the gap from each trunk’s closest vertex to solid ground.",
    14.5,
    19,
    2,
)
for col, lab in ((x, "Tree"), (764, "Center X"), (R, "Gap to support")):
    text(col, 226, lab, 12, "Strong", quiet, 140, "left" if col == x else "right")
run = json.loads((root / "runs/desktop-west.json").read_text())
for i, a in enumerate(run["bases"][:2]):
    y = 252 + i * 30
    stroke(x, y - 17, R, y - 17)
    text(x, y, a["anchor"]["name"], 14, "Strong")
    text(764, y, f'{a["anchor"]["x"]:.2f}', 14, "Body", ink, 115, "right")
    text(R, y, f'{a["edge"]-a["east"]:.3f} units', 14, "Strong", rust, 160, "right")
rect(x, 305, 468, 306, straw, 7)
text(x + 18, 337, "Summit footing", 22, "Title", forest)
text(R - 18, 335, "TOP VIEW   /   M03", 11, "Strong", quiet, 144, "right")
ax, ay, s = 642, 453, 725
a = run["bases"][2]
rect(x + 18, 356, 215, 190, cream, 4)
rect(ax - 0.072 * s, 356, 0.072 * s, 190, "#D4E8AF")
rect(ax, 356, 109, 190, "#99BD84")
shape([(ax + (u + 6) * s, ay + (v + 19) * s) for u, v in a["outline"]], "#AC693B")
stroke(ax - 0.072 * s, 356, ax - 0.072 * s, 546, forest, 1.4)
stroke(ax, 356, ax, 546, forest, 1.6)
rect(ax - 3, ay - 3, 6, 6, cream, 3)
for i, (n, lab) in enumerate(
    (
        ("0.112", "past solid ground"),
        ("0.072", "extra grass at the edge"),
        ("0.040", "past the grass"),
    )
):
    y = 381 + i * 61
    text(775, y, n, 24, "Title", rust if i == 2 else forest)
    text(775, y + 17, lab, 13, "Body", ink, 196)
para(
    x + 18,
    573,
    433,
    "The root center sits on X −6. The wider cap hides part of the overhang. The tree stays in place for this review.",
    13.7,
    17,
    2,
)
text(x, 640, "The study adds no support or replacement trees.", 13, "Strong", quiet, 462)
finish()
# Long jump and stopping room.
chrome(
    4,
    "02    /    ART/MR-V08",
    "Timber Trail clears the gap",
    "The launch deck ends at Z 9.90. The stripe is centered at 9.84, just past that edge. The far deck starts at 7.90, two units away.",
)
for x, y, t, lab in (
    (L, 144, 585, "Last step on MP03"),
    (522, 144, 596, "Above the gap"),
    (L, 396, 604, "First contact on MP04"),
    (522, 396, 629, "Stopped on MP04"),
):
    label(x, y - 10, f"Tick {t}    /    {lab}")
    plate(x, y, 464, "landscape", "timber", t)
text(L, 634, "1.835 units left", 15, "Strong", rust)
para(
    178,
    634,
    808,
    "Forward, Shift and jump launch Pip at tick 586. The crest arrives at 606. After Continue and braking, Pip stops at Z 5.055. The clearance includes the 0.32 body radius.",
    14,
    17.5,
    2,
)
finish()

# The visibility test is separate from the boolean camera check.
chrome(
    5,
    "02    /    ART/MR-V08",
    "The landing marker nearly disappears",
    "One tick before a missed jump lands, the camera is under the deck. Compare the bottom of each landscape frame at tick 613.",
)
for x, v, caption in (
    (L, "graybox", "Signed graybox    /    1,322 marker pixels"),
    (522, "held", "Approved Pip with toon A    /    185 marker pixels"),
):
    label(x, 135, caption)
    plate(x, 146, 464, "landscape", "miss", 613, v)
text(L, 397, "When the marker is completely hidden", 23, "Title", forest, 560)
text(R, 394, "BOTH PRESENTATIONS    /    60 HZ", 11, "Strong", quiet, 340, "right")
left, unit = 187, 20.6
for t in (585, 590, 595, 600, 605, 610, 614):
    text(left + (t - 585 + 0.45) * unit, 423, str(t), 11, "Strong", quiet, 38, "center")
for i, (r, name) in enumerate((("timber", "Long jump"), ("miss", "Normal tap"))):
    line_y = 435 + 32 * i
    info = stats["profiles"]["landscape"][r]
    no = info["zeroNative"]
    assert no == info["zeroStudy"]
    text(L, line_y + 15, name, 14, "Strong", forest, 135)
    for j in range(585, 615):
        tone = hair if j > info["contactTick"] else rust if j in no else "#488063"
        rect(left + (j - 585) * unit, line_y, unit - 2, 20, tone, 2)
    text(
        R,
        line_y + 15,
        f"{no[0]}–{no[-1]}    /    {round(len(no)*1000/60)} ms",
        13.5,
        "Strong",
        rust,
        164,
        "right",
    )
for x, swatch, s in (
    (L, "#488063", "Marker visible"),
    (188, rust, "Hidden"),
    (290, hair, "After contact"),
):
    rect(x, 506, 11, 11, swatch, 2)
    text(x + 17, 516, s, 12.5, "Body", quiet)
text(
    R, 516, "All three viewports have the same hidden intervals.", 12.5, "Body", quiet, 506, "right"
)
stroke(L, 534, R, 534)
label(L, 558, "Tick 613    /    Marker pixels outside HUD bounds")
for i, (profile, name) in enumerate(
    (("desktop", "Desktop"), ("portrait", "Portrait"), ("landscape", "Landscape"))
):
    v = stats["profiles"][profile]["miss"]["oneTickBefore"]
    x = L + i * 154
    text(x, 586, name, 13, "Strong", quiet)
    text(x, 614, f"{v[0]:,}  to  {v[1]:,}", 18.5, "Title", rust, 153)
text(L, 640, "Graybox to toon A, within each viewport.", 12.5, "Body", quiet)
label(522, 558, "Why this needs a phone check")
para(
    522,
    582,
    462,
    "The disc falls behind the deck in both views. The study loses no extra full tick, but much less of the disc returns at 613. These counts measure changed pixels in the drawing buffer. They cannot tell us what a player notices.",
    14,
    18,
    4,
)
finish()

# A real contact sheet in portrait, including the actual signed hint over the touch layout.
chrome(
    6,
    "02    /    ART/MR-V08",
    "A safe catch with a tight camera",
    "The two runs match through tick 585. A one-tick tap of forward and jump at 586 falls short and lands on the lower grass at 614.",
)
for i, (t, caption) in enumerate(
    ((609, "Below the lip"), (612, "Camera closes"), (613, "Disc returns"), (614, "Grass contact"))
):
    x = L + i * 247
    label(x, 137, f"{t}    /    {caption}", 224)
    end = plate(x, 148, 207, "portrait", "miss", t)
    row = frames["portrait", "miss", t, "held"]
    text(x, end + 21, f'Eye distance   {float(row["eyeDistance"]):.2f}', 13, "Strong", quiet, 220)
text(L, 646, "Full health  /  No crest", 14.5, "Strong", rust)
para(
    247,
    637,
    736,
    "Pip’s feet leave the frame at 612 and 613. At contact the keyboard hint crosses Pip in this emulated layout. Check the catch and the touch prompts on a physical phone.",
    13.5,
    17,
    2,
)
finish()

# Exact matched crops of the portrait HUD captures.
chrome(
    7,
    "03    /    ART/MR-V01 + V07",
    "Separate post height from coin paint",
    "The camera has settled at tick 305. These identical portrait crops show the first coin above Pip’s pom and the next coin behind the ring.",
)
for i, (v, name) in enumerate(
    (
        ("original", "Original post, flat gold"),
        ("short", "Short post, flat gold"),
        ("rim", "Short post, stamped gold"),
    )
):
    x = L + 321 * i
    label(x, 138, name, 304)
    plate(x, 149, 306, "portrait", "coins", 305, v, crop=(56, 155, 278, 244))
    p = stats["profiles"]["portrait"]["pickup"]["settled"][v]
    n, pct = p["clearOfPipAndPost"], 100 * p["clearOfPipAndPost"] / p["hits"]
    text(x, 442, f"{pct:.1f}%", 24, "Title", forest, 98)
    text(x + 88, 439, f'{n} of {p["hits"]} clear rays', 14, "Strong", ink, 212)
    rect(x, 454, 305, 7, "#D8DDCD", 3)
    rect(x, 454, 305 * pct / 100, 7, "#397656", 3)
    text(
        x,
        484,
        ("0.96" if i == 0 else "0.58") + " units    /    " + str(p["post"]) + " blocked by post",
        13.5,
        "Body",
        quiet,
        305,
    )
stroke(L, 506, R, 506)
for i, (title, copy) in enumerate(
    (
        (
            "Lower the post",
            "The shorter post clears 115 more rays at rest and helps on 40 of 44 approach ticks. The pom still hides 19 rays at rest.",
        ),
        (
            "Review the stamp",
            "The rim and center stamp distinguish the coin from flat gold. The second coin still sits behind the ring on 237 of 478 rays.",
        ),
        (
            "Keep the pickup rules",
            "Pip covers 483 of 485 rays just before collection. All three views collect the first coin at tick 319 and the second at 347.",
        ),
    )
):
    x = L + i * 321
    text(x, 540, title, 20, "Title", forest, 304)
    para(x, 563, 298, copy, 14.5, 19, 4)
text(
    L,
    647,
    "Clear rays reach the first coin past Pip and the post. The ring is measured separately on the second coin.",
    12.8,
    "Body",
    quiet,
    944,
)
finish()

# Handoff and scope.
chrome(
    8,
    "NEXT ACTIONS    /    REVIEW PENDING",
    "What to decide next",
    "These captures preserve the signed game. They provide visual evidence for review and carry no hardware performance result.",
)
rect(L, 132, 373, 506, forest, 9)
star(70, 164, 13, gold, forest)
text(96, 171, "Inside the review", 23, "Title", cream)
for i, (label1, line1) in enumerate(
    (
        ("606 original PNGs", "303 views, each with and without the HUD"),
        ("16,611 states", "Six replays at three viewport sizes"),
        ("26 geometry checks", "13 signed sightlines at two sizes"),
        ("40 reference boards", "247 preproduction files in the source index"),
    )
):
    y = 219 + i * 81
    text(61, y, label1, 24, "Title", gold, 330)
    text(61, y + 20, line1, 14, "Body", cream, 328)
    stroke(61, y + 39, 387, y + 39, "#55806F")
para(
    61,
    547,
    325,
    "Use Review.html to switch views and inspect the camera. Motion.mp4 follows the routes. The reports folder contains the per-tick counts and file digests.",
    14.2,
    19,
    4,
    cream,
)
for i, (head, copy) in enumerate(
    (
        (
            "Review the art choices",
            "Record the M05 omissions and M03 footing separately. Then decide on the 0.58 post and the painted gold. The original frame stays available for comparison.",
        ),
        (
            "Run the hardware trial",
            "Repeat cold and warm A/B runs on the reference desktop and phone in both orientations. Check the missed jump at ticks 609–614 with touch input. Keep A provisional until review.",
        ),
        (
            "Name the Meadow reference",
            "After the material and art decisions, capture the selected treatment on the signed game. D8 needs the owner’s exact filename, digest, revision and date.",
        ),
        (
            "Release work separately",
            "The 57 asset decisions and any scope changes still need review. Keep production models, rigging, animation and live integration on hold until the owner releases a batch.",
        ),
    )
):
    y = 143 + i * 129
    text(441, y + 14, "0" + str(i + 1), 15, "Strong", rust, 36)
    text(480, y + 15, head, 22, "Title", forest, 500)
    para(480, y + 40, 494, copy, 14.6, 18.8, 4)
    if i < 3:
        stroke(441, y + 107, R, y + 107)
finish()
c.save()
pdf = PdfReader(out)
assert len(pdf.pages) == 8 and len(pdf.outline) == 8
assert all("STARSTEP" in page.extract_text() for page in pdf.pages)
print(f"{out.name} / 8 pages / {len(shown)} distinct captures / {out.stat().st_size:,} bytes")
