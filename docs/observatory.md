# The Observatory

Open `/observatory/` from the words on the star map (`/sky/`). The map uses the public posts and the notes, whose stars open the blog and the wiki. Locked entries stay off the map.

Each piece gets one star. Matching tags take priority over the title, then the section. Tags such as `ngspice`, `ML` and `CUDA` put a piece in Scientific computing, Machine learning and Parallel computing respectively. Other pieces appear in Life & learning. Edit the matching rules in [catalog.ts](../web/src/observatory/catalog.ts). Each constellation shows up to three pieces at a time, newest first. The star index lists all of them.

## Artwork

The [background](../web/src/observatory/lake.webp) is a lake among mountains at night: a little snow, mist on the far shore, white flowers in the corner, and a wide, quiet sky for the star map. Its blues, silver and breath of lavender are those of the homepage by night, and there is no warm colour in it, so that the constellations and the one pale gold button are all that stands out. It took the place of a coast at sunset with an observatory (`bay.webp`) on 2 January 2027. The moon, constellations and lettering are drawn separately by the page.

Codex made it with its built-in image tool from the brief below, and then changed it once: the mountains behind the words in the middle became lower and faded into mist, and the sky got its hazy Milky Way. The homepage's painting and its sea by night went along as references for light and palette. The file is 1672 × 941. A smooth night sky breaks into bands of colour when it is compressed, so it has a fine grain: the same random value on all three channels of a pixel, normally distributed with a deviation of 1.5 levels. Then `cwebp -q 94 -m 6 -sharp_yuv -sns 0 -f 0` wrote it.

On a wide screen the whole picture fills the page. On phones and upright tablets its sky, enlarged, lies behind everything, and its left part lies at the foot of the page. A new picture therefore needs a calm, dark sky down to about two thirds of its height, its subject at the left above the buttons (60 to 80 percent of the height), and nothing bright at the bottom centre. The postcard and its stamp are cut from it too: run [stamps.py](../web/scripts/stamps.py) after a change.

### The brief

A still lake among mountains, long after midnight. The mountains stand in three or four layers, each farther one paler and softer in the mist, the farthest with a little snow that gleams faintly. The lake is as smooth as a mirror and takes up their shapes and a few faint stars. Mood: dreamy, cold and clear, silent, a little lonely, elegant. Very few things, each drawn with care.

Wide landscape 16:9, full bleed. The upper 64 percent is open night sky, evenly dark and calm: only very faint, tiny pinprick stars and one barely visible veil of the Milky Way, growing gently lighter only near the land. The shore lies level at about 79 percent of the height from the top. The mountains are low and calm: one clear peak at the left, its top at 60 percent of the height; lowest in the middle, where nothing stands higher than 75 percent and all fades into mist; a second, paler group at the far right, never higher than 69 percent. At the bottom left corner a few thin blades of reed and white flowers. Bottom centre: nothing but still water in an even, middle to dark tone.

Cool moonlight from an unseen moon beyond the upper right corner. Colour, the most important rule: restrained, cold, almost monochrome, slightly greyed. Ink blue at the top, muted slate blue, moonlit grey blue, pale silver, a breath of lavender, soft white. It must not look like a strong, saturated royal blue, and no warm colour is in it. Refined hand-painted Japanese animation background art, fine clean linework, soft smooth washes, airy gradations, low contrast in the sky. Original work, not after any film, artist, game or real place. No text, signature, watermark, border, people, animals, constellation lines, star charts, large stars, shooting stars or moon.
