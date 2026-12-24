# The desk and the album

The three words under the desk, on `/desk/`, link to `/desk/#laboratory`, `/desk/#journal` and `/desk/#letters`; the addresses they had on the homepage still lead there. Each opens a keyboard-accessible dialog and loads the corresponding code on demand. Escape returns to the desk. [Room.tsx](../web/src/study/Room.tsx) is the dialog that all of them share, with the postcards of the guestbook too: `useRoom` opens the room named in the address, and `Room` says so when its code cannot be fetched.

## Living cover

Visit `/blog/moments/#album`. The painting stays still while a canvas draws the boat, reflection, gulls, petals and sunlight ([coverScene.ts](../web/src/blog/coverScene.ts)). In the night theme it is another painting of the same place, [summer-night.webp](../web/src/blog/summer-night.webp): the lighthouse turns its beam, the boat carries a lantern, and the moon over the water has tonight’s real phase. The scene pauses offscreen or when requested, and honours reduced motion. New photos in the Moments post automatically join the album. The photo links use the date heading and image alt text to find the photograph. Keep that pair unique and stable so saved links continue to work after reordering.

## Experiments

Ocean waves uses a one-dimensional finite difference solver with a sinusoidal boundary and a damping zone. GPU particles illustrates an idealised schedule of 32-thread warps. The sketch classifier trains locally on two examples plus labelled visitor drawings. It uses 144 input values, eight hidden neurons and one output. Closing the laboratory discards this training session.

## Journal

The heart beside a phrase, public article, note or album photograph toggles a bookmark. The desk leads to the journal. Its last page, Stamps, keeps the postmarked stamps of the texts read to their end (see the [README](../README.md#配置与视觉规范)). Entries live in this browser’s local storage under `alicia-pressed-flowers-v1`, and the postmarks under `alicia-read`. They are not synced across devices and will disappear if site data is cleared.

## Letters

Edit the sample correspondence in [letters.ts](../web/src/config/letters.ts). Each entry includes a title, a written date, an opening date and a list of paragraphs. Use YYYY-MM-DD dates. The display changes at midnight in the visitor’s time zone. The static bundle contains the full texts, including future letters. Use only material intended for public release.

## Postcards

Visit `/guestbook/#postcard`, or press “write a postcard” under the title of the guestbook. A visitor picks a stamp, and the front of the card shows the painting it was cut from. The words appear on the back under a pen as they are typed. Stamp it brings the postmark down, and then the card can be emailed, saved or shared.

- [postcards.ts](../web/src/config/postcards.ts) lists the cards: a stamp, and the line under the picture. The lines of the address are there as well. To add a card, name a stamp from `config/stamps.ts` there, and give its painting and the point that must stay in the picture in [paintings.ts](../web/src/postcard/paintings.ts).
- [draw.ts](../web/src/postcard/draw.ts) draws both sides on canvases of 1500×1000, so the card on the page and the saved picture are the same drawing. The words take the largest of nine sizes at which they fit.
- The draft stays in the tab, in session storage under `alicia-postcard`. Email it opens the visitor’s own mail program with the words in the message. Nothing is sent to the site, and nobody but the visitor sees the card until they send it.

## Artwork

Built-in ImageGen created both illustrations. Sharp encoded them as WebP. Two things were done to them by script afterwards:

- [night.py](../web/scripts/night.py) makes the night painting of the coast from the day painting. After changing the coast, look over the moon, the lamp and the horizon at the top of the script, run `python3 scripts/night.py` in `web/`, and keep the same places in `cover.css` and `coverScene.ts`.
- The desk illustrations were cut out again, without the pale haze and the white edges around them, so that they lie on the night theme as well as on the day one.

### [Summer coast](../web/src/blog/summer.webp)

Wide 16:9 original full-bleed cinematic Japanese watercolor anime background painting for the animated opening scene of a seaside memory album. Looking out over a luminous turquoise sea from a hillside garden of airy white cosmos flowers. On the far RIGHT, near x=83%, a lovely slender white lighthouse with a muted red cap on a rocky headland, with little cream cottage and dark blue pines. On the bottom left and lower right, close-up white cosmos, delicate blush pink blossoms, lavender, wild grasses framing the sea; thin wispy stems, wonderfully detailed. Sky fills upper 64 percent, very pale sunlit pearl blue with giant billowing white cumulus clouds tinged pink and gold at the far sides only. The sun is just offscreen on the left, casting a brilliant sparkling road across the waves. Distant hazy islands, pale apricot just above horizon. Central half of composition is airy and open from top to bottom for an album title and a moving sailboat added later. Horizon exactly at 64% height. Bright, dreamy, emotional and nostalgic like the last day of a summer holiday, painterly traditional gouache and watercolor with fine ink detail, soft bloom, luminous pastel cyan blue, marine blues, hints of lemon and peach. No text, absolutely no lettering or borders, no frame, no boats or birds or petals in the air (these will be animated separately), no people, no logos, no book, no UI.

### [Desk illustrations](../web/src/study/shelf.webp)

A horizontal sprite sheet of THREE exquisite, separate, equally sized handpainted watercolor spot illustrations on a transparent background. Very wide landscape 3:1 canvas partitioned into three invisible equal squares. Each object completely contained in its own third, centered vertically and horizontally with plenty of transparent padding on all sides, no overlap between illustrations. LEFT THIRD: a miniature glass round laboratory flask half full of luminous turquoise ocean waves with a tiny white sailboat inside, little gold sparkles and bubbles rising out. MIDDLE THIRD: a closed dusty lavender journal angled slightly on a diagonal, with gold filigree border and actual pressed pink cosmos, blue forget-me-not flowers and delicate green sprigs tied together with thin ribbon lying on top, cream page edges. RIGHT THIRD: charming powder blue curved US-style roadside mailbox on a short wooden post with little raised coral flag and open door, two ivory handwritten envelopes with a red wax seal peeking out, climbing white flowers and greenery winding around its post. Delicate Japanese watercolor illustration, fine ink linework, pastel periwinkle shadows, airy, romantic seaside stationery aesthetic. Rich detail, similar visual weight, readable at small size. NO text, no legible writing, no numbers, no labels, no background, no frame, no drop shadow, no dividers.
