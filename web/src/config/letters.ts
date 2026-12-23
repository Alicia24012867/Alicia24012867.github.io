// Public, editable sample letters. The date controls the envelope UI only.
// Keep private writing out of this file and the public site's source.
export const letters = [
  {
    title: 'To my younger self',
    written: '2026-12-23',
    opens: '2026-12-23',
    paragraphs: [
      'Keep the little notebook with the bad drawings. Especially the page where you drew a computer from memory and gave it far too many keys.',
      'Someday you’ll be able to tell a machine exactly what to do. You’ll spend a whole evening making a paper plane fly across a screen, then another evening getting the turn just right.',
      'I thought you’d like to know that we still draw.',
    ],
  },
  {
    title: 'To the one still awake',
    written: '2026-12-23',
    opens: '2026-12-23',
    paragraphs: [
      'Before you close the laptop, leave one good sentence for the morning. Where did the numbers begin to drift? Which assumption would you try changing first?',
      'Then go to the window. There’s a moon up there that you taught a little corner of the internet to draw.',
      'Go see how close you got.',
    ],
  },
  {
    title: 'To me, a year from now',
    written: '2026-12-23',
    opens: '2027-12-23',
    paragraphs: [
      'What did you photograph this year that you almost walked past?',
      'I hope there’s a picture of an ordinary afternoon in the album. A half-finished page, a light on the water, a friend laughing just outside the frame.',
      'If you have a minute, turn the picture over and tell me what it sounded like.',
    ],
  },
];
export function localDay(now: Date) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
