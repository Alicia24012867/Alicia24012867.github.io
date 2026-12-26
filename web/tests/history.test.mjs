import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanEventText,
  curatedFor,
  curatedHistory,
  dayKey,
  dayLabel,
  dayWikiUrl,
  formatYear,
  mergeEvents,
  milestoneFor,
  onThisDayUrl,
  parseOnThisDay,
  pickEvents,
  readStoredEvents,
} from '../src/home/history.ts';

test('calendar helpers format local day keys, labels, years, and Wikipedia URLs', () => {
  const christmas = new Date(2026, 11, 25);
  assert.equal(dayKey(christmas), '12-25');
  assert.equal(dayLabel(christmas), 'December 25');
  assert.equal(dayWikiUrl(christmas), 'https://en.wikipedia.org/wiki/December_25');
  assert.equal(
    onThisDayUrl(christmas),
    'https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected/12/25',
  );
  assert.equal(formatYear(1990), '1990');
  assert.equal(formatYear(-44), '44 BC');
});

test('cleanEventText removes Wikipedia Main Page picture cues cleanly', () => {
  assert.equal(
    cleanEventText('Isaac Newton (pictured) is born in Woolsthorpe , England.'),
    'Isaac Newton is born in Woolsthorpe, England.',
  );
  assert.equal(
    cleanEventText('The James Webb Space Telescope (artist impression shown) launches.'),
    'The James Webb Space Telescope launches.',
  );
});

test('parseOnThisDay validates entries, strips bad URLs, and spreads eras', () => {
  const payload = {
    selected: [
      { year: 0, text: 'Invalid year' },
      { year: 1990, text: '' },
      {
        year: 1991,
        text: 'A short political note.',
        pages: [{ content_urls: { desktop: { page: 'https://evil.example/phish' } } }],
      },
      {
        year: 1990,
        text: 'Tim Berners-Lee tests the World Wide Web (pictured) at CERN.',
        pages: [
          { content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/World_Wide_Web' } } },
        ],
      },
      {
        year: 2021,
        text: 'The James Webb Space Telescope launches into space.',
        pages: [
          {
            content_urls: {
              desktop: { page: 'https://en.wikipedia.org/wiki/James_Webb_Space_Telescope' },
            },
          },
        ],
      },
      {
        year: 1642,
        text: 'Isaac Newton, founder of classical calculus and physics, is born in England.',
        pages: [
          { content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Isaac_Newton' } } },
        ],
      },
    ],
  };
  const items = parseOnThisDay(payload, 3);
  assert.deepEqual(
    items.map((item) => item.year),
    [2021, 1990, 1642],
  );
  assert.equal(items[1].text, 'Tim Berners-Lee tests the World Wide Web at CERN.');
  assert.equal(items[1].url, 'https://en.wikipedia.org/wiki/World_Wide_Web');
  // Non-Wikipedia URLs are dropped rather than trusted.
  const lone = parseOnThisDay({ selected: [payload.selected[2]] }, 3);
  assert.equal(lone.length, 1);
  assert.equal(lone[0].url, undefined);
});

test('mergeEvents preserves curated items, avoids duplicate years, and sorts newest first', () => {
  const primary = [{ year: 1968, text: 'Apollo 8 photographs Earthrise.' }];
  const extra = [
    { year: 1968, text: 'Duplicate year.' },
    { year: 1814, text: 'Treaty of Ghent is signed.' },
    { year: 1997, text: 'Another event.' },
  ];
  assert.deepEqual(
    mergeEvents(primary, extra, 3).map((item) => item.year),
    [1997, 1968, 1814],
  );
});

test('readStoredEvents tolerates malformed storage and pickEvents deduplicates years', () => {
  assert.equal(readStoredEvents(null), undefined);
  assert.equal(readStoredEvents([{ year: 'bad', text: 'nope' }]), undefined);
  assert.deepEqual(
    readStoredEvents([
      { year: 1990, text: 'Web test', url: 'https://en.wikipedia.org/wiki/World_Wide_Web' },
      { year: 1642, text: 'Newton', url: 'javascript:alert(1)' },
    ]),
    [
      { year: 1990, text: 'Web test', url: 'https://en.wikipedia.org/wiki/World_Wide_Web' },
      { year: 1642, text: 'Newton' },
    ],
  );
  assert.equal(
    pickEvents(
      [
        { year: 1990, text: 'First' },
        { year: 1990, text: 'Duplicate' },
      ],
      3,
    ).length,
    1,
  );
});

test('curatedHistory entries are well-formed and December 25 has three verified milestones', () => {
  for (const [key, list] of Object.entries(curatedHistory)) {
    assert.match(key, /^\d{2}-\d{2}$/, key);
    for (const item of list) {
      assert.ok(Number.isInteger(item.year) && item.year !== 0, key);
      assert.ok(item.text.length >= 25, `${key}: ${item.text}`);
      if (item.url) {
        assert.match(item.url, /^https:\/\/en\.wikipedia\.org\/wiki\/[^\s]+$/, item.url);
      }
    }
  }
  assert.equal(curatedFor(new Date(2026, 11, 25)).length, 3);
});

test('a day with several milestones shows one of them, and the next one a year later', () => {
  const day = (year) => new Date(year, 11, 25);
  const all = curatedFor(day(2026));
  const shown = all.map((_, index) => milestoneFor(day(2026 + index)));
  assert.ok(shown.every((items) => items.length === 1));
  assert.deepEqual(new Set(shown.map(([item]) => item.year)), new Set(all.map(({ year }) => year)));
  for (let index = 0; index < 366; index++)
    assert.ok(milestoneFor(new Date(2028, 0, 1 + index)).length <= 1);
});
