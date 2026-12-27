"""The album's cover by night (src/postcard/summer-night.webp), from the painting of it by day.

Run from web/ with Pillow, numpy and scipy: python3 scripts/night.py
Run it again when the painting changes. The moon, the stars that twinkle and the beam of the
lighthouse are drawn over it (sites/blog/coverScene.ts).
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

PAINTINGS = Path(__file__).resolve().parent.parent / 'src/postcard'
HORIZON = 549
# As in cover.css and coverScene.ts.
MOON = (306, 176)
LAMP = (1377, 396)

day = np.asarray(Image.open(PAINTINGS / 'summer.webp').convert('RGB'), float) / 255
high, wide = day.shape[:2]
y, x = np.mgrid[0:high, 0:wide].astype(float)
light = day @ [0.299, 0.587, 0.114]


def rise(value, start, end):
    """From nothing at `start` to all at `end`, softly."""
    t = np.clip((value - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def shape(*outlines):
    """What lies inside the outlines, with a soft edge."""
    drawn = Image.new('L', (wide * 2, high * 2))
    for outline in outlines:
        ImageDraw.Draw(drawn).polygon([(px * 2, py * 2) for px, py in outline], fill=255)
    return np.asarray(drawn.resize((wide, high), Image.LANCZOS), float) / 255


def colour(*rgb):
    return np.array(rgb, float) / 255


# What stands before the sky: the lighthouse, the house, and what is as dark as trees.
lighthouse = shape(
    [
        (1375, 358), (1378, 358), (1382, 371), (1391, 383), (1392, 388), (1391, 406), (1399, 407),
        (1399, 419), (1395, 428), (1403, 540), (1350, 540), (1360, 428), (1353, 419), (1353, 407),
        (1363, 406), (1362, 388), (1363, 383), (1372, 371),
    ]
)
house = shape(
    [
        (1436, 515), (1461, 497), (1461, 487), (1474, 487), (1474, 492), (1514, 490), (1514, 484),
        (1523, 484), (1523, 491), (1553, 515), (1549, 518), (1549, 546), (1441, 546), (1441, 518),
    ]
)
trees = ndimage.gaussian_filter(((light < 0.7) & (x > 1284) & (y > 340)).astype(float), 0.7)
ground = rise(y, 541, 545) * rise(x, 1272, 1290)
land = np.clip(np.max([lighthouse, house, trees, ground], axis=0), 0, 1)
sky = rise(-y, -HORIZON - 0.5, -HORIZON + 0.5) * (1 - land)

# The sky: deep above, with the last violet over the sea, and clouds the moon shines on.
stops = [0, 0.42, 0.72, 0.9, 1]
tones = np.array(
    [[10, 19, 54], [20, 35, 88], [42, 55, 122], [82, 78, 146], [128, 103, 160]], float
)
down = np.clip(y / HORIZON, 0, 1)
night = np.dstack([np.interp(down, stops, tones[:, i]) for i in range(3)]) / 255
red = day[..., 0]
clouds = rise(red, 0.72, 0.96) * (1 - 0.9 * rise(y, 440, HORIZON - 12))
lit = rise(light, 0.8, 0.97)
near = np.exp(-(((x - MOON[0]) / 330) ** 2 + ((y - MOON[1]) / 260) ** 2))
dark_cloud, bright_cloud = colour(38, 50, 104), colour(120, 135, 196)
cloud = dark_cloud + (bright_cloud - dark_cloud) * (lit ** 1.25)[..., None]
cloud = cloud + (colour(214, 222, 247) - cloud) * (near * lit * 0.72)[..., None]
above = night + (cloud - night) * (clouds * 0.86)[..., None]
# The hand of the painter in it.
grain = light - ndimage.gaussian_filter(light, 6)
above = above * (1 + grain[..., None] * 1.5)
# Islands on the horizon.
islands = rise(ndimage.gaussian_filter(light, (30, 60)) - light, 0.012, 0.05) * rise(y, 512, 526)
above = above * (1 - 0.34 * islands[..., None])

# Everything under it: the same colours without the sun.
below = np.dstack(
    [day[..., 0] ** 1.55 * 0.37, day[..., 1] ** 1.5 * 0.45, day[..., 2] ** 1.25 * 0.68]
)
water = rise(y, HORIZON - 1, HORIZON + 1) * (1 - land)
glitter = rise(light, 0.84, 0.97) * water * rise(-y, -790, -600) * rise(-x, -640, -300)
below = below + (colour(218, 226, 250) - below) * (glitter * 0.85)[..., None]
haze = np.exp(-(((y - HORIZON) / 26) ** 2)) * water
below = below + (colour(104, 96, 160) - below) * (haze * 0.42)[..., None]

out = below + (above - below) * sky[..., None]

# Lamps are lit: in the lantern of the lighthouse, on its stairs, and in the house.
panes = [
    [(1451, 523), (1461, 523), (1461, 535), (1451, 535)],
    [(1473, 523), (1484, 523), (1484, 537), (1473, 537)],
    [(1507, 523), (1518, 523), (1518, 535), (1507, 535)],
    [(1528, 523), (1539, 523), (1539, 535), (1528, 535)],
    [(1519, 502), (1525, 502), (1525, 510), (1519, 510)],
    [(1363.5, 436), (1366.5, 436), (1366.5, 445), (1363.5, 445)],
    [(1385.5, 477), (1388.5, 477), (1388.5, 486), (1385.5, 486)],
    [(1386, 517), (1390, 517), (1390, 526), (1386, 526)],
]
lantern = shape([(1364, 387), (1390, 387), (1390, 405), (1364, 405)])
windows = shape(*panes)
warm = colour(255, 205, 122)
bars = 0.55 + 0.45 * rise(light, 0.35, 0.8)
out = out + (warm * bars[..., None] - out) * (windows * 0.95)[..., None]
out = out + (colour(255, 238, 190) - out) * (lantern * (0.5 + 0.5 * rise(light, 0.4, 0.9)))[..., None]
glow = ndimage.gaussian_filter(windows, 9) * 1.5 + ndimage.gaussian_filter(windows, 30) * 1.6
out = 1 - (1 - np.clip(out, 0, 1)) * (1 - np.clip(glow, 0, 0.6)[..., None] * warm)
far = np.hypot(x - LAMP[0], y - LAMP[1])
halo = 0.5 * np.exp(-((far / 20) ** 2)) + 0.24 * np.exp(-((far / 70) ** 2))
out = 1 - (1 - out) * (1 - halo[..., None] * colour(255, 226, 164))

# Stars where the sky is clear, fewer towards the sea.
chance = np.random.default_rng(20)
clear = (clouds < 0.12) & (land < 0.01)
for _ in range(330):
    sx, sy = chance.integers(4, wide - 4), int(chance.random() ** 1.35 * 440) + 4
    size, shine = chance.choice([0.55, 0.8, 1.15], p=[0.6, 0.3, 0.1]), chance.uniform(0.35, 1)
    if not clear[sy, sx] or np.hypot(sx - MOON[0], sy - MOON[1]) < 90:
        continue
    box = np.s_[sy - 4 : sy + 5, sx - 4 : sx + 5]
    star = np.exp(-((x[box] - sx) ** 2 + (y[box] - sy) ** 2) / (2 * size**2))
    tone = colour(255, 244, 224) if chance.random() < 0.25 else colour(222, 233, 255)
    out[box] = 1 - (1 - out[box]) * (1 - star[..., None] * shine * tone)

file = PAINTINGS / 'summer-night.webp'
Image.fromarray((np.clip(out, 0, 1) * 255).round().astype('uint8')).save(file, quality=84, method=6)
print(f'{file.name}: {file.stat().st_size / 1024:.0f} KB')
