"""Cuts the pictures of the stamps (src/stamps) out of the site's paintings.

Run from web/ with Pillow: python3 scripts/stamps.py
Run it again when one of the paintings changes. Each picture is written twice: 360 pixels wide
for the head of an article, and 200 for the lists.
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/stamps/pictures'
# How wide the window of a stamp is for its height (stamps.css).
SHAPE = 8.5 / 9.6
SIZES = {'': 360, '-small': 200}

SKY = 'public/images/summer-sky.webp'
ALBUM = 'src/postcard/summer.webp'
BAY = 'src/observatory/bay.webp'
DESK = 'src/postcard/desk-day.webp'
DESK_AT_NIGHT = 'src/postcard/desk-night.webp'

# From which painting each is cut: the left and upper edge, and the width.
CUTS = {
    'her': (SKY, 1090, 0, 640),
    'gulls': (SKY, 230, 300, 415),
    'lighthouse': (ALBUM, 1215, 180, 395),
    'cosmos': (ALBUM, 0, 520, 372),
    'observatory': (BAY, 5, 440, 425),
    'harbour': (BAY, 1235, 515, 377),
    'sail': (DESK, 880, 108, 292),
    'letters': (DESK, 922, 488, 278),
    'vase': (DESK, 1368, 222, 272),
    'book': (DESK, 795, 644, 262),
    'headphones': (DESK, 80, 602, 298),
    'laptop': (DESK, 335, 352, 345),
    'crescent': (DESK_AT_NIGHT, 940, 8, 385),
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
