#!/usr/bin/env python3
"""Paint the sea that every page ends at, out of the sea in the homepage's picture.

She stands in front of most of it there. What is free of her is a stretch to her left, with the sun
on the water, and the town at the right edge. This lays the stretch down three times, to the right
of the sun as it is, to the left of it turned round and larger, and once more at the far left, and
puts the town at its end. The pieces overlap, and are cut along the way where they differ least, so
that no seam is seen; islands that would show twice are taken out. Then it paints the same sea by
night: the moon on the water, and light in the windows that are lit in town.svg.

    python3 scripts/sea.py public/images/summer-sky.webp src/sky

It writes sea.webp and sea-night.webp to that folder, and of each a part round the light on the
water, for phones (-small). Where things are in them is written in src/sky/shore.css. Requires
Pillow, numpy and scipy (python3 -m pip install pillow numpy scipy).
"""

import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

# Every place and size below is that on a picture 1536 wide. The one that is read is SCALE times as
# large, and the sea with it.
PICTURE = 2000, 1333
SCALE = PICTURE[0] / 1536


def px(*sizes):
    sizes = [round(size * SCALE) for size in sizes]
    return sizes if len(sizes) > 1 else sizes[0]


WIDTH, SMALL_WIDTH = px(1800, 1000)
QUALITY = 64
# The rows of the picture that are used, and the one where the sky meets the sea.
TOP, BOTTOM, HORIZON = px(440, 1022, 737)
HEIGHT, SHORELINE = BOTTOM - TOP, HORIZON - TOP
# To the right of this column she begins, and from the next on there is only the town.
HER, TOWN = px(744, 1398)
# How much larger the part to the left of the sun is, and how much of it next to the sun is left out:
# little of the light on the water, and more of the waves below. Without that the sea would mirror.
LARGER = 1.26
LIGHT_LEAVES, WAVES_LEAVE = px(104, 270)
# The calm water between the two, in rows of the picture.
CALM = px(832, 862)
# Farther left the waves come from this far aside, and from a little lower, so that they do not mirror
# those they meet.
ASIDE, LOWER = px(200, 20)
# The slope of the town's headland, part of which her hair covers.
SLOPE = [
    (1406, 639), (1401, 645), (1400, 652), (1398, 661), (1393, 667), (1390, 676), (1385, 687),
    (1383, 697), (1379, 706), (1378, 718), (1374, 727), (1372, 738), (1430, 738), (1430, 632),
]  # fmt: skip
# The column of the wide picture that the light on the water is round.
LIGHT = px(1048)

rng = np.random.default_rng(7)


def sample(picture, columns, rows):
    channels = [
        ndimage.map_coordinates(picture[..., c], [rows, columns], order=3, mode="nearest")
        for c in range(3)
    ]
    return np.stack(channels, -1).clip(0, 255)


def without_island(picture, left, right, top, land_after=False):
    """Fill the haze over the horizon from both of its sides, where an island was."""
    picture = picture.copy()
    near, soft = px(14, 8)
    beside = [
        picture[top:HORIZON, a:b].mean(axis=1) for a, b in ((left - near, left), (right, right + near))
    ]
    before, after = (ndimage.gaussian_filter1d(side, SCALE, axis=0)[:, None] for side in beside)
    if land_after:
        after = before
    way = np.linspace(0, 1, right - left)[None, :, None]
    way = way * way * (3 - 2 * way)
    size = (HORIZON - top, right - left)
    haze = before * (1 - way) + after * way
    haze += ndimage.gaussian_filter(rng.normal(0, 14 * SCALE, size), px(1.2, 9))[..., None]
    cover = np.ones(size)
    cover[:soft] *= np.linspace(0, 1, soft)[:, None]
    cover[:, :soft] *= np.linspace(0, 1, soft)
    cover[:, -soft:] *= np.linspace(1, 0, soft)
    cover = cover[..., None]
    picture[top:HORIZON, left:right] = picture[top:HORIZON, left:right] * (1 - cover) + haze * cover
    return picture


def cut(cost, reach=2):
    """The way from the top to the bottom that costs least, moving `reach` columns a row at most."""
    height, width = cost.shape
    total = cost.copy()
    for y in range(1, height):
        near = np.pad(total[y - 1], reach, constant_values=1e18)
        total[y] += np.min([near[i : i + width] for i in range(2 * reach + 1)], axis=0)
    way = np.zeros(height, int)
    way[-1] = total[-1].argmin()
    for y in range(height - 2, -1, -1):
        first = max(0, way[y + 1] - reach)
        way[y] = first + total[y, first : way[y + 1] + reach + 1].argmin()
    return way


def join(left, right, overlap, keep_off=0):
    """Two pieces that share `overlap` columns, cut where they agree best."""
    a, b = left[:, -overlap:], right[:, :overlap]
    cost = ((a - b) ** 2).sum(-1)
    for axis in (0, 1):
        cost += 0.3 * (ndimage.sobel(a.mean(-1), axis) - ndimage.sobel(b.mean(-1), axis)) ** 2
    cost = ndimage.gaussian_filter(cost, 0.8 * SCALE) + keep_off
    cost[:, :4] = cost[:, -4:] = 1e13
    second = (np.arange(overlap) >= cut(cost)[:, None]).astype(float)
    second = ndimage.gaussian_filter(second, [0.7 * SCALE, 1.4 * SCALE])[..., None]
    return np.concatenate([left[:, :-overlap], a * (1 - second) + b * second, right[:, overlap:]], 1)


def over(sky, waves):
    """The sky and the far water of one piece over the waves of another."""
    first, last = (row - TOP for row in CALM)
    upper, lower = (piece.swapaxes(0, 1) for piece in (sky, waves))
    return join(upper[:, :last], lower[:, first:], last - first).swapaxes(0, 1)


def by_day(picture):
    right = without_island(picture, *px(556, 626, 716))[TOP:BOTTOM, :HER]

    # Turned round, and drawn larger from the horizon up, so that its clouds are others.
    alone = without_island(picture, *px(212, 555, 712))
    alone = without_island(alone, *px(546, 744, 706), land_after=True)
    x, y = np.meshgrid(
        HER - (np.arange(int(HER * LARGER)) + 0.5) / LARGER, np.arange(TOP, BOTTOM, dtype=float)
    )
    left = sample(alone, x, np.where(y < HORIZON, HORIZON - (HORIZON - y) / LARGER, y))
    light, waves = (left[:, : left.shape[1] - leaves] for leaves in (LIGHT_LEAVES, WAVES_LEAVE))
    lost = light.shape[1] - waves.shape[1]
    left = over(light, np.pad(waves, ((0, 0), (lost, 0), (0, 0))))
    sea = join(left[:, lost + 4 :], right, px(70))

    # The town stays whole, and nothing of her hair comes with it.
    town = picture[TOP:BOTTOM, TOWN:]
    overlap, spires, roofs = px(64), px(580) - TOP, px(628) - TOP
    keep_off = np.zeros((HEIGHT, overlap))
    keep_off[roofs : SHORELINE + 2, px(14) :] = keep_off[spires:roofs, px(28) :] = 1e9
    keep_off[:roofs, : px(16)] = keep_off[SHORELINE + 2 :, : px(8)] = 1e9
    # The foam of the great wave runs out in a point there.
    first, last = px(862, 906)
    for y in range(first, last):
        point = px(58) - (y - first) * 1.16
        keep_off[y - TOP] += 1e6 * np.maximum(0, abs(np.arange(overlap) - point) - 3)
    sea = join(sea, town, overlap, keep_off)
    edge = px(1360)
    headland = picture[TOP:BOTTOM, edge:]
    fine = 8
    slope = Image.new("L", (headland.shape[1] * fine, HEIGHT * fine))
    corners = [((x * SCALE - edge) * fine, (y * SCALE - TOP) * fine) for x, y in SLOPE]
    ImageDraw.Draw(slope).polygon(corners, fill=255)
    slope = np.asarray(slope.resize((headland.shape[1], HEIGHT), Image.LANCZOS)) / 255
    slope = ndimage.gaussian_filter(slope, 0.5)[..., None]
    sea[:, -headland.shape[1] :] = sea[:, -headland.shape[1] :] * (1 - slope) + headland * slope

    # For the widest windows it goes on to the left.
    overlap = px(90)
    more = WIDTH - sea.shape[1] + overlap
    x, y = np.meshgrid(np.arange(HER - more, HER), np.arange(TOP, BOTTOM, dtype=float))
    waves = sample(alone, x - ASIDE, y + LOWER * np.clip((BOTTOM - y) / px(37), 0, 1))
    return join(over(alone[TOP:BOTTOM, HER - more : HER], waves), sea, overlap)


def far_water(sea):
    """Below the horizon the light lies flat on the water, in strokes as wide as they are far."""
    flat = ndimage.gaussian_filter(sea, (0.5 * SCALE, 6 * SCALE, 0))
    flat = np.maximum(flat, sea * 0.3 + ndimage.uniform_filter1d(sea, px(13), axis=1) * 0.7)
    below = (np.arange(HEIGHT) - SHORELINE) / SCALE
    share = np.where(below > 0, np.clip((44 - below) / 24, 0, 1), 0)[:, None, None]
    return sea * (1 - share) + flat * share


def shades(*stops):
    """The colours that white takes, from row to row."""
    rows, colours = zip(*stops)
    parts = np.array([[int(colour[i : i + 2], 16) for i in (1, 3, 5)] for colour in colours])
    across = np.arange(HEIGHT) / SCALE
    return np.stack([np.interp(across, rows, parts[:, c]) for c in range(3)], -1)[:, None] / 255


def dots(places, size):
    """Small lights at places in the picture of the sky."""
    lit = np.zeros((HEIGHT, WIDTH))
    y, x = np.mgrid[:HEIGHT, :WIDTH] + 0.5
    for left, top in places:
        left, top = left * SCALE + WIDTH - PICTURE[0], top * SCALE - TOP
        near = np.s_[int(top) - 8 : int(top) + 9, int(left) - 8 : int(left) + 9]
        away = np.maximum(abs(x[near] - left), abs(y[near] - top) * 0.85)
        lit[near] = np.maximum(lit[near], np.clip(size * SCALE + 0.5 - away, 0, 1))
    return lit


def by_night(sea, town):
    sea = sea / 255
    y, x = np.mgrid[:HEIGHT, :WIDTH]
    beside, below = (x - LIGHT) / SCALE, (y - SHORELINE) / SCALE
    over = y < SHORELINE
    grey = (sea * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
    pale = grey + (sea - grey) * np.where(over, 0.74, 0.6)[..., None]
    dark = 0.09 + 0.91 * np.clip((pale - 0.3) / 0.7, 0, 1) ** 1.3
    night = dark * shades(
        (0, "#2c3c78"), (150, "#465799"), (285, "#7383c4"), (297, "#7888c8"),
        (299, "#5468ae"), (430, "#6073b2"), (582, "#6072ad"),
    )  # fmt: skip

    # The moon's way over the water, wider towards the shore, and its light in the air.
    near = np.clip((y - SHORELINE) / (HEIGHT - SHORELINE), 0, 1)
    way = np.exp(-((beside / (70 + 150 * near)) ** 2))
    way = way * ~over * np.clip(1.25 - near * 0.9, 0, 1)
    white = np.clip((sea.min(-1) - 0.74) / 0.22, 0, 1)
    night += (white * way)[..., None] * [0.5, 0.52, 0.44] + (way * 0.1)[..., None] * [0.62, 0.72, 1]
    air = np.exp(-((beside / 330) ** 2)) * np.exp(np.clip(below, None, 0) / 62) * over
    night += air[..., None] * [0.15, 0.16, 0.19]

    # The windows, the lamps of the two lighthouses, and their glow.
    paths = re.findall(r'd="([^"]+)"', town)
    places = [
        [(float(a), float(b)) for a, b in re.findall(r"M([\d.]+) ([\d.]+)h0", paths[i])]
        for i in (1, 2, -2)
    ]
    windows = np.maximum(dots(places[0], 1.15), dots(places[1], 0.7) * 0.8)
    lamps = dots(places[2], 2)

    def soft(light, width):
        return ndimage.gaussian_filter(light, np.multiply(width, SCALE))

    night = night * (1 - windows[..., None] * 0.92) + windows[..., None] * [0.98, 0.84, 0.59]
    night += (soft(windows, 3.2) * 1.34 + soft(windows, 12) * 1.68)[..., None] * [1, 0.82, 0.52]
    night += (soft(lamps, 5) * 3 + soft(lamps, 18) * 11)[..., None] * [1, 0.9, 0.68]
    night = night * (1 - lamps[..., None]) + lamps[..., None] * [1, 0.97, 0.86]
    # On the water they are drawn out, and broken by the waves.
    beneath = ndimage.gaussian_filter1d((windows + lamps * 1.6).sum(0), 2.2 * SCALE) / SCALE
    waves = soft(np.random.default_rng(3).random((HEIGHT, WIDTH)), [0.7, 5])
    waves = np.clip(((waves - waves.min()) / np.ptp(waves) - 0.48) / 0.22, 0, 1)
    waves = waves * np.exp(-np.clip(below, 0, None) / 26) * (below > 0)
    shine = 1 - np.exp(-beneath * 0.16 * waves)[..., None]
    night = night * (1 - shine * 0.75) + shine * [0.86, 0.69, 0.43]
    return night.clip(0, 1) * 255


def main():
    source, folder = Image.open(sys.argv[1]), Path(sys.argv[2])
    if source.size != PICTURE:
        sys.exit(f"The places here are for a picture of {PICTURE}, not {source.size}.")
    day = far_water(by_day(np.asarray(source.convert("RGB"), dtype=float)))
    night = by_night(day, (folder / "town.svg").read_text())
    for name, sea in (("sea", day), ("sea-night", night)):
        sea = Image.fromarray(sea.clip(0, 255).round().astype("uint8"))
        sea.save(folder / f"{name}.webp", quality=QUALITY, method=6)
        left = LIGHT - SMALL_WIDTH // 2
        sea = sea.crop((left, 0, left + SMALL_WIDTH, HEIGHT))
        sea.save(folder / f"{name}-small.webp", quality=QUALITY, method=6)


if __name__ == "__main__":
    main()
