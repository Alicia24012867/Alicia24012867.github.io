#!/usr/bin/env python3
"""Cut the girl out of the light that the hour lays over the picture of the sky.

The skies of the homepage and of the page for wrong addresses take the light of the visitor's
hour (src/sky/), and the sun and the moon pass behind her. Both go through a mask in her shape:

    python3 scripts/sky_figure.py public/images/summer-sky.webp src/sky/figure.webp [look.jpg]

OUTLINE is traced by hand on that picture, 1536 x 1024, and is drawn here to the lines of the
painting, so a rough one will do. A new picture needs a new OUTLINE and RIBBONS, new places for
the sky that shows through her hair (LOOSE_HAIR and FAR_LEFT), and stars that keep off her and
the sea in src/sky/stars.svg. The third file, if one is named, shows the result: the sky darkened,
and her as she was. Requires Pillow, numpy and scipy (python3 -m pip install pillow numpy scipy).
"""

import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

WIDTH, HEIGHT = 1536, 1024
# fmt: off
OUTLINE = [
    (1006, 163), (1007, 132), (1018, 106), (1040, 86), (1065, 71), (1095, 59), (1125, 55),
    (1140, 52), (1153, 60), (1180, 72), (1206, 91), (1223, 113), (1236, 140), (1244, 165),
    (1246, 198), (1240, 222), (1242, 262), (1252, 302), (1266, 338), (1296, 356), (1322, 374),
    (1337, 402), (1330, 430), (1322, 450), (1345, 458), (1368, 482), (1384, 520), (1383, 546),
    (1368, 566), (1388, 578), (1402, 602), (1407, 626), (1396, 652), (1372, 664), (1350, 690),
    (1354, 712), (1362, 740), (1352, 766), (1340, 774), (1348, 800), (1380, 824), (1396, 840),
    (1388, 860), (1382, 890), (1364, 916), (1352, 942), (1336, 962), (1310, 976), (1290, 964),
    (1270, 986), (1240, 992), (1212, 1006), (1190, 1040), (940, 1040), (930, 1012), (900, 1014),
    (878, 1006), (858, 986), (830, 976), (805, 966), (793, 950), (780, 930), (784, 906),
    (770, 894), (758, 870), (750, 846), (774, 828), (800, 808), (840, 784), (868, 760),
    (862, 732), (866, 708), (878, 690), (890, 674), (914, 658), (925, 638), (932, 610),
    (914, 592), (908, 574), (926, 560), (944, 545), (938, 520), (944, 498), (930, 486),
    (880, 488), (836, 470), (800, 462), (786, 478), (790, 506), (776, 500), (768, 474),
    (786, 452), (836, 444), (890, 452), (938, 468), (916, 452), (912, 430), (936, 410),
    (960, 392), (926, 392), (890, 376), (858, 378), (862, 368), (900, 364), (950, 376),
    (985, 370), (1002, 346), (1018, 326), (1030, 308), (1034, 290), (1030, 270), (1018, 254),
    (1014, 238), (1007, 220), (1011, 206), (1005, 194), (1018, 184), (1014, 172),
]
RIBBONS = [
    [(1200, 232), (1240, 246), (1262, 232), (1290, 238), (1322, 258), (1306, 268), (1284, 248),
     (1262, 244), (1242, 258)],
    [(1222, 262), (1262, 272), (1290, 292), (1318, 312), (1306, 332), (1290, 308), (1260, 284),
     (1228, 276)],
]
# fmt: on
# Where the sky shows through her hair, as (left, top, right, bottom), and how blue it is there.
LOOSE_HAIR, LOOSE_BLUE = [(1237, 331, WIDTH, 735), (1197, 561, 1260, 640)], 58
FAR_LEFT, FAR_BLUE = [(0, 351, 935, 520)], 46
# The far end of the lower strand breaks up, so it ends sooner.
FRAYED = (0, 430, 806, 520)

# How far the edge is drawn in, how softly it falls, and how much of the light still reaches her.
DRAWN_IN, SOFTNESS, REACHES_HER = 2, 2.6, 0.28
MASK_WIDTH, ALPHA_QUALITY = 384, 60


def inside(shape):
    image = Image.new('L', (WIDTH, HEIGHT), 0)
    ImageDraw.Draw(image).polygon(shape, fill=1)
    return np.asarray(image).astype(bool)


def within(boxes):
    area = np.zeros((HEIGHT, WIDTH), bool)
    for left, top, right, bottom in boxes:
        area[top:bottom, left:right] = True
    return area


def smooth(picture, softness):
    return ndimage.gaussian_filter(picture, (softness, softness, 0))


def drawn_figure(picture, body):
    """The traced outline, drawn to the lines of the painting around it."""
    soft = smooth(picture, 1.0)
    edges = np.max(
        [
            np.hypot(ndimage.sobel(soft[..., c], 0), ndimage.sobel(soft[..., c], 1))
            for c in range(3)
        ],
        axis=0,
    )
    # Its lines are drawn in a purple darker than what lies on either side.
    light = soft.mean(-1)
    lines = np.clip(ndimage.gaussian_filter(light, 6) - light, 0, None)
    cost = np.clip(edges / edges.max() * 400 + lines * 4, 0, 255).astype('uint8')
    markers = np.zeros((HEIGHT, WIDTH), 'int16')
    markers[~ndimage.binary_dilation(body, iterations=9)] = 1
    markers[ndimage.binary_erosion(body, iterations=11)] = 2
    return ndimage.watershed_ift(cost, markers) == 2


def figure_and_gaps(picture):
    body = inside(OUTLINE)
    figure = drawn_figure(picture, body)
    # Thin strands are lost on the way: those stay as they were traced.
    thick = ndimage.binary_opening(body, iterations=11)
    strands = body & ~ndimage.binary_dilation(thick, iterations=6)
    figure |= ndimage.binary_erosion(strands)
    for ribbon in RIBBONS:
        figure |= inside(ribbon)
    figure = ndimage.binary_opening(ndimage.binary_fill_holes(figure)) | strands
    left, top, right, bottom = FRAYED
    figure[top:bottom, left:right] = False

    # The sky that shows through loose hair is sky.
    soft = smooth(picture, 1.6)
    blue = soft[..., 2] - soft[..., 0]
    loose, far = within(LOOSE_HAIR), within(FAR_LEFT)
    gaps = (loose & (blue > LOOSE_BLUE)) | (far & (blue > FAR_BLUE))
    gaps = ndimage.binary_opening(ndimage.binary_closing(gaps, iterations=3), iterations=5)
    figure = ndimage.binary_opening(figure & ~(gaps & far))

    # What has come loose from her is not her.
    parts, count = ndimage.label(figure)
    sizes = ndimage.sum(figure, parts, range(1, count + 1))
    return parts == 1 + int(np.argmax(sizes)), gaps & loose


def main(picture_path, mask_path, look_path=None):
    image = Image.open(picture_path).convert('RGB')
    if image.size != (WIDTH, HEIGHT):
        sys.exit(f'The outline is for a picture of {WIDTH} x {HEIGHT}, not {image.size}.')
    picture = np.asarray(image).astype(float)
    figure, gaps = figure_and_gaps(picture)

    drawn = ndimage.binary_erosion(figure, iterations=DRAWN_IN).astype(float)
    alpha = 1 - (1 - REACHES_HER) * ndimage.gaussian_filter(drawn, SOFTNESS)
    through = ndimage.gaussian_filter(gaps.astype(float), 4.5)
    alpha += (1 - alpha) * np.clip(through * 1.15, 0, 0.9)

    size = (MASK_WIDTH, MASK_WIDTH * HEIGHT // WIDTH)
    mask = Image.new('RGBA', size, (0, 0, 0, 0))
    mask.putalpha(Image.fromarray((alpha * 255).astype('uint8')).resize(size, Image.LANCZOS))
    mask.save(mask_path, quality=0, alpha_quality=ALPHA_QUALITY, method=6)

    if look_path:
        saved = Image.open(mask_path).convert('RGBA').getchannel('A')
        dark = np.asarray(saved.resize((WIDTH, HEIGHT), Image.BICUBIC)) / 255 * 0.78
        night = np.array([52, 66, 140.0])
        look = picture * (1 - dark[..., None]) + night * dark[..., None]
        Image.fromarray(look.astype('uint8')).save(look_path, quality=92)


if __name__ == '__main__':
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    main(*sys.argv[1:])
