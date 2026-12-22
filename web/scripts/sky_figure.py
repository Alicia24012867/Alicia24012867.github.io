#!/usr/bin/env python3
"""Cut the girl out of the light that the hour lays over the picture of the sky.

The skies of the homepage and of the page for wrong addresses take the light of the visitor's
hour (src/sky/), and the sun and the moon pass behind her. Both go through a mask in her shape:

    python3 scripts/sky_figure.py public/images/summer-sky.webp src/sky/figure.webp [look.jpg]

OUTLINE is traced by hand on that picture at 1536 x 1024, and is drawn here to the lines of the
painting, so a rough one will do. A new picture needs a new OUTLINE, RIBBONS and TRESSES, a new place
for the sky that shows through her hair (LOOSE_HAIR), and stars that keep off her and the sea in
src/sky/stars.svg. The third file, if one is named, shows the result: the sky darkened, and her as
she was. Requires Pillow, numpy and scipy (python3 -m pip install pillow numpy scipy).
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
# The locks that the wind blows away from her look like the clouds behind them, so they are traced to
# their ends, on the picture as it is, at 2000 x 1333; what the outline has of them goes.
TRESSES = [
    [(1330, 420), (1312, 440), (1296, 463), (1281, 478), (1262, 493), (1245, 501), (1232, 503),
     (1215, 501), (1200, 497), (1186, 492), (1172, 486), (1160, 480), (1145, 478), (1130, 478),
     (1115, 481), (1100, 486), (1089, 494), (1081, 505), (1075, 518), (1072, 533), (1075, 541),
     (1078, 533), (1080, 518), (1086, 506), (1094, 497), (1104, 490), (1118, 486), (1135, 486),
     (1150, 490), (1158, 493), (1146, 494), (1132, 499), (1118, 507), (1108, 518), (1102, 529),
     (1101, 541), (1106, 555), (1117, 566), (1127, 569), (1118, 561), (1113, 550), (1113, 538),
     (1118, 525), (1128, 513), (1140, 505), (1155, 501), (1170, 501), (1183, 506), (1197, 515),
     (1210, 522), (1225, 526), (1243, 526), (1260, 515), (1330, 480)],
    [(1073, 520), (1066, 522), (1061, 535), (1066, 546), (1078, 552), (1087, 551), (1079, 544),
     (1073, 534)],
    [(1262, 575), (1240, 590), (1228, 598), (1215, 608), (1200, 616), (1185, 620), (1170, 619),
     (1155, 614), (1140, 607), (1125, 599), (1110, 591), (1095, 585), (1080, 581), (1065, 581),
     (1050, 583), (1038, 589), (1026, 600), (1016, 616), (1010, 632), (1009, 648), (1014, 660),
     (1022, 670), (1032, 682), (1042, 689), (1053, 692), (1040, 683), (1032, 672), (1029, 660),
     (1030, 648), (1035, 634), (1044, 623), (1057, 615), (1073, 609), (1090, 607), (1108, 607),
     (1125, 611), (1135, 617), (1145, 625), (1158, 632), (1172, 637), (1190, 640), (1212, 641),
     (1232, 641), (1245, 638), (1258, 628), (1290, 610)],
    [(1036, 589), (1018, 595), (1004, 606), (997, 622), (998, 634), (1001, 637), (1003, 622),
     (1009, 609), (1020, 600)],
    [(1200, 641), (1165, 635), (1150, 636), (1135, 641), (1120, 648), (1108, 656), (1098, 668),
     (1090, 682), (1086, 697), (1091, 707), (1097, 714), (1099, 730), (1103, 742), (1112, 754),
     (1122, 764), (1135, 772), (1150, 780), (1165, 787), (1160, 775), (1152, 762), (1143, 755),
     (1134, 744), (1127, 733), (1123, 720), (1125, 709), (1141, 708), (1134, 699), (1131, 690),
     (1133, 682), (1139, 668), (1145, 655), (1152, 647), (1165, 641)],
    [(1180, 688), (1160, 694), (1150, 702), (1143, 714), (1141, 728), (1142, 742), (1147, 754),
     (1155, 767), (1165, 780), (1178, 793), (1168, 775), (1160, 762), (1152, 748), (1148, 736),
     (1147, 724), (1152, 710), (1160, 700), (1172, 693)],
    [(1300, 610), (1258, 628), (1240, 641), (1222, 655), (1205, 668), (1190, 682), (1183, 695),
     (1180, 705), (1172, 716), (1162, 727), (1155, 738), (1152, 752), (1156, 764), (1158, 750),
     (1160, 738), (1168, 726), (1178, 714), (1190, 699), (1205, 688), (1225, 680), (1245, 668),
     (1265, 655), (1280, 645), (1300, 630)],
    [(1236, 716), (1215, 721), (1195, 729), (1180, 741), (1170, 755), (1165, 770), (1167, 784),
     (1178, 795), (1195, 802), (1212, 803), (1225, 770), (1190, 765), (1182, 758), (1240, 730)],
    [(1136, 773), (1141, 788), (1152, 802), (1166, 814), (1177, 812), (1183, 826), (1184, 836),
     (1176, 846), (1192, 838), (1203, 826), (1207, 808), (1195, 801), (1165, 787)],
    # And the tip of her cape between them.
    [(1187, 558), (1217, 541), (1262, 513), (1300, 480), (1300, 600), (1236, 592), (1222, 577),
     (1218, 562), (1200, 564)],
]
# fmt: on
OF_THE_TRESSES = (0, 351, 955, 520)
# Where the sky shows through her hair, as (left, top, right, bottom), and how blue it is there.
LOOSE_HAIR, LOOSE_BLUE = [(1237, 331, WIDTH, 735), (1197, 561, 1260, 640)], 58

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
    figure &= ~within([OF_THE_TRESSES])
    # What has come loose from her is not her.
    parts, count = ndimage.label(figure)
    sizes = ndimage.sum(figure, parts, range(1, count + 1))
    figure = parts == 1 + int(np.argmax(sizes))
    for tress in TRESSES:
        figure |= inside([(x * WIDTH / 2000, y * WIDTH / 2000) for x, y in tress])

    # The sky that shows through loose hair is sky.
    soft = smooth(picture, 1.6)
    gaps = within(LOOSE_HAIR) & (soft[..., 2] - soft[..., 0] > LOOSE_BLUE)
    gaps = ndimage.binary_opening(ndimage.binary_closing(gaps, iterations=3), iterations=5)
    return figure, gaps


def main(picture_path, mask_path, look_path=None):
    image = Image.open(picture_path).convert('RGB').resize((WIDTH, HEIGHT), Image.LANCZOS)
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
