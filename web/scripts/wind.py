#!/usr/bin/env python3
"""Draw how the wind moves the homepage's picture.

A breeze goes through her hair and her ribbons, and the clouds drift (src/sky/wind.ts). The picture is
bent a little where they are, and this writes the map of how far and which way:

    python3 scripts/wind.py src/sky/figure.webp src/sky/wind.webp [public/images/summer-sky.webp look.jpg]

The places below are traced by hand on the picture as 2000 x 1333: PARTS is what the wind moves, each
part from where it is held to its loose ends, STILL is what it never moves, her head, her hands, her
dress, the town and the gulls, and WISPS are the clouds high up, which drift. A new picture needs new
ones. The last two files, if they are named, show the result: the picture with all of it coloured, and
how the parts go.

The map has two halves side by side, with three numbers from 0 to 255 to each of their pixels:

- left: how far a place goes, across and down (128 is not at all, and FURTHEST pixels of the picture are
  at either end), and whether it goes as quickly as a ribbon, or slowly as hair does;
- right: how far along the wave in its lock it is, as a sine and a cosine, and the clouds: up to 128 how
  freely they billow, and from there on how freely they drift too.
"""

import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

WIDTH, HEIGHT = 2000, 1333
# One pixel of the map for so many of the picture.
STEP = 8
FURTHEST = 16

# Each part: its outline, where it is held, which way it runs from there and which way it swings, how far
# it goes at its loose end and how far from the held one that is, and how long one wave in it is.
PARTS = {
    "hair behind her": dict(
        outline=[
            (1470, 330), (1560, 300), (1640, 350), (1690, 450), (1770, 480), (1775, 590), (1850, 680),
            (1865, 790), (1850, 870), (1800, 910), (1805, 1030), (1720, 1040), (1650, 920),
            (1560, 800), (1480, 690), (1470, 500),
        ],
        held=(1530, 290), runs=(0.36, 0.93), swings=(0.93, -0.36), goes=11, after=640, wave=620,
    ),
    "ribbons": dict(
        outline=[(1596, 296), (1660, 286), (1745, 320), (1735, 455), (1680, 440), (1600, 372)],
        held=(1588, 330), runs=(0.86, 0.5), swings=(0.42, -0.9), goes=9, after=125, wave=230,
        quick=True,
    ),
    "upper tress": dict(
        outline=[(1300, 462), (1180, 440), (1090, 455), (1040, 490), (1040, 575), (1150, 600), (1290, 530)],
        held=(1285, 505), runs=(-1, 0.05), swings=(-0.1, -1), goes=11, after=210, wave=420,
    ),
    "lower tresses": dict(
        outline=[
            (1290, 600), (1170, 580), (1050, 548), (975, 590), (975, 690), (1060, 725), (1085, 790),
            (1130, 850), (1120, 890), (1190, 880), (1215, 800), (1285, 690),
        ],
        held=(1275, 630), runs=(-0.93, 0.36), swings=(-0.36, -0.93), goes=12, after=270, wave=520,
    ),
}  # fmt: skip
# With how far from each the wind is back to its full strength.
STILL = [
    # Her head, down to the ribbon's knot and the hair at her cheek.
    (60, [
        (1300, 200), (1340, 110), (1440, 60), (1560, 75), (1620, 170), (1612, 262), (1570, 300),
        (1500, 330), (1470, 420), (1330, 430), (1330, 300),
    ]),
    # The cape.
    (60, [
        (1330, 400), (1470, 400), (1500, 470), (1560, 590), (1596, 650), (1500, 700), (1300, 640),
        (1235, 598), (1186, 560), (1262, 505), (1300, 470),
    ]),
    # The dress, with her arms and her hands.
    (60, [
        (1300, 600), (1500, 660), (1560, 760), (1640, 862), (1705, 925), (1745, 980), (1790, 1060),
        (1830, 1200), (1840, 1333), (960, 1333), (980, 1120), (1050, 1005), (1130, 985), (1126, 915),
        (1190, 872), (1212, 800), (1186, 762), (1235, 700), (1290, 625),
    ]),
    # The town and its cliff.
    (50, [(1856, 740), (2000, 700), (2000, 960), (1795, 960), (1795, 880), (1835, 838)]),
    # The gulls.
    (50, [(612, 400), (700, 396), (768, 415), (762, 440), (612, 448)]),
]  # fmt: skip
# Well away from the edges of the great clouds, which must not be seen twice.
WISPS = [
    (0, 0), (1250, 0), (1200, 120), (1090, 150), (970, 200), (890, 300), (850, 370), (760, 420),
    (690, 480), (590, 520), (500, 570), (430, 630), (330, 670), (0, 680),
]  # fmt: skip
# Where the sky meets the sea, which stays level.
HORIZON = 957


def drawn(polygon):
    """A polygon as 1 inside and 0 outside, at a quarter of the picture's size."""
    image = Image.new("L", (WIDTH // 4, HEIGHT // 4 + 1))
    ImageDraw.Draw(image).polygon([(x / 4, y / 4) for x, y in polygon], fill=255)
    return np.asarray(image, dtype=float) / 255


def smooth(part):
    part = np.clip(part, 0, 1)
    return part * part * (3 - 2 * part)


def away_from(shape):
    """How many pixels of the picture each place is away from a shape."""
    return ndimage.distance_transform_edt(shape < 0.5) * 4


def main():
    figure_path, map_path, *look = sys.argv[1:]
    down, across = np.mgrid[0 : HEIGHT // 4 + 1, 0 : WIDTH // 4].astype(float) * 4 + 2

    free = np.ones(down.shape)
    for reach, polygon in STILL:
        free *= smooth(away_from(drawn(polygon)) / reach)

    # How far each place goes, whether it goes quickly, and how far along its wave it is: where two
    # parts meet, something between the two.
    goes = np.zeros((2, *down.shape))
    wave = np.zeros((2, *down.shape))
    quick = np.zeros(down.shape)
    most = np.zeros(down.shape)
    both = np.full(down.shape, 1e-6)
    # No two locks swing quite together.
    noise = ndimage.gaussian_filter(np.random.default_rng(5).normal(size=down.shape), 26)
    noise *= 0.55 / noise.std()
    for part in PARTS.values():
        (x, y), way = part["held"], np.array(part["runs"]) / np.hypot(*part["runs"])
        along = (across - x) * way[0] + (down - y) * way[1]
        here = ndimage.gaussian_filter(drawn(part["outline"]), 6) * free
        far = smooth(along / part["after"]) * here * part["goes"]
        phase = along / part["wave"] * 2 * np.pi + noise
        goes += far * np.array(part["swings"])[:, None, None]
        # A trace of its own wave is all round it, so that nothing jumps at its edge.
        wave += (far + 1e-4 * here) * np.array([np.sin(phase), np.cos(phase)])
        quick += far * part.get("quick", False)
        both += far
        most = np.maximum(most, far)
    goes *= most / both
    # Beside the horizon they only swing along it.
    goes[1] *= smooth(np.abs(down - HORIZON) / 90)
    wave /= np.maximum(np.hypot(*wave), 1e-6)
    quick = ndimage.gaussian_filter(quick / both, 4)

    # The clouds move where there is nothing but sky: not at the picture's edges, not at the horizon nor
    # at the town, and less and less towards her.
    with Image.open(figure_path) as image:
        figure = image.getchannel("A").resize((WIDTH // 4, HEIGHT // 4 + 1), Image.LANCZOS)
    solid = np.asarray(figure, dtype=float) < 200
    for _, polygon in [*STILL, *((0, part["outline"]) for part in PARTS.values())]:
        solid = solid | (drawn(polygon) > 0.5)
    clouds = smooth((away_from(solid.astype(float)) - 4) / 110)
    clouds *= smooth(across / 160) * smooth((WIDTH - across) / 160) * smooth((down - 40) / 170)
    clouds *= smooth((890 - down) / 200)
    clouds = ndimage.gaussian_filter(clouds, 5)
    clouds *= 0.5 + 0.5 * ndimage.gaussian_filter(drawn(WISPS), 9)

    halves = [
        [goes[0] / FURTHEST * 127 + 128, goes[1] / FURTHEST * 127 + 128, quick * 255],
        [wave[0] * 127 + 128, wave[1] * 127 + 128, clouds * 255],
    ]
    size = WIDTH // STEP, round(HEIGHT / STEP)
    small = lambda layer: np.asarray(
        Image.fromarray(layer.astype(np.float32)).resize(size, Image.BOX)
    )
    wind = np.concatenate([np.stack([small(layer) for layer in half], axis=2) for half in halves], axis=1)
    wind = np.clip(np.round(wind), 0, 255).astype(np.uint8)
    Image.fromarray(wind).save(map_path, lossless=True, quality=100, method=6, exact=True)

    if look:
        picture = Image.open(look[0]).convert("RGB").resize((WIDTH, HEIGHT), Image.LANCZOS)
        shade = np.asarray(picture, dtype=float)
        for layer, colour, by in [
            (most / FURTHEST, (255, 60, 140), 0.7),
            (clouds, (20, 200, 120), 0.45),
            (1 - free, (90, 60, 220), 0.3),
        ]:
            big = Image.fromarray(layer.astype(np.float32)).resize((WIDTH, HEIGHT), Image.BILINEAR)
            part = np.asarray(big)[..., None] * by
            shade = shade * (1 - part) + np.array(colour) * part
        picture = Image.fromarray(np.clip(shade, 0, 255).astype(np.uint8))
        draw = ImageDraw.Draw(picture)
        for y in range(6, len(down), 9):
            for x in range(6, len(down[0]), 9):
                dx, dy = goes[:, y, x] * wave[1, y, x] * 3
                if most[y, x] > 0.8:
                    at = x * 4 + 2, y * 4 + 2
                    draw.line([at, (at[0] + dx, at[1] + dy)], fill=(255, 0, 90), width=3)
        picture.save(look[1], quality=90)


if __name__ == "__main__":
    main()
