#!/usr/bin/env python3
"""Paint the sky over the picture of the sky, which lies behind the site's header.

The picture ends below the header (sites/home/components/Painting.astro). Its uppermost colours go on above it, and
flow together the higher they are, so that no cloud ends in a line:

    python3 scripts/sky_above.py public/images/summer-sky.webp src/sky/above.webp

The file has the shape of the picture and is laid out like it, so that the two agree at every size of
a window; only its upper edge is ever seen. Requires Pillow, numpy and scipy (python3 -m pip install
pillow numpy scipy).
"""

import sys

import numpy as np
from PIL import Image
from scipy import ndimage

WIDTH, HEIGHT = 192, 128
# How many of its rows the picture's upper edge is taken from, were it 1024 high; the girl begins at
# row 52.
EDGE = 14
# The header covers about this much of the picture's height.
COVERED = 0.09


def main():
    source, target = sys.argv[1:3]
    picture = np.asarray(Image.open(source).convert("RGB"), dtype=float)
    scale = len(picture) / 1024
    edge = picture[: round(EDGE * scale)].mean(axis=0)

    def flowing(width):
        soft = ndimage.gaussian_filter1d(edge, width * scale, axis=0, mode="nearest")
        return np.asarray(Image.fromarray(soft[None].astype("uint8")).resize((WIDTH, 1)))[0]

    near, far = flowing(64).astype(float), flowing(230).astype(float)
    rows = np.clip(np.arange(HEIGHT) / (HEIGHT * COVERED), 0, 1)
    height = (1 - rows * rows * (3 - 2 * rows))[:, None, None]
    sky = near * (1 - height) + far * height
    Image.fromarray(sky.round().astype("uint8")).save(target, quality=82, method=6)


if __name__ == "__main__":
    main()
