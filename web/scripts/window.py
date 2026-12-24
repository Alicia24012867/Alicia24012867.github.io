"""What is outside the window over the desk (src/desk/desk-window.webp), so that rain and snow fall
there and not in the room (src/desk/DeskWindow.tsx). Run it again when the paintings change:

    python3 scripts/window.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

home = Path(__file__).resolve().parent.parent / 'src/home'
night = np.asarray(Image.open(home / 'desk-night.webp').convert('RGB'), float)[:446]
fine = 4

# In pixels of the paintings: the opening, and the panes of the casements that stand open.
outside = [
    [(440, 0), (1546, 0), (1546, 443), (440, 443)],
    [(318, 0), (338, 0), (338, 127), (289, 118), (289, 68)],
    [(367, 0), (396, 0), (396, 138), (367, 133)],
    [(289, 146), (338, 152), (338, 362), (325, 364), (309, 342), (289, 328)],
    [(367, 157), (396, 161), (396, 349), (367, 357)],
    [(1586, 0), (1626, 0), (1626, 126), (1586, 139)],
    [(1586, 162), (1626, 154), (1626, 383), (1586, 367)],
    [(1660, 0), (1672, 0), (1672, 112), (1660, 116)],
    [(1660, 150), (1672, 147), (1672, 398), (1660, 393)],
]
# In front of it: the laptop, the handle, and the chain and the paper of the wind chime.
inside = [
    [(440, 384), (636, 368), (648, 372), (653, 390), (664, 446), (440, 446)],
    [(440, 238), (447, 240), (449, 250), (447, 264), (440, 271)],
    [(1489, 0), (1498, 0), (1499, 120), (1492, 120)],
    [(1484, 121), (1511, 119), (1510, 160), (1502, 208), (1475, 212), (1483, 180), (1486, 150)],
]
# Around the cosmos in the vase. What is pink there is a petal.
flowers = [
    (1438, 358, 52),
    (1480, 282, 44),
    (1541, 341, 48),
    (1581, 277, 26),
    (1608, 306, 19),
    (1593, 383, 21),
]


def drawn(shapes):
    picture = Image.new('L', (1672 * fine, 446 * fine))
    for shape in shapes:
        ImageDraw.Draw(picture).polygon([(x * fine, y * fine) for x, y in shape], fill=255)
    return np.asarray(picture.resize((1672, 446), Image.LANCZOS), float) / 255


y, x = np.mgrid[:446, :1672]
near = np.any([np.hypot(x - a, y - b) < r for a, b, r in flowers], axis=0)
# At night they are the only bright things there.
red, green, blue = np.moveaxis(night, 2, 0)
bloom = ndimage.binary_opening((red > 112) & (red - green > 12) & (blue - green > 4) & near)
bloom = ndimage.binary_fill_holes(ndimage.binary_closing(bloom, iterations=3))
parts, _ = ndimage.label(bloom)
sizes = np.bincount(parts.ravel())
bloom &= sizes[parts] > 120
bloom = ndimage.gaussian_filter(ndimage.binary_dilation(bloom).astype(float), 0.7)

mask = drawn(outside) * (1 - drawn(inside)) * (1 - bloom)
# Through the glass of the chime a little of it is to be seen.
mask *= 1 - 0.55 * np.clip((38.5 - np.hypot(x - 1493, (y - 64) * 1.24)) / 1.5, 0, 1) * (y < 95)
mask = Image.fromarray(np.round(np.clip(mask, 0, 1) * 255).astype('uint8'))
picture = Image.merge('RGBA', [Image.new('L', mask.size, 255)] * 3 + [mask])
picture.save(home / 'desk-window.webp', lossless=True, method=6, exact=False)
print((home / 'desk-window.webp').stat().st_size, 'bytes')
