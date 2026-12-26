#!/usr/bin/env python3
"""Fill the sky that the wind uncovers behind the girl.

Start with the hand tracing in sky_figure. Once the sky is saved, sky_figure uses its
actual colours to separate her from it. Run these in web/, in this order:

    python3 scripts/sky_behind.py public/images/summer-sky.webp src/sky/behind.webp
    python3 scripts/sky_figure.py public/images/summer-sky.webp src/sky/figure.webp
"""

import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage, spatial

from sky_figure import her, strands


def smaller(values, step):
    return np.asarray(Image.fromarray(values).resize((2000 // step, 1336 // step), Image.BOX))


def harmonic(picture, missing):
    """Let the colours at the edge meet in the middle, first on a small grid."""
    mean = picture[~missing].mean(0)
    filled = np.where(missing[..., None], mean, picture).astype('float32')
    for _ in range(320):
        around = ndimage.uniform_filter(filled, (3, 3, 1))
        filled[missing] = around[missing]
    return filled


def matches(picture, sources, targets, step):
    """Find nearby 7 by 7 patches, comparing them along their principal axes."""
    patches = np.lib.stride_tricks.sliding_window_view(picture, (7, 7), axis=(0, 1))

    def take(points):
        y, x = points.T - 3
        return patches[y, x].reshape(len(y), -1)

    samples = take(sources)
    _, axes = np.linalg.eigh(np.cov(samples[::4], rowvar=False))
    axes = axes[:, -8:].astype('float32')

    def features(points, pixels):
        # A small cost for going far away, especially across the horizon.
        horizon = np.maximum(0, points[:, 0] * step - 885) * 4
        return np.column_stack((pixels @ axes, points * step * [0.36, 0.14], horizon))

    tree = spatial.cKDTree(features(sources, samples))
    for _ in range(4):
        _, nearest = tree.query(features(targets, take(targets)), eps=0.15, workers=4)
        yield sources[nearest]


def vote(picture, missing, targets, sources, scale=1):
    """Every patch votes for the colours of the pixels it covers."""
    y, x = targets.T * scale
    v, u = sources.T * scale
    total = np.zeros_like(picture)
    count = np.zeros(missing.shape, 'float32')
    for j in range(-3 * scale, 4 * scale):
        for i in range(-3 * scale, 4 * scale):
            weight = 1 / (1 + (i * i + j * j) / (scale * scale)) ** 0.7
            total[y + j, x + i] += weight * picture[v + j, u + i]
            count[y + j, x + i] += weight
    here = missing & (count > 0)
    picture[here] = total[here] / count[here, None]


def fill(picture, hole, excluded):
    # Pad to whole blocks and leave room for patches at the foot of the picture.
    picture = np.pad(picture, ((0, 3), (0, 0), (0, 0)), mode='edge')
    hole = np.pad(hole, ((0, 3), (0, 0)), mode='edge')
    excluded = np.pad(excluded, ((0, 3), (0, 0)), mode='edge')
    for step in (8, 4, 2):
        level = smaller(picture, step).astype('float32')
        missing = smaller(hole.astype('uint8') * 255, step) > 0
        if step == 8:
            level = harmonic(level, missing)
        else:
            larger = Image.fromarray(filled.astype('uint8')).resize(level.shape[1::-1], Image.BILINEAR)
            level[missing] = np.asarray(larger)[missing]

        clear = smaller(excluded.astype('uint8') * 255, step) == 0
        safe = ndimage.minimum_filter(clear, 7, mode='constant')
        wanted = ndimage.maximum_filter(missing, 5)
        wanted[:3] = wanted[-3:] = False
        stride = 2 if step == 2 else 1
        sources = np.argwhere(safe[::stride, ::stride]) * stride
        targets = np.argwhere(wanted[::2, ::2]) * 2
        for chosen in matches(level, sources, targets, step):
            vote(level, missing, targets, chosen)
        filled = level

    # Use exactly the same offsets for the original brushwork, at twice the scale.
    full = picture.astype('float32')
    vote(full, hole, targets, chosen, 2)
    return full[:1333].round().astype('uint8')


def main(picture_path, sky_path):
    picture = Image.open(picture_path).convert('RGB')
    trace = her(picture)
    light, dark = strands(picture.size)
    inside = ndimage.distance_transform_edt(trace > 0.98)
    outside = ndimage.distance_transform_edt(~((trace > 0.02) | light | dark))

    # Leave the town and the gulls out of the patch library, even where they touch the hair.
    avoid = Image.new('L', picture.size)
    pen = ImageDraw.Draw(avoid)
    pen.rectangle((600, 384, 790, 460), fill=1)
    pen.polygon([(1828, 720), (2000, 720), (2000, 958), (1760, 958), (1760, 840)], fill=1)
    excluded = (outside < 12) | np.asarray(avoid, bool)

    # Include the narrow spaces between locks. Ink sometimes crosses one without
    # a strip of solid colour on either side of it.
    hole = outside <= 3
    gaps = ndimage.binary_fill_holes(hole) & ~hole
    hole |= gaps & (outside <= 6)
    sky = fill(np.asarray(picture), hole, excluded)

    # Match the patch to the clouds showing through a gap. Carry the colour
    # difference a few pixels under the ink, so the gap has no outline of its own.
    original = np.asarray(picture, float)
    red, green, blue = original.transpose(2, 0, 1)
    clear = ndimage.maximum_filter(trace, 3) < 0.02
    clear &= ~light & ~dark
    blue_sky = (green - red > 23) & (blue > 244)
    water = (green - red > 50) & (blue > 173)
    water[:895] = False
    cloud = np.zeros_like(hole)
    cloud[455:820, 972:1200] = True
    cloud[575:868, 1730:1850] = True
    cloud &= (green > 204) & (blue > 238) & ((red < green + 4) | (green > 235))
    keep = (blue_sky | water | cloud) & clear
    # The two white posts on the hill stop just under the hair.
    keep[862:882, 1783:1830] |= clear[862:882, 1783:1830]
    cliff = np.zeros_like(hole)
    cliff[875:955, 1690:1800] = True
    keep |= cliff & clear & (green - red > 12) & (red < 220)
    keep[925:955, 1690:1740] &= red[925:955, 1690:1740] < 150
    shift = np.where(keep[..., None], original - sky, 0)
    support = ndimage.gaussian_filter(keep.astype(float), 4)
    near = ndimage.gaussian_filter(shift, (4, 4, 0)) / np.maximum(0.2, support[..., None])
    sky = np.clip(sky + np.where(keep[..., None], shift, near), 0, 255).round().astype('uint8')

    # At the cloud crossing the dark strands are barely a pixel wide. The lighter
    # neighbours on either side tell more about the cloud than distant patches do.
    crossing = np.zeros_like(hole)
    crossing[560:600, 1090:1141] = True
    crossing &= dark & (trace < 0.02)
    for channel in range(3):
        over = ndimage.grey_closing(original[..., channel], size=(5, 5))
        sky[..., channel][crossing] = over[crossing]

    # Where a stroke changes from white to purple, sample both sides of it.
    for left, top, right, bottom in [
        (1073, 490, 1101, 518), (1768, 608, 1796, 636), (1810, 755, 1848, 817),
    ]:
        box = np.s_[top:bottom, left:right]
        local = original[box]
        clean = ndimage.median_filter(local, (7, 7, 1))
        fine = (light | dark)[box] & (ndimage.maximum_filter(trace[box], 3) < 0.1)
        sky[box][fine] = clean[fine]

    outside = np.where(gaps, outside - 4, outside)
    alpha = np.clip(np.minimum(7 - outside, 51 - inside) / 3, 0, 1)
    ring = Image.fromarray(sky)
    ring.putalpha(Image.fromarray((alpha * 255).round().astype('uint8')))
    ring.save(sky_path, quality=92, method=6)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
