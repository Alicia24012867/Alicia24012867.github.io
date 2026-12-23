#!/usr/bin/env python3
"""Paint the white umbrella that the girl in the picture of the sky puts up in rain and snow.

    python3 scripts/umbrella.py public/images/summer-sky.webp src/sky/ [look.jpg]

A plain umbrella of eight panels is set up in space, leaning back over her shoulder so that one looks
into it, and painted in the whites and lavenders of her dress: umbrella.webp. She is in front of it.
What her head and her hair hide of it is in a second piece of the same size, umbrella-her.webp, cut
along the lines of the painting (sky_figure.py), for her hair moves in the wind (src/sky/canopy.ts).
In a third, umbrella-behind.webp, is where the clouds and the night on the picture are left out while
it is up: right behind her, as their own outline of her is a soft one (src/sky/painted.css). The last
file, if one is named, shows it in the picture. Lengths are pixels of the picture at 2000 x 1333; the
places that are printed belong in src/sky/umbrella.ts. Requires Pillow, numpy and scipy.
"""

import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

import sky_figure

# The part of the picture that is painted: left, top, right, bottom. It begins over the picture and
# goes on beside it, with room all round for the umbrella to sway in.
LEFT, TOP, RIGHT, BOTTOM = 1216, -128, 2032, 592
FINER = 4
RIBS = 8
# From the middle to a tip, how far it bows (the angle from the top of its sphere to the rim), where
# the middle of its rim is, and how it leans: to her back, and away from the reader.
RADIUS, BOWS = 400, np.radians(46)
MIDDLE = np.array([1602, 254])
BACK, AWAY = np.radians(27), np.radians(44)
# How far one of the ribs is turned from straight up, and how much the hem draws in between two.
TURN, HEM = np.radians(9), 0.115

# Right of here, at the size that she is traced at, the ribbons blow free of her hair.
RIBBONS_LEAVE, RIBBON_BLUES = 1246, (0.25, 0.37)

LINE = np.array([139, 146, 205])
# From the shade to the light.
SHADE = np.array([[190, 199, 242], [219, 225, 252], [241, 243, 255], [255, 255, 255]], float)
CLOTH = 0.965


def tone(light):
    place = np.clip(light, 0, 1) * (len(SHADE) - 1)
    low = np.minimum(place.astype(int), len(SHADE) - 2)
    part = (place - low)[..., None]
    part = part * part * (3 - 2 * part)
    return SHADE[low] * (1 - part) + SHADE[low + 1] * part


# The umbrella's own directions, seen from the reader: right, up and towards them.
axis = np.array([np.sin(BACK) * np.cos(AWAY), np.cos(BACK) * np.cos(AWAY), -np.sin(AWAY)])
side = np.cross(axis, [0, 0, 1.0])
side /= np.linalg.norm(side)
front = np.cross(side, axis)
sphere = RADIUS / np.sin(BOWS)


def on_rib(turn, out):
    """A place on a rib that points `turn` round the shaft, `out` of the way to its tip."""
    angle = np.asarray(out) * BOWS
    away = np.sin(angle)[..., None] * (np.cos(turn) * front + np.sin(turn) * side)
    return sphere * (away + (np.cos(angle)[..., None] - np.cos(BOWS)) * axis)


def on_cloth(panel, across, out):
    """A place on a panel: taut between its two ribs, and a little hollow."""
    first, second = (TURN + (panel + k) * 2 * np.pi / RIBS for k in (0, 1))
    across = np.asarray(across)[..., None]
    flat = on_rib(first, out) * (1 - across) + on_rib(second, out) * across
    round_ = on_rib(first + (second - first) * 0.5, out)
    middle = (on_rib(first, out) + on_rib(second, out)) / 2
    return flat + (round_ - middle) * 0.45 * 4 * across * (1 - across)


def seen(place):
    """Where on the piece a place in space is seen, a little larger the nearer it is."""
    place = np.asarray(place)
    near = 1 / (1 - place[..., 2] / (RADIUS * 9))
    x = MIDDLE[0] + place[..., 0] * near - LEFT
    y = MIDDLE[1] - place[..., 1] * near - TOP
    return np.stack([x, y], -1) * FINER


def paint():
    size = ((RIGHT - LEFT) * FINER, (BOTTOM - TOP) * FINER)
    cloth = Image.new('RGBA', size, (*[int(c) for c in SHADE[1]], 0))
    brush = ImageDraw.Draw(cloth)
    across_steps, out_steps = 44, 70
    sky = np.array([-0.34, 0.86, 0.38])
    sky /= np.linalg.norm(sky)
    order = sorted(range(RIBS), key=lambda panel: on_cloth(panel, 0.5, 0.7)[2])
    for panel in order:
        u = np.linspace(0, 1, across_steps + 1)[:, None] * np.ones(out_steps + 1)
        # The hem draws in between the tips of the ribs.
        ends = 1 - HEM * (4 * u * (1 - u)) ** 0.8
        v = np.linspace(0, 1, out_steps + 1) * ends
        places = on_cloth(panel, u, v)
        spots = seen(places)
        d_u, d_v = np.gradient(places, axis=0), np.gradient(places, axis=1)
        normal = np.cross(d_u, d_v)
        normal /= np.linalg.norm(normal, axis=-1, keepdims=True) + 1e-9
        normal *= np.sign((normal * axis).sum(-1, keepdims=True))
        # The light of the sky comes through the cloth, and little of it gets in under the top.
        light = 0.6 + 0.6 * (normal * sky).sum(-1)
        light -= 0.26 * np.exp(-((v / 0.3) ** 2))
        light += 0.12 * (v - 0.5)
        # It falls away softly beside one rib of each panel.
        light -= 0.15 * np.exp(-((u / 0.16) ** 2)) * np.clip(v * 2, 0, 1)
        colours = tone(light)
        for i in range(across_steps):
            for j in range(out_steps):
                corners = [spots[i, j], spots[i + 1, j], spots[i + 1, j + 1], spots[i, j + 1]]
                colour = colours[i : i + 2, j : j + 2].mean((0, 1))
                brush.polygon(
                    [tuple(c) for c in corners], fill=(*[int(round(c)) for c in colour], 255)
                )

    # The lines are drawn on a sheet of their own, each with a width that swells and tapers.
    ink = Image.new('L', size, 0)
    pen = ImageDraw.Draw(ink)

    def draw(points, width, strength):
        points = np.asarray(points)
        widths = np.broadcast_to(width, len(points)) * FINER / 2
        for (x, y), half in zip(points, widths):
            pen.ellipse([x - half, y - half, x + half, y + half], fill=int(255 * strength))

    along = np.linspace(0, 1, 900)
    ribs = Image.new('RGBA', size, (255, 255, 255, 0))
    rod = ImageDraw.Draw(ribs)
    for rib in range(RIBS):
        turn = TURN + rib * 2 * np.pi / RIBS
        line = seen(on_rib(turn, along * 1.022))
        # A slim white rib with a line of shade along it.
        draw(line, 3.6 - 1.5 * along, 0.62)
        for x, y in line - np.array([0.5, 0.7]) * FINER:
            half = 0.72 * FINER
            rod.ellipse([x - half, y - half, x + half, y + half], fill=(253, 253, 255, 255))
        # Its tip.
        x, y = line[-1]
        for half, strength in ((3.3, 0.85),):
            half *= FINER
            pen.ellipse([x - half, y - half, x + half, y + half], fill=int(255 * strength))
        half = 2.3 * FINER
        rod.ellipse([x - half, y - half, x + half, y + half], fill=(255, 255, 255, 255))
        panel_u = np.linspace(0, 1, 700)
        ends = 1 - HEM * (4 * panel_u * (1 - panel_u)) ** 0.8
        draw(seen(on_cloth(rib, panel_u, ends)), 1.9, 0.78)
        # The hem, in one fine line along it.
        draw(seen(on_cloth(rib, panel_u, ends - 0.045)), 1.0, 0.2)
    # The shaft goes down behind her, from the little crown where the ribs meet.
    shaft = [on_rib(0, 0.0) - axis * down for down in np.linspace(-4, RADIUS * 1.5, 1600)]
    line = seen(np.array(shaft))
    draw(line, 7.6, 0.7)
    for x, y in line:
        half = 2.6 * FINER
        rod.ellipse([x - half, y - half, x + half, y + half], fill=(250, 250, 255, 255))
    for x, y in line + np.array([1.3, 0.5]) * FINER:
        half = 0.9 * FINER
        rod.ellipse([x - half, y - half, x + half, y + half], fill=(207, 213, 246, 255))
    x, y = seen(on_rib(0, 0.0))
    for half, colour in ((9.5, tuple(LINE)), (8, (236, 239, 255)), (4.4, (252, 252, 255))):
        half *= FINER
        rod.ellipse([x - half, y - half, x + half, y + half], fill=(*[int(c) for c in colour], 255))

    small = (size[0] // FINER, size[1] // FINER)

    def shrink(image):
        array = np.asarray(image).astype(float) / 255
        if array.ndim == 2:
            return np.asarray(Image.fromarray(array.astype('float32')).resize(small, Image.BOX))
        alpha = array[..., 3:]
        premultiplied = np.concatenate([array[..., :3] * alpha, alpha], -1)
        return np.stack(
            [
                np.asarray(
                    Image.fromarray(premultiplied[..., c].astype('float32')).resize(small, Image.BOX)
                )
                for c in range(4)
            ],
            -1,
        )

    out = shrink(cloth) * CLOTH
    mark = shrink(ink)[..., None] * 0.86
    out = out * (1 - mark) + np.concatenate([LINE / 255 * mark, mark], -1)
    rods = shrink(ribs)
    return out * (1 - rods[..., 3:]) + rods


def her(picture):
    """How much of each pixel is her, along the lines that she is painted with."""
    size = (sky_figure.WIDTH, sky_figure.HEIGHT)
    rough = np.asarray(picture.resize(size, Image.LANCZOS)).astype(float)
    figure, gaps = sky_figure.figure_and_gaps(rough)
    figure &= ~gaps
    guide = np.asarray(picture).astype(float) / 255
    deep = 1 - guide.min(-1) / np.maximum(guide.max(-1), 1e-3)

    def large(area):
        image = Image.fromarray((area * 255).astype('uint8'))
        return np.asarray(image.resize(picture.size, Image.BICUBIC)).astype(float) / 255

    # The ribbons are only roughly traced. Where they have left her hair they are told by their blue,
    # which is deeper than that of the clouds behind each.
    mask = figure.copy()
    blues = []
    for ribbon, blue in zip(sky_figure.RIBBONS, RIBBON_BLUES):
        traced = sky_figure.inside(ribbon)
        traced[:, :RIBBONS_LEAVE] = False
        near = ndimage.binary_dilation(traced, iterations=3)
        mask &= ~near
        area = ndimage.binary_closing((deep > blue) & (large(near) > 0.5), iterations=2)
        area = ndimage.binary_opening(ndimage.binary_fill_holes(area), iterations=1)
        parts, count = ndimage.label(area)
        sizes = ndimage.sum(area, parts, range(1, count + 1))
        blues.append(parts == 1 + int(np.argmax(sizes)))
    mask = np.maximum(large(mask), np.logical_or.reduce(blues))
    # Drawn to the picture by a guided filter: where the painting changes, so does the edge.
    guide = ndimage.gaussian_filter(guide, (0.6, 0.6, 0))
    reach, still = 7, 2e-4
    mean = lambda a: ndimage.uniform_filter(a, reach * 2 + 1)
    means = np.stack([mean(guide[..., c]) for c in range(3)], -1)
    covers = np.stack([mean(guide[..., c] * mask) for c in range(3)], -1)
    covers -= means * mean(mask)[..., None]
    spread = np.empty(mask.shape + (3, 3))
    for a in range(3):
        for b in range(3):
            product = mean(guide[..., a] * guide[..., b])
            spread[..., a, b] = product - means[..., a] * means[..., b] + (a == b) * still
    slope = np.linalg.solve(spread, covers[..., None])[..., 0]
    rest = mean(mask) - (slope * means).sum(-1)
    slope = np.stack([mean(slope[..., c]) for c in range(3)], -1)
    fine = (slope * guide).sum(-1) + mean(rest)
    return np.clip((fine - 0.14) / 0.6, 0, 1)


def well_within(area, start, end):
    """Goes from 0 to 1 between two distances from the edge of an area, on its inner side."""
    part = np.clip((ndimage.distance_transform_edt(area) - start) / (end - start), 0, 1)
    return part * part * (3 - 2 * part)


def save(colour, alpha, path, quality):
    image = np.concatenate([colour, alpha[..., None]], -1)
    image = Image.fromarray((np.clip(image, 0, 1) * 255).round().astype('uint8'), 'RGBA')
    image.save(path, quality=quality, alpha_quality=quality, method=6)
    return image


def main(picture_path, folder, look_path=None):
    picture = Image.open(picture_path).convert('RGB')
    piece = paint()
    alpha = piece[..., 3]
    # Where nothing is painted its colour goes on, so that no dark edge comes of scaling it.
    colour = np.where(alpha[..., None] > 1e-3, piece[..., :3] / np.maximum(piece[..., 3:], 1e-3), 0.94)
    umbrella = save(colour, alpha, f'{folder}/umbrella.webp', 84)
    figure = np.zeros(alpha.shape)
    figure[-TOP:, : picture.width - LEFT] = her(picture)[:BOTTOM, LEFT:]
    save(np.zeros_like(colour), figure, f'{folder}/umbrella-her.webp', 72)
    behind = well_within(alpha > 0.5, 12, 34) * (1 - well_within(figure > 0.5, 2, 14))
    # It is soft all over: a quarter of the size will do.
    behind = behind.reshape(len(behind) // 4, 4, -1, 4).mean((1, 3))
    save(np.zeros(behind.shape + (3,)), behind, f'{folder}/umbrella-behind.webp', 60)

    tips = seen([on_rib(TURN + rib * 2 * np.pi / RIBS, 1.022) for rib in range(RIBS)]) / FINER
    print('its tips', [[round(x + LEFT), round(y + TOP)] for x, y in tips])
    x, y = seen(on_rib(0, 0.0)) / FINER
    print('its middle', [round(x + LEFT), round(y + TOP)])
    if look_path:
        sheet = Image.new('RGB', (picture.width, picture.height - TOP), (96, 160, 236))
        sheet.paste(picture, (0, -TOP))
        shown = Image.fromarray((alpha * (1 - figure) * 255).astype('uint8'))
        sheet.paste(umbrella, (LEFT, 0), shown)
        sheet.crop((1000, 0, 2000, 900)).save(look_path, quality=92)


if __name__ == '__main__':
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    main(*sys.argv[1:])
