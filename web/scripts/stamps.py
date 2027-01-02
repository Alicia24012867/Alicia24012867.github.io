"""Cuts the stamps of the postcards (src/postcard) out of the site's paintings.

Run from web/ with Pillow: python3 scripts/stamps.py
Run it again when one of the paintings changes. Each picture is written twice: 360 pixels wide
for the card, and 200 for choosing it.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/postcard/stamps'
# How wide the window of a stamp is for its height (drawStamp in src/postcard/draw.ts).
SHAPE = 8.5 / 9.6
SIZES = {'': 360, '-small': 200}

SKY = 'public/images/summer-sky.webp'
ALBUM = 'src/postcard/summer.webp'
LAKE = 'src/observatory/lake.webp'
DESK = 'src/postcard/desk-day.webp'
DESK_AT_NIGHT = 'src/postcard/desk-night.webp'

# From which painting each is cut: the left and upper edge, and the width.
CUTS = {
    'her': (SKY, 1090, 0, 640),
    'lighthouse': (ALBUM, 1215, 180, 395),
    'observatory': (LAKE, 20, 470, 400),
    'vase': (DESK, 1368, 222, 272),
    'lamp': (DESK_AT_NIGHT, 28, 232, 340),
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for name, (painting, left, top, width) in CUTS.items():
        with Image.open(ROOT / painting) as whole:
            height = round(width / SHAPE)
            if left + width > whole.width or top + height > whole.height:
                raise SystemExit(f'{name} reaches over the edge of {painting}')
            cut = whole.convert('RGB').crop((left, top, left + width, top + height))
        for ending, wide in SIZES.items():
            file = OUT / f'{name}{ending}.webp'
            cut.resize((wide, round(wide / SHAPE)), Image.LANCZOS).save(file, quality=82, method=6)
            total += file.stat().st_size
    print(f'{len(CUTS)} stamps, {total / 1024:.0f} KB in all')


if __name__ == '__main__':
    main()
