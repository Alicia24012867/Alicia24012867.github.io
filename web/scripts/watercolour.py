"""Paints the watercolour under the pages: npm run paint

A picture says only how much paint lies where. It is the alpha of a small AVIF, and the styles
lay a colour under it as a mask, so that one picture serves every colour, by day and by night.
The same numbers always give the same pictures; for others, change a seed.

Needs Python with numpy, scipy and Pillow, and avifenc (libavif).
"""

import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, zoom

STYLES = Path(__file__).resolve().parent.parent / 'src' / 'styles'


def deform(points, wetness, spread, rng):
    """Every side gets a corner somewhere in its middle, moved by a part of its length."""
    ahead = np.roll(points, -1, axis=0)
    between = (wetness + np.roll(wetness, -1)) / 2
    length = np.linalg.norm(ahead - points, axis=1)
    at = np.clip(rng.normal(0.5, 0.12, len(points)), 0.2, 0.8)[:, None]
    middle = points + (ahead - points) * at
    middle += rng.normal(0, 1, middle.shape) * (length * spread * between)[:, None]
    out = np.empty((len(points) * 2, 2))
    out[0::2], out[1::2] = points, middle
    wet = np.empty(len(points) * 2)
    wet[0::2], wet[1::2] = wetness, between * rng.uniform(0.8, 1.2, len(points))
    return out, wet


def glazes(outline, size, rng, count=46, strength=0.045, spread=0.42, wetness=None):
    """Many thin layers of nearly one shape: soft where they differ, as on wet paper."""
    width, height = size
    wetness = rng.uniform(0.35, 1.5, len(outline)) if wetness is None else wetness
    bare = np.ones((height, width), np.float32)
    for _ in range(4):
        outline, wetness = deform(outline, wetness, spread * 0.55, rng)
    for layer in range(count):
        shape, wet = outline, wetness * rng.uniform(0.5, 1.35)
        for _ in range(4):
            shape, wet = deform(shape, wet, spread * 0.5, rng)
        glaze = Image.new('L', size)
        ImageDraw.Draw(glaze).polygon([tuple(point) for point in shape], fill=255)
        glaze = np.asarray(glaze, np.float32) / 255
        if layer % 3 == 0:  # The colour gathers where a layer dries.
            glaze = glaze + 1.1 * np.clip(glaze - gaussian_filter(glaze, 7), 0, 1)
        bare *= 1 - strength * glaze
    return 1 - bare


def clouded(shape, rng, octaves, start, gain):
    """Noise, from broad drifts to the grain of the paper."""
    height, width = shape
    out = np.zeros(shape)
    for octave in range(octaves):
        across = start * 2**octave
        grid = rng.normal(0, 1, (max(2, across * height // width) + 2, across + 2))
        layer = zoom(grid, (height / grid.shape[0], width / grid.shape[1]), order=3)
        layer = np.pad(layer, [(0, max(0, height - layer.shape[0])), (0, max(0, width - layer.shape[1]))], mode='edge')
        out += layer[:height, :width] * gain**octave
    return out / out.std()


def dried(paint, rng, grain=0.1, drift=0.2, rim=0.0):
    """The paint as it is when the water is gone."""
    paint = paint * (1 + grain * clouded(paint.shape, rng, 6, 24, 0.8) + drift * clouded(paint.shape, rng, 4, 3, 0.6))
    if rim:
        paint = paint + rim * np.clip(paint - gaussian_filter(paint, 5), 0, 1)
    # The paper is clean where there was hardly any.
    paint = np.clip(paint - 0.02, 0, None) / 0.98
    return np.clip(gaussian_filter(paint, 0.6), 0, 1)


def drops(paint, places, rng):
    """A few drops that fell from the brush."""
    height, width = paint.shape
    sheet = Image.new('L', (width * 3, height * 3))
    pen = ImageDraw.Draw(sheet)
    for x, y in places:
        r = 1.6 + rng.gamma(1.5, 1.9)
        box = [3 * (x - r), 3 * (y - r * rng.uniform(0.82, 1.1)), 3 * (x + r), 3 * (y + r)]
        pen.ellipse(box, fill=int(rng.uniform(70, 170)))
    fallen = np.asarray(sheet.resize((width, height), Image.LANCZOS), np.float32) / 255
    fallen = fallen * 0.75 + np.clip(fallen - gaussian_filter(fallen, 2.4), 0, 1)
    return np.maximum(paint, np.clip(fallen, 0, 1))


def ring(count, rng, low=0.72, high=1.05):
    angle = np.linspace(0, 2 * np.pi, count, endpoint=False) + rng.uniform(-0.2, 0.2, count)
    return np.stack([np.cos(angle), np.sin(angle)], 1) * rng.uniform(low, high, count)[:, None]


def wash(seed):
    """A patch of colour, with a darker one laid into it."""
    rng = np.random.default_rng(seed)
    width, height = size = (1200, 820)
    around = ring(10, rng)
    paint = glazes(np.array([width / 2, height / 2]) + around * [width * 0.31, height * 0.3], size, rng)
    inner = glazes(np.array([width * 0.6, height * 0.42]) + around * [width * 0.16, height * 0.16], size, rng, 26, 0.03)
    paint = 1 - (1 - paint * 0.8) * (1 - inner * 0.7)
    paint = dried(paint, rng)
    paint /= np.percentile(paint, 99.8)
    angle = rng.uniform(0, 2 * np.pi, 15)
    reach = rng.uniform(1.12, 1.42, 15)
    places = np.stack([width / 2 + np.cos(angle) * reach * width * 0.31, height / 2 + np.sin(angle) * reach * height * 0.3], 1)
    return drops(np.clip(paint, 0, 1), places, rng), (1000, 683)


def wide_wash(seed):
    """A breadth of it, from one edge of the page to the other."""
    rng = np.random.default_rng(seed)
    width, height = size = (1600, 900)
    along = np.linspace(-160, width + 160, 13)

    def breadth(top, foot, rough):
        upper = np.stack([along, height * top + rng.normal(0, rough, 13)], 1)
        lower = np.stack([along[::-1], height * foot + rng.normal(0, rough, 13)], 1)
        return np.concatenate([upper, lower])

    paint = glazes(breadth(0.2, 0.8, 27), size, rng, 44, 0.042, 0.36, rng.uniform(0.4, 1.6, 26))
    inner = glazes(breadth(0.34, 0.66, 32), size, rng, 24, 0.04, 0.4, rng.uniform(0.5, 1.7, 26))
    paint = dried(1 - (1 - paint * 0.8) * (1 - inner * 0.6), rng)
    return np.clip(paint / np.percentile(paint, 99.8), 0, 1), (1200, 675)


def brush(seed):
    """One stroke of a flat brush, from left to right, that runs dry on its way."""
    rng = np.random.default_rng(seed)
    width, height = 900, 150
    y, x = np.mgrid[0:height, 0:width]
    along = x / width
    hairs = zoom(rng.normal(0, 1, (height // 6, 5)), (6, width / 5), order=1)[:height, :width]
    hairs = gaussian_filter(hairs, (1.6, 0))
    hairs /= hairs.std()
    middle = height * (0.5 + 0.05 * np.sin(along * 3.4 + 0.4) - 0.04 * along)
    half = height * (0.3 + 0.02 * clouded((height, width), rng, 4, 5, 0.5) - 0.2 * np.clip(along - 0.8, 0, 1))
    body = 1 / (1 + np.exp((np.abs(y - middle) - half) / 2.2))
    body = body / (1 + np.exp(-(x - 44 - 16 * hairs) / 5))
    dry = np.clip((along - 0.34) / 0.66, 0, 1) ** 1.5
    end = 1 / (1 + np.exp((x - width * 0.88 - 62 * hairs) / 12))
    paint = body * end * np.clip(1 - dry * np.clip(hairs * 0.75 + 0.3, 0, 1.3), 0, 1)
    paint = paint * 0.76 + np.clip(body - gaussian_filter(body, 7), 0, 1) * 0.7 * (1 - dry)
    paint = paint * (1 + 0.09 * clouded((height, width), rng, 5, 30, 0.8))
    return np.clip(gaussian_filter(paint, 0.8), 0, 1), (540, 90)


def dab(seed):
    """The brush set down once: a small round, darkest where it dried last."""
    rng = np.random.default_rng(seed)
    size = (480, 480)
    angle = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    lobes = sum(rng.normal(0, 0.05 / k**0.6) * np.cos(k * angle + rng.uniform(0, 6)) for k in range(2, 6))
    outline = 240 + np.stack([np.cos(angle) * 1.04, np.sin(angle) * 0.96], 1) * (168 * (1 + lobes))[:, None]
    paint = glazes(outline, size, rng, 34, 0.06, 0.3, rng.uniform(0.3, 1.2, 40))
    paint = dried(paint, rng, 0.07, 0.2, 0.9)
    return np.clip(paint / np.percentile(paint, 99.7), 0, 1), (240, 240)


def save(name, picture, quality):
    paint, size = picture
    alpha = Image.fromarray((paint * 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    white = Image.new('L', size, 255)
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / 'paint.png'
        Image.merge('RGBA', [white, white, white, alpha]).save(source)
        command = ['avifenc', '-s', '2', '-y', '400', '--qcolor', '60', '--qalpha', str(quality)]
        subprocess.run([*command, source, STYLES / name], check=True, capture_output=True)
    print(f'{name}: {(STYLES / name).stat().st_size / 1024:.1f} KB')


if __name__ == '__main__':
    save('wash-sky.avif', wash(4), 50)
    save('wash-dawn.avif', wash(12), 50)
    save('wash-wide.avif', wide_wash(14), 50)
    save('brush.avif', brush(18), 50)
    save('dab.avif', dab(9), 50)
