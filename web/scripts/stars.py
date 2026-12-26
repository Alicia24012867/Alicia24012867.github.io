#!/usr/bin/env python3
"""Scatter stars over the painting on the homepage and the page for wrong addresses.

    python3 scripts/stars.py

The places are in the same frame as in sky_figure.py. Requires Pillow.
"""

from collections import defaultdict
from pathlib import Path
from random import Random

from PIL import Image, ImageFilter

WEB = Path(__file__).resolve().parent.parent
SIZE = (1536, 1024)


def scatter():
    sky = Image.open(WEB / "public/images/summer-sky.webp").resize(SIZE)
    # The clouds have much more red in them than the open sky does.
    red = sky.getchannel("R").filter(ImageFilter.GaussianBlur(7))
    clear = Image.open(WEB / "src/sky/figure.webp").getchannel("A").resize(SIZE)
    clear = clear.filter(ImageFilter.MinFilter(21))
    random = Random(1701)
    groups = [(random.randrange(1536), random.randrange(300)) for _ in range(9)]
    stars = []
    while len(stars) < 248:
        if random.random() < 0.3:
            x, y = random.choice(groups)
            x, y = round(random.gauss(x, 60)), round(random.gauss(y, 38))
        else:
            x, y = random.randrange(1536), random.randrange(650)
        if not (5 <= x < 1531 and 4 <= y < 650) or clear.getpixel((x, y)) < 250:
            continue
        # The town is on the right. Two gulls fly just below the long vapour trail.
        if (x > 1320 and y > 550) or (460 < x < 595 and 298 < y < 351):
            continue
        light = min(1, (265 - red.getpixel((x, y))) / 135) * (1 - (y / 650) ** 2)
        if 170 < x < 770 and y > 120:
            light *= 0.49
        if random.random() > light or any((x - a) ** 2 + (y - b) ** 2 < 81 for _, a, b in stars):
            continue
        stars.append((light * random.random() ** 3, x, y))
    return sorted(stars, reverse=True)


def draw(stars):
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 1024" width="1536" height="1024">',
        '<radialGradient id="g"><stop stop-color="#deedff" stop-opacity=".28"/>'
        '<stop offset="1" stop-color="#deedff" stop-opacity="0"/></radialGradient>',
        '<g fill="url(#g)">',
    ]
    for _, x, y in stars[:8]:
        svg.append(f'<circle cx="{x}" cy="{y}" r="5"/>')
    svg.append('</g><g stroke="#fff" stroke-linecap="round">')
    # Round ends let stars of like brightness share a path, small enough to stay in the CSS.
    paths = defaultdict(list)
    random = Random(23)
    for light, x, y in stars:
        colour = random.choices(["", "#def", "#fff1df"], [76, 18, 6])[0]
        paths[round(light * 7), colour].append(f"M{x} {y}h0")
    for (level, colour), points in sorted(paths.items()):
        tint = f' stroke="{colour}"' if colour else ""
        width = round(0.75 + 1.65 * level / 7, 2)
        opacity = round(0.32 + 0.62 * level / 7, 2)
        svg.append(f'<path{tint} stroke-width="{width}" opacity="{opacity}" d="{"".join(points)}"/>')
    return "\n".join(svg + ["</g></svg>", ""])


if __name__ == "__main__":
    (WEB / "src/sky/stars.svg").write_text(draw(scatter()), encoding="utf-8")
