"""Six-second cutout performance of the Fernway folder transfer.

frame_at(seconds) returns an RGB PIL image at 1280 by 720. The rig is traced in
the original 1672 by 941 painting's coordinates; the exported layers can also
be opened in an OpenRaster editor. The clean plate was inpainted from scene 3.
"""

from __future__ import annotations

import io
import math
import subprocess
import tempfile
import zipfile
from dataclasses import dataclass
from functools import lru_cache
from itertools import pairwise
from pathlib import Path
from xml.etree import ElementTree

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1280, 720
SIZE = (1672, 941)
DURATION, FPS = 6, 24
RGBA = tuple[int, int, int, int]
Point = tuple[float, float]
__all__ = ["frame_at"]

# Silhouettes are deliberately split at the cuff and knuckles. The two hand
# layers overlap the folder in front of the sleeve and the desk contact shadow.
SENDER_HEAD = """
  680,391 651,377 608,366 562,358 532,347 517,326 512,306 502,288 499,271
  505,249 522,233 524,209 537,189 550,168 564,146 594,121 626,103 663,94
  700,89 732,94 758,104 778,125 794,140 816,154 830,178 833,193 848,214
  848,238 839,251 820,261 813,277 815,294 820,311 817,319 804,323 799,339
  795,352 778,369 765,376 747,375 719,365 709,396
"""
STEWARD_HEAD = """
  1306,284 1307,257 1303,238 1311,215 1316,181 1334,155 1355,137
  1381,127 1410,123 1438,136 1456,154 1468,179 1472,206 1462,235
  1462,250 1466,258 1459,276 1446,288 1436,311 1422,334 1410,350
  1398,369 1390,379 1363,365 1344,346 1324,335 1312,316
"""
SENDER_ARM = """
  668,467 697,421 722,405 748,409 763,425 777,454 794,484 807,504
  824,502 839,511 850,529 873,538 888,547 894,565 927,571 954,578
  978,579 1000,585 1019,587 1041,595 1059,599 1078,607 1094,622
  1103,633 1110,646 1120,663 1125,672 1120,678 1111,676 1100,664
  1095,656 1101,673 1101,680 1094,683 1087,680 1077,668 1074,661
  1080,676 1077,682 1070,684 1058,672 1049,661 1054,671 1050,673
  1038,670 1025,661 1006,650 997,637 980,633 954,639 926,643
  895,647 871,648 852,649 835,663 822,669 803,665 787,657 767,656
  741,642 719,637 690,639 673,626 665,590 662,548
"""
SENDER_HAND = """
  1004,582 1024,585 1046,593 1060,599 1080,606 1095,621 1106,637
  1126,668 1128,681 1091,688 1058,687 1034,674 1010,654 991,638 982,627
"""
STEWARD_ARM = """
  1231,300 1213,306 1192,319 1175,337 1167,357 1157,378 1153,401
  1151,426 1149,449 1146,472 1149,487 1153,514 1164,535 1177,551
  1195,564 1207,569 1203,578 1199,591 1220,590 1232,584 1235,595
  1247,602 1259,599 1267,589 1278,585 1297,589 1302,580 1299,555
  1294,534 1296,515 1288,487 1282,460 1273,438 1265,411 1264,383
  1267,353 1257,330
"""
STEWARD_HAND = """
  1220,498 1230,493 1255,489 1274,494 1282,508 1294,529 1300,555
  1303,580 1296,593 1276,587 1264,603 1246,606 1232,599 1229,588
  1204,595 1197,592 1200,578 1208,561 1217,545 1210,533
"""
PENCIL_ARM = """
  1668,443 1672,554 1628,556 1612,556 1604,549 1578,553 1550,557
  1525,557 1516,555 1497,556 1485,555 1473,551 1469,554 1456,554
  1449,551 1443,551 1438,546 1437,538 1431,535 1422,556 1417,566
  1415,564 1420,547 1426,536 1423,530 1425,521 1432,510 1428,505
  1427,499 1431,492 1443,486 1455,484 1480,435 1486,427 1493,426
  1497,431 1489,449 1474,479 1489,473 1502,474 1518,490 1531,495
  1550,491 1570,485 1590,477 1613,459 1639,449
"""
PENCIL_HAND = """
  1411,571 1414,553 1423,537 1422,520 1424,490 1448,480 1477,430
  1491,422 1503,430 1478,478 1504,471 1528,485 1548,501 1552,524
  1544,552 1520,561 1467,559 1433,553 1420,570
"""
FOLDER_OUTLINE = "1041,632 1248,575 1290,577 1469,620 1475,625 1470,631 1473,640 1220,707 1208,706 1036,656"


def mask(points: str) -> Image.Image:
    """Rasterize one native-coordinate silhouette with a subpixel soft edge."""
    pairs = [tuple(map(int, pair.split(","))) for pair in points.split()]
    layer = Image.new("L", SIZE)
    ImageDraw.Draw(layer).polygon(pairs, fill=255)
    return layer.filter(ImageFilter.GaussianBlur(0.68))


def env(start: float, end: float, t: float) -> float:
    """Return an eased movement across a specified interval."""
    x = max(0.0, min(1.0, (t - start) / (end - start)))
    return x * x * (3.0 - 2.0 * x)


@dataclass
class Layer:
    """A local painted image and its registration in the original painting."""

    pixels: Image.Image
    origin: tuple[int, int]

    @classmethod
    def cut(cls, painting: Image.Image, silhouette: Image.Image) -> Layer:
        """Cut out the minimal image that preserves all antialiased ink."""
        box = silhouette.getbbox()
        if box is None:
            raise ValueError("Empty painted layer")
        pixels = painting.crop(box).convert("RGBA")
        pixels.putalpha(silhouette.crop(box))
        return cls(pixels, box[:2])

    def paste(self, canvas: Image.Image) -> None:
        """Paint a layer at its unmodified registration."""
        canvas.paste(self.pixels, self.origin, self.pixels)

    def rigid(
        self, canvas: Image.Image, pivot: Point, degrees: float, dx: float, dy: float
    ) -> None:
        """Rotate about a registered pivot and translate without changing its silhouette."""
        sx, sy = self.origin
        margin = 24
        work = Image.new(
            "RGBA", (self.pixels.width + 2 * margin, self.pixels.height + 2 * margin)
        )
        work.paste(self.pixels, (margin, margin))
        rotated = work.rotate(
            degrees,
            Image.Resampling.BICUBIC,
            center=(pivot[0] - sx + margin, pivot[1] - sy + margin),
        )
        canvas.paste(
            rotated, (round(sx + dx) - margin, round(sy + dy) - margin), rotated
        )


class Skin:
    """A shared inverse thin-plate spline for adjoining sleeve, wrist and finger layers."""

    def __init__(self, rest: list[Point], motion: list[Point]) -> None:
        rest_xy = np.asarray(rest, dtype=float) / 256
        self.controls = rest_xy + np.asarray(motion, dtype=float) / 256
        polynomial = np.column_stack((np.ones(len(rest)), self.controls))
        system = np.block(
            [
                [self.kernel(self.controls, self.controls), polynomial],
                [polynomial.T, np.zeros((3, 3))],
            ]
        )
        self.weights = np.linalg.solve(
            system, np.vstack((rest_xy - self.controls, np.zeros((3, 2))))
        )

    @staticmethod
    def kernel(query: np.ndarray, points: np.ndarray) -> np.ndarray:
        """Compute the bending energy kernel in normalized image coordinates."""
        radius = np.sum((query[:, None, :] - points[None, :, :]) ** 2, axis=2)
        return radius * np.log(np.maximum(radius, 1e-16))

    def inverse(self, points: np.ndarray) -> np.ndarray:
        """Map a screen grid to the original painted pose."""
        query = points / 256
        basis = np.column_stack(
            (self.kernel(query, self.controls), np.ones(len(query)), query)
        )
        return points + basis @ self.weights * 256

    def paint(
        self,
        canvas: Image.Image,
        layer: Layer,
        bounds: tuple[int, int, int, int],
        shadow: bool = False,
    ) -> None:
        """Warp only the local layer through aligned bilinear mesh cells."""
        xs, ys, boxes, index = mesh_grid(bounds)
        original = self.inverse(np.column_stack((xs, ys))) - layer.origin
        quads = original[index].reshape(-1, 8).tolist()
        patch = layer.pixels.transform(
            (bounds[2] - bounds[0], bounds[3] - bounds[1]),
            Image.Transform.MESH,
            list(zip(boxes, quads)),
            Image.Resampling.BICUBIC,
        )
        if shadow:
            bounced = Image.new("RGBA", patch.size, (48, 34, 43))
            matte = (
                patch.getchannel("A")
                .filter(ImageFilter.GaussianBlur(4))
                .point(lambda a: a * 0.27)
            )
            bounced.putalpha(matte)
            canvas.paste(bounced, (bounds[0] + 3, bounds[1] + 7), bounced)
        canvas.paste(patch, bounds[:2], patch)


@lru_cache(maxsize=12)
def mesh_grid(bounds: tuple[int, int, int, int]) -> tuple:
    """Cache the shared target grid for a sleeve or hand."""
    x0, y0, x1, y1 = bounds
    x = np.unique(np.append(np.arange(0, x1 - x0, 10), x1 - x0))
    y = np.unique(np.append(np.arange(0, y1 - y0, 10), y1 - y0))
    xx, yy = np.meshgrid(x + x0, y + y0)
    points = np.arange(xx.size).reshape(xx.shape)
    index = np.stack(
        (points[:-1, :-1], points[1:, :-1], points[1:, 1:], points[:-1, 1:]), axis=-1
    )
    boxes = [
        (int(a), int(b), int(c), int(d)) for b, d in pairwise(y) for a, c in pairwise(x)
    ]
    return xx.ravel(), yy.ravel(), boxes, index


def planar(canvas: Image.Image, paper: Image.Image, corners: list[Point]) -> None:
    """Project the open file and its registration marks onto the tabletop."""
    x0, y0 = np.floor(np.min(corners, axis=0)).astype(int)
    x1, y1 = np.ceil(np.max(corners, axis=0)).astype(int) + 1
    width, height = paper.size
    surface = [(0, 0), (width, 0), (width, height), (0, height)]
    rows, rhs = [], []
    for (u, v), (x, y) in zip(surface, corners):
        x, y = x - x0, y - y0
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        rhs += [u, v]
    coeff = np.linalg.solve(np.asarray(rows), rhs)
    piece = paper.transform(
        (x1 - x0, y1 - y0), Image.Transform.PERSPECTIVE, coeff, Image.Resampling.BICUBIC
    )
    canvas.paste(piece, (int(x0), int(y0)), piece)


def form_font(size: int) -> ImageFont.FreeTypeFont:
    """Use the stationer's condensed label face available on macOS or Linux."""
    for path in (
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "DejaVuSans-Bold.ttf",
    ):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


@dataclass
class Art:
    """Registered painting layers shared by all frames."""

    stage: Image.Image
    plate: Image.Image
    stationary: dict[str, Layer]
    parts: dict[str, Layer]
    cover: Image.Image
    insert: Image.Image


@lru_cache(maxsize=1)
def art() -> Art:
    """Separate the source painting at the arm seams and reconstruct hidden paper."""
    painting = Image.open(HERE / "art/scene-3.png").convert("RGB")
    plate = Image.open(HERE / "art/handoff-clean.webp").convert("RGB")
    if plate.size != SIZE or painting.size != SIZE:
        raise ValueError(
            "The handoff rig requires the registered native scene-3 and clean plate"
        )
    silhouettes = {
        key: mask(path)
        for key, path in {
            "Associate head": SENDER_HEAD,
            "Associate arm": SENDER_ARM,
            "Associate fingers": SENDER_HAND,
            "Steward head": STEWARD_HEAD,
            "Steward arm": STEWARD_ARM,
            "Steward fingers": STEWARD_HAND,
            "Steward writing arm": PENCIL_ARM,
            "Pencil and writing hand": PENCIL_HAND,
        }.items()
    }
    for arm, fingers in [
        ("Associate arm", "Associate fingers"),
        ("Steward arm", "Steward fingers"),
        ("Steward writing arm", "Pencil and writing hand"),
    ]:
        cut = ImageChops.multiply(silhouettes[arm], silhouettes[fingers])
        # One-pixel overlap keeps antialiased joint edges opaque.
        silhouettes[arm] = ImageChops.subtract(
            silhouettes[arm], cut.filter(ImageFilter.MinFilter(3))
        )
        silhouettes[fingers] = cut
    # The reference has a long cast shadow underneath her outstretched arm.
    # Clean it along with the folder before painting shadows from the new pose.
    moving = ImageChops.lighter(
        mask(FOLDER_OUTLINE),
        mask(
            "856,700 942,673 1006,652 1062,649 1115,663 1154,684 1089,698 958,706 870,719"
        ),
    )
    for silhouette in silhouettes.values():
        moving = ImageChops.lighter(moving, silhouette)
    remove = moving.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    stage = Image.composite(plate, painting, remove)
    # Leave painted overlap behind the roots of the jointed cutouts. The source
    # contains the jacket/collar here; a clean plate alone would expose cabinet
    # or wall through the moving neck and the interior of each upper sleeve.
    seam_areas = [
        "510,375 554,353 600,346 652,349 700,365 719,388 713,421 625,424 530,414",
        "626,468 683,406 726,396 758,405 754,450 717,504 719,644 667,646 651,599",
        "1308,287 1333,296 1367,321 1405,324 1444,290 1456,308 1437,379 1382,403 1312,367",
        "1145,409 1158,346 1213,303 1260,282 1309,292 1306,448 1276,469 1254,445 1212,426",
        "1551,476 1593,451 1634,429 1672,426 1672,509 1659,516 1612,507 1560,500",
    ]
    for area in seam_areas:
        underlap = mask(area).filter(ImageFilter.GaussianBlur(1.8))
        stage.paste(painting, (0, 0), underlap)
    parts = {name: Layer.cut(painting, matte) for name, matte in silhouettes.items()}

    # At every stationary garment seam retain source texture behind the deforming
    # cutout; the invisible far edge stays in the unarticulated shoulder.
    left = mask(
        "386,565 387,510 408,457 441,412 488,389 523,374 539,353 619,349 697,375 752,405 774,435 764,583 721,709 705,804 805,821 857,935 637,941 610,785 577,659 527,618 459,588"
    )
    right = mask(
        "1134,535 1148,409 1169,357 1201,316 1260,291 1305,273 1321,265 1435,269 1496,283 1535,306 1574,344 1594,390 1621,424 1663,469 1672,521 1672,554 1501,554 1423,547 1352,552 1202,572"
    )
    stationary = {}
    for name, matte in [("Associate torso", left), ("Steward torso", right)]:
        matte = ImageChops.subtract(matte, remove)
        stationary[name] = Layer.cut(painting, matte)

    coords = (1064, 632, 1214, 685, 1466, 622, 1287, 577)
    face = painting.transform(
        (640, 356), Image.Transform.QUAD, coords, Image.Resampling.BICUBIC
    )
    missing = moving.point(lambda a: 0)
    for name in ("Associate fingers", "Steward fingers"):
        missing = ImageChops.lighter(missing, silhouettes[name])
    missing = missing.filter(ImageFilter.MaxFilter(13)).transform(
        face.size, Image.Transform.QUAD, coords
    )
    repair = face.crop((247, 96, 419, 246)).resize(face.size, Image.Resampling.BICUBIC)
    cover = Image.composite(repair, face, missing).convert("RGBA")
    # The front sheet travels with the folder. Its type is rendered once in
    # document space, then projected onto the same four corners as the paint.
    insert = Image.new("RGBA", face.size, (239, 219, 173, 255))
    grain = np.array(repair.convert("L").resize(face.size), dtype=float)
    values = (grain - np.median(grain)) * 0.20
    paper = np.clip(
        np.array(insert, dtype=float)[:, :, :3] + values[:, :, None], 0, 255
    ).astype("uint8")
    insert = Image.fromarray(paper).convert("RGBA")
    draw = ImageDraw.Draw(insert)
    draw.text((30, 28), "STEWARDSHIP", fill="#6e5140", font=form_font(23))
    draw.line((30, 67, 606, 67), fill="#947355", width=3)
    draw.text((28, 83), "FW-10129", fill="#253738", font=form_font(68))
    draw.text((28, 171), "G-51979", fill="#263b3e", font=form_font(68))
    draw.line((30, 279, 586, 279), fill="#ba9d74", width=2)
    return Art(stage, plate, stationary, parts, cover, insert)


# More than one control on each cuff keeps its painted width. Palm, thumb and
# fingertip tips have their own keyed arcs once the two grips separate.
SENDER_JOINTS = [
    (673, 487),
    (696, 425),
    (733, 415),
    (681, 614),
    (736, 627),
    (796, 513),
    (812, 639),
    (886, 559),
    (865, 639),
    (991, 592),
    (990, 627),
    (1041, 604),
    (1030, 648),
    (1075, 646),
    (1095, 674),
    (1118, 671),
]
RECEIVER_JOINTS = [
    (1226, 313),
    (1250, 342),
    (1174, 351),
    (1162, 410),
    (1261, 406),
    (1155, 488),
    (1273, 471),
    (1191, 548),
    (1264, 502),
    (1224, 526),
    (1284, 543),
    (1243, 565),
    (1204, 586),
    (1247, 595),
    (1291, 581),
]
WRITING_JOINTS = [
    (1668, 451),
    (1668, 550),
    (1616, 465),
    (1612, 551),
    (1582, 493),
    (1576, 548),
    (1532, 499),
    (1538, 548),
    (1478, 493),
    (1468, 539),
    (1421, 562),
    (1490, 433),
]


def push_pose(t: float) -> Point:
    """The folder stays attached to the giver, dwells in the shared pose, then follows the steward."""
    slide = 0.12 * env(0.32, 1.18, t) + 0.88 * env(1.10, 2.8, t)
    pull = env(3.64, 5.28, t)
    return -123 * (1 - slide) + 52 * pull, 28 * (1 - slide) - 14 * pull


def swing(p: Point, center: Point, degrees: float) -> Point:
    """Rotate one registered joint, returning the change in position."""
    angle = math.radians(degrees)
    x, y = p[0] - center[0], p[1] - center[1]
    return x * (math.cos(angle) - 1) - y * math.sin(angle), x * math.sin(angle) + y * (
        math.cos(angle) - 1
    )


def sender_skin(t: float) -> Skin:
    """Drive shoulder, sleeve, wrist and finger peel from the folder's grip."""
    fx, fy = push_pose(min(t, 3.64))
    release = env(3.62, 5.45, t)
    x = fx - 136 * release
    y = fy + 29 * release - 31 * math.sin(release * math.pi)
    lead = math.sin(math.pi * env(0.25, 2.45, t))
    motion = []
    for p in SENDER_JOINTS:
        # The root of the short sleeve stays against the body while the elbow
        # bends down to gather the folder and extends before the wrist arrives.
        q = env(732, 1031, p[0])
        elbow = max(0, 1 - abs(p[0] - 828) / 110)
        px = x * q + elbow * lead * 10
        py = y * q + elbow * (1 - env(0.45, 2.6, t) + release) * 20 - elbow * lead * 6
        if p[0] > 1000:
            dex, dey = swing(p, (1005, 619), 17 * release)
            px += dex
            py += dey
            # Her index releases first; the following fingertips lift in turn.
            if p[1] > 640:
                peel = env(
                    3.38 + (1118 - p[0]) * 0.006, 3.94 + (1118 - p[0]) * 0.006, t
                )
                py -= 11 * peel
        motion.append((px, py))
    return Skin(SENDER_JOINTS, motion)


def receiver_skin(t: float) -> Skin:
    """Keep the recipient's thumb clear until contact and grip before the giver releases."""
    reach = env(1.10, 2.86, t)
    grip = env(2.72, 3.4, t)
    pull = env(3.64, 5.28, t)
    dx, dy = 37 * (1 - reach) + 52 * pull, -47 * (1 - reach) - 14 * pull
    motion = []
    for p in RECEIVER_JOINTS:
        q = env(400, 560, p[1])
        px, py = dx * q, dy * q
        if p[1] > 555:
            px += (p[0] - 1246) * (0.12 * (1 - grip))
            py += (-9 * (1 - grip)) + (4 * grip if p[1] >= 593 else 0)
        motion.append((px, py))
    return Skin(RECEIVER_JOINTS, motion)


def writing_skin(t: float) -> Skin:
    """Pause an actual pencil stroke, lift it, and set it on the transferred record."""
    notice = 1 - env(0.24, 0.72, t)
    read = env(4.27, 5.65, t)
    raised = math.sin(math.pi * read)
    motion = []
    for p in WRITING_JOINTS:
        q = 1 - env(1500, 1660, p[0])
        px, py = (
            -60 * read * q + 3 * math.sin(t * 15) * notice * q,
            49 * read * q - 18 * raised * q,
        )
        rx, ry = swing(p, (1524, 521), (-7 * raised + 4 * read) * q)
        motion.append((px + rx, py + ry))
    return Skin(WRITING_JOINTS, motion)


def shifted(points: list[Point], dx: float, dy: float) -> list[Point]:
    """Translate a group of points while retaining paper perspective."""
    return [(x + dx, y + dy) for x, y in points]


def lerp(a: Point, b: Point, frac: float) -> Point:
    """Interpolate a point on the surface of the folder."""
    return (a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac)


def folder(canvas: Image.Image, materials: Art, t: float) -> None:
    """Slide the painted folder and its shadow, then lift its cover to reveal the record."""
    x, y = push_pose(t)
    q = shifted([(1052, 634), (1283, 575), (1471, 621), (1214, 690)], x, y)
    alpha = Image.new("L", (500, 190))
    local = [(a - int(q[0][0]) + 12, b - int(q[1][1]) + 16) for a, b in q]
    ImageDraw.Draw(alpha).polygon(shifted(local, 3, 12), fill=190)
    shadow = Image.new("RGBA", alpha.size, (42, 35, 34, 255))
    shadow.putalpha(alpha.filter(ImageFilter.GaussianBlur(4)))
    canvas.paste(shadow, (int(q[0][0]) - 12, int(q[1][1]) - 16), shadow)
    d = ImageDraw.Draw(canvas)
    d.polygon(shifted(q, 0, 11), fill="#3d3240")
    d.polygon(shifted(q, 0, 8), fill="#a64b2a")
    d.polygon(shifted(q, 0, 5), fill="#e5cca5")
    d.polygon(shifted(q, 0, 2), fill="#735044")
    planar(canvas, materials.insert, q)
    # The contacted far seam is the hinge. The leaf lifts as the hand leaves,
    # so the cream sheet progressively becomes visible under the steward's pencil.
    opened = env(4.10, 5.75, t)
    projected = 1 - 1.09 * opened
    lift = 60 * opened
    a, b, c, e = q
    front_right = lerp(b, c, projected)
    front_left = lerp(a, e, projected)
    lid = [
        a,
        b,
        (front_right[0], front_right[1] - lift),
        (front_left[0], front_left[1] - lift),
    ]
    # Physical covers pass edge-on, where a projective inversion is singular.
    area = (
        abs(
            sum(
                lid[i][0] * lid[(i + 1) % 4][1] - lid[(i + 1) % 4][0] * lid[i][1]
                for i in range(4)
            )
        )
        / 2
    )
    if area > 340:
        planar(canvas, materials.cover, lid)
    d = ImageDraw.Draw(canvas)
    d.line([lid[2], lid[3]], fill="#793a2e", width=3)


def frame_at(seconds: float) -> Image.Image:
    """Return a deterministic 1280 x 720 RGB frame from the six-second action."""
    t = max(0.0, min(DURATION, float(seconds)))
    stock = art()
    canvas = stock.stage.copy()
    parts = stock.parts
    look = env(0.04, 0.80, t) - env(1.3, 2.85, t)
    settle = env(4.05, 5.5, t)
    parts["Associate head"].rigid(
        canvas, (689, 373), 3.7 * look - 0.9 * settle, 1.7 * look, -1.6 * look
    )
    parts["Steward head"].rigid(
        canvas,
        (1386, 345),
        -3.3 * (1 - env(1.04, 2.55, t)) + 4.3 * settle,
        -3 * settle,
        4 * settle,
    )
    sender, recipient, writer = sender_skin(t), receiver_skin(t), writing_skin(t)
    sender.paint(canvas, parts["Associate arm"], (610, 371, 1088, 716))
    recipient.paint(canvas, parts["Steward arm"], (1122, 282, 1390, 645))
    writer.paint(canvas, parts["Steward writing arm"], (1470, 408, 1672, 630))
    folder(canvas, stock, t)
    sender.paint(canvas, parts["Associate fingers"], (820, 510, 1146, 742), shadow=True)
    recipient.paint(
        canvas, parts["Steward fingers"], (1153, 425, 1405, 645), shadow=True
    )
    writer.paint(
        canvas, parts["Pencil and writing hand"], (1322, 392, 1600, 638), shadow=True
    )
    return canvas.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


def png_bytes(image: Image.Image) -> bytes:
    """Serialize one OpenRaster layer without any additional visual transform."""
    output = io.BytesIO()
    image.save(output, format="PNG", compress_level=4)
    return output.getvalue()


def layered_master(path: Path) -> None:
    """Package registered cutouts for the editor; animation keys live in this script."""
    stock = art()
    layers: list[tuple[str, Layer]] = []
    back = stock.stage.copy()
    for item in stock.stationary.values():
        matte = item.pixels.getchannel("A")
        x, y = item.origin
        repaired = stock.plate.crop((x, y, x + matte.width, y + matte.height))
        back.paste(repaired, item.origin, matte)
    layers += [("Repaired office", Layer(back, (0, 0))), *stock.stationary.items()]
    for name in (
        "Associate head",
        "Steward head",
        "Associate arm",
        "Steward arm",
        "Steward writing arm",
    ):
        layers.append((name, stock.parts[name]))
    leaf = Image.new("RGBA", SIZE)
    folder(leaf, stock, 3)
    box = leaf.getbbox()
    layers.append(("Orange folder and shadow", Layer(leaf.crop(box), box[:2])))
    layers += [
        (name, stock.parts[name])
        for name in ("Associate fingers", "Steward fingers", "Pencil and writing hand")
    ]
    root = ElementTree.Element(
        "image", w=str(SIZE[0]), h=str(SIZE[1]), version="0.0.3", name="Fernway handoff"
    )
    stack = ElementTree.SubElement(root, "stack")
    with zipfile.ZipFile(path, "w") as bundle:
        bundle.writestr("mimetype", "image/openraster")
        for n, (name, layer) in enumerate(reversed(layers)):
            filename = f"data/layer{n:02}.png"
            ElementTree.SubElement(
                stack,
                "layer",
                name=name,
                src=filename,
                x=str(layer.origin[0]),
                y=str(layer.origin[1]),
            )
            bundle.writestr(filename, png_bytes(layer.pixels))
        bundle.writestr(
            "stack.xml",
            ElementTree.tostring(root, encoding="utf-8", xml_declaration=True),
        )


def contact_sheet(path: Path) -> None:
    """Lay out six frames with contact details and an exact scrub timestamp."""
    ticks = [
        (0.0, "Her grip"),
        (1.2, "She reaches"),
        (2.6, "First contact"),
        (3.4, "Both hands hold"),
        (4.25, "She releases"),
        (5.958, "He opens the file"),
    ]
    sheet = Image.new("RGB", (1456, 756), "#f5eedc")
    draw = ImageDraw.Draw(sheet)
    draw.text((20, 13), "The stewardship handoff", font=form_font(31), fill="#203831")
    draw.text(
        (20, 54),
        "Six seconds  /  24 frames per second  /  silent animation proof",
        font=form_font(18),
        fill="#4d5b50",
    )
    for i, (seconds, label) in enumerate(ticks):
        x, y = 20 + (i % 3) * 478, 92 + (i // 3) * 328
        frame = frame_at(seconds)
        sheet.paste(frame.resize((460, 259), Image.Resampling.LANCZOS), (x, y))
        draw.text(
            (x, y + 267),
            f"{seconds:0.2f} s   {label}",
            font=form_font(20),
            fill="#243932",
        )
    sheet.save(path, quality=91, subsampling=0)


def export() -> None:
    """Encode the silent proof and publish each finished artifact atomically."""
    with tempfile.TemporaryDirectory(dir=HERE) as temp:
        output = Path(temp)
        movie = output / "handoff-loop.mp4"
        args = [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-f",
            "rawvideo",
            "-pixel_format",
            "rgb24",
            "-video_size",
            f"{WIDTH}x{HEIGHT}",
            "-framerate",
            str(FPS),
            "-i",
            "pipe:0",
            "-an",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "18",
            "-preset",
            "fast",
            "-movflags",
            "+faststart",
            str(movie),
        ]
        with subprocess.Popen(args, stdin=subprocess.PIPE) as codec:
            if codec.stdin is None:
                raise RuntimeError("FFmpeg did not open the frame input")
            for i in range(FPS * DURATION):
                codec.stdin.write(frame_at(i / FPS).tobytes())
            codec.stdin.close()
            if codec.wait():
                raise RuntimeError("FFmpeg could not encode the silent handoff")
        contact_sheet(output / "handoff-contact.jpg")
        layered_master(output / "handoff-layers.ora")
        for file in output.iterdir():
            file.replace(HERE / file.name)


if __name__ == "__main__":
    export()
