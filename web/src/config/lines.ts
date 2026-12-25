// The library of lines: each time the homepage is opened, one of them is drawn at random and written
// in the sky over the sea (src/lines/). Add a line anywhere in the lists, or take one out; that is
// all there is to do.
// A list may be empty, too.
//
//   'A line of the site itself, which stands without a name.'
//   { text: 'A line by someone', by: 'Who said it', from: 'Where' }
//   { text: '一句中文', by: '作者', from: '出处', english: 'What it says, in English' }
//
// ` / ` in a text begins a new line, as in a verse, and `\u00a0` is a space where none may begin.
// What is quoted is Alicia's or in the public domain, stands word for word as in the work named with
// it, and ends without a full stop where its sentence goes on there. Keep an English line to 132
// characters and an English rendering to 90, so that every line fits the room kept for it;
// tests/lines.test.mjs says when one does not.
export type LibraryLine = string | { text: string; by: string; from?: string; english?: string };

/**
 * Alicia's: from the blog, with the post that each stands in, and from what the wiki and the days
 * behind it are about. The first line that a visitor ever sees is one of these.
 */
export const written: readonly LibraryLine[] = [
  {
    text: 'There is a difference between using a tool and letting it use you.',
    by: 'Alicia',
    from: 'Some thoughts on the use of Artificial Intelligence',
  },
  {
    text: 'In a time when everyone is impatient, we can still find the patience to learn things properly',
    by: 'Alicia',
    from: 'Some thoughts on the use of Artificial Intelligence',
  },
  {
    text: 'To struggle with a problem, to sit with not knowing, to earn the understanding we claim to have.',
    by: 'Alicia',
    from: 'Some thoughts on the use of Artificial Intelligence',
  },
  {
    text: 'After all, the L in LLM is for Language, rather than Logic.',
    by: 'Alicia',
    from: 'Some thoughts on the use of Artificial Intelligence',
  },
  { text: 'See you in the comments, or in my inbox!', by: 'Alicia', from: 'A gift to myself' },
  {
    text: '谢谢你愿意看到这里。',
    by: 'Alicia',
    from: '写在20岁前',
    english: 'Thank you for reading this far.',
  },
  {
    text: '那就是另一个故事了，/ 或许在之后会补上吧。',
    by: 'Alicia',
    from: '写在20岁前',
    english: 'That is another story, and perhaps I will add it later.',
  },
  'When a step fails, a simulator goes back to the last good one and tries something smaller.',
  'The setting says ten tries. The source code quietly allows a hundred.',
  'I learned about pointers in class, and understood them by building a processor.',
  'A name from my textbooks turned out to be a person, and signed my book.',
];

/** The site's own. */
const own: LibraryLine[] = [
  'Logic in code. Poetry in life.',
  'Writing, learning, becoming.',
  'Stay curious. Keep exploring.',
  'One step at a time.',
  'There’s still plenty to explore under this sky.',
  'Clouds never hurry, and yet the sky is always new.',
  'Leave a window open. Ideas travel by wind.',
  'The sea keeps no drafts. It simply tries again.',
  'Some bugs are only the sky asking you to step outside.',
  'A page of wrong turns is still a map.',
  'Save often. Look up oftener.',
  'Every program begins as a wish, written down very carefully.',
  'Not every question needs its answer by tonight.',
  'Small steps leave prints too.',
  'You are early for something wonderful.',
  'The stars have been compiling for billions of years. Take your time.',
  'Read slowly. The good sentences are in no hurry either.',
  'Even the moon takes a month to finish.',
  'A petal does not ask where the wind is going.',
  'Be kind to the beginner you were this morning.',
  'There is a whole ocean in the word why.',
  'Today’s sky will not be repeated. Have a look.',
  'What you learn slowly today, you will one day call intuition.',
  'Loops end. Curiosity is allowed not to.',
  'Somewhere between two commits the tea went cold, and the idea grew warm.',
  'I went out to check on the moon. An hour seems to have gone by.',
  'The first star is the hardest to find. Then the sky fills in.',
  'At the eyepiece, even a little breath can hide a galaxy.',
  'All that way through the dark, and the light lands on your sleeve.',
  'The moon fits neatly between two branches on the walk home.',
  'A telescope is a very good reason to stay up past bedtime.',
  'One light across the bay is someone else reading late.',
  'The lighthouse draws the same line all night. I watch for it anyway.',
  'The tide is coming in. Move the shoes.',
  'A gull has signed the wet sand in a very decisive hand.',
  'I wish I could tuck the sound of this afternoon between two pages.',
  'The photograph kept the light. I remember the wind.',
  'On the back of the photograph, a date in familiar handwriting.',
  'There you are, a little younger, waving from the edge of the frame.',
  'I kept the ticket. It still knows the way home.',
  'Pressed between April and May, a small blue flower.',
  'An old bookmark remembers where you fell asleep.',
  'I opened the book for one sentence and missed my stop.',
  'Leave a little room in the margin for next year’s questions.',
  'A pencil is especially good at changing its mind.',
  'The best part of this proof is the tiny picture in the corner.',
  'Try it with three dots and a piece of string.',
  'Every so often, the answer is hiding in the units.',
  'Draw the axes first. Then decide how far the sky goes.',
  'I found the missing minus sign on the walk to lunch.',
  'A good comment is a small kindness sent ahead in time.',
  'The program ran in a second. I spent the afternoon watching it.',
  'Some days the whole experiment fits on the back of a receipt.',
  'It was a very small bug. We had a long conversation.',
  'Tomorrow, start with the question you nearly erased.',
];

const quoted: LibraryLine[] = [
  {
    text: 'Hope is the thing with feathers / That perches in the soul',
    by: 'Emily Dickinson',
    from: 'Poems',
  },
  {
    text: 'There is no frigate like a book / To take us lands away',
    by: 'Emily Dickinson',
    from: 'Poems',
  },
  { text: 'The brain is wider than the sky', by: 'Emily Dickinson', from: 'Poems' },
  {
    text: 'Exultation is the going / Of an inland soul to sea',
    by: 'Emily Dickinson',
    from: 'Poems',
  },
  {
    text: 'What is blue? the sky is blue / Where the clouds float thro’.',
    by: 'Christina Rossetti',
    from: 'Sing-Song',
  },
  {
    text: 'But when the trees bow down their heads / The wind is passing by.',
    by: 'Christina Rossetti',
    from: 'Sing-Song',
  },
  {
    text: 'To see a World in a Grain of Sand / And a Heaven in a Wild Flower',
    by: 'William Blake',
    from: 'Auguries of Innocence',
  },
  {
    text: 'No bird soars too high if he soars with his own wings.',
    by: 'William Blake',
    from: 'The Marriage of Heaven and Hell',
  },
  {
    text: 'What is now proved was\u00a0once only imagined.',
    by: 'William Blake',
    from: 'The Marriage of Heaven and Hell',
  },
  { text: 'A thing of beauty is a joy for ever', by: 'John Keats', from: 'Endymion' },
  {
    text: 'The poetry of earth is never dead',
    by: 'John Keats',
    from: 'On the Grasshopper and Cricket',
  },
  {
    text: 'If Winter comes, can Spring be far behind?',
    by: 'Percy Bysshe Shelley',
    from: 'Ode to the West Wind',
  },
  {
    text: 'The moving Moon went up the sky, / And no where did abide',
    by: 'Samuel Taylor Coleridge',
    from: 'The Rime of the Ancient Mariner',
  },
  {
    text: 'Nature never did betray / The heart that loved her',
    by: 'William Wordsworth',
    from: 'Tintern Abbey',
  },
  {
    text: 'To strive, to seek, to find, and not to yield.',
    by: 'Alfred Tennyson',
    from: 'Ulysses',
  },
  {
    text: 'Look at the stars! look, look up at the skies!',
    by: 'Gerard Manley Hopkins',
    from: 'The Starlight Night',
  },
  {
    text: 'Blossomed the lovely stars, the forget-me-nots of the angels.',
    by: 'Henry Wadsworth Longfellow',
    from: 'Evangeline',
  },
  {
    text: 'Tread softly because you tread on my dreams.',
    by: 'W. B. Yeats',
    from: 'The Wind Among the Reeds',
  },
  {
    text: 'I will touch a hundred flowers / And not pick one.',
    by: 'Edna St. Vincent Millay',
    from: 'Afternoon on a Hill',
  },
  {
    text: 'The world is so full of a number of things, / I’m sure we should all be as happy as kings.',
    by: 'Robert Louis Stevenson',
    from: 'A Child’s Garden of Verses',
  },
  {
    text: 'I saw you toss the kites on high / And blow the birds about the sky',
    by: 'Robert Louis Stevenson',
    from: 'The Wind',
  },
  {
    text: 'A morning-glory at my window satisfies me / more than the metaphysics of books.',
    by: 'Walt Whitman',
    from: 'Song of Myself',
  },
  { text: 'I am large, I contain multitudes.', by: 'Walt Whitman', from: 'Song of Myself' },
  {
    text: 'If you shed tears when you miss the sun, / you also miss the stars.',
    by: 'Rabindranath Tagore',
    from: 'Stray Birds',
  },
  {
    text: 'The stars are not afraid to appear like fireflies.',
    by: 'Rabindranath Tagore',
    from: 'Stray Birds',
  },
  {
    text: 'Let your life lightly dance on the edges of Time / like dew on the tip of a leaf.',
    by: 'Rabindranath Tagore',
    from: 'The Gardener',
  },
  {
    text: 'If you have built castles in the air, your work need not be lost; that is where they should be. Now put the foundations under them.',
    by: 'Henry David Thoreau',
    from: 'Walden',
  },
  {
    text: 'Heaven is under our feet as well as over our heads.',
    by: 'Henry David Thoreau',
    from: 'Walden',
  },
  { text: 'The sun is but a morning star.', by: 'Henry David Thoreau', from: 'Walden' },
  {
    text: 'The universe is wider than our views of it.',
    by: 'Henry David Thoreau',
    from: 'Walden',
  },
  { text: 'Things do not change; we change.', by: 'Henry David Thoreau', from: 'Walden' },
  { text: 'Hitch your wagon to a star.', by: 'Ralph Waldo Emerson', from: 'Civilization' },
  {
    text: 'Write it on your heart that every day is the best day in the year.',
    by: 'Ralph Waldo Emerson',
    from: 'Works and Days',
  },
  {
    text: 'Nothing great was ever achieved without enthusiasm.',
    by: 'Ralph Waldo Emerson',
    from: 'Circles',
  },
  { text: 'Earth laughs in flowers', by: 'Ralph Waldo Emerson', from: 'Hamatreya' },
  {
    text: 'There was a star danced, and under that was I born.',
    by: 'William Shakespeare',
    from: 'Much Ado About Nothing',
  },
  {
    text: 'In nature’s infinite book of secrecy / A little I can read.',
    by: 'William Shakespeare',
    from: 'Antony and Cleopatra',
  },
  {
    text: 'How far that little candle throws his beams!',
    by: 'William Shakespeare',
    from: 'The Merchant of Venice',
  },
  {
    text: 'The Analytical Engine weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves.',
    by: 'Ada Lovelace',
    from: 'Notes on the Analytical Engine',
  },
  {
    text: 'We especially need imagination in science. It is not all mathematics, nor all logic, but it is somewhat beauty and poetry.',
    by: 'Maria Mitchell',
    from: 'Life, Letters, and Journals',
  },
  {
    text: 'The more we see, the more are we capable of seeing.',
    by: 'Maria Mitchell',
    from: 'Life, Letters, and Journals',
  },
  {
    text: 'Endless forms most beautiful and most wonderful have been, and are being, evolved.',
    by: 'Charles Darwin',
    from: 'On the Origin of Species',
  },
  {
    text: 'They are ill discoverers that think there is no land, when they can see nothing but sea.',
    by: 'Francis Bacon',
    from: 'The Advancement of Learning',
  },
  {
    text: 'Curiosity is, in great and generous minds, the first passion and the last',
    by: 'Samuel Johnson',
    from: 'The Rambler',
  },
  {
    text: 'Curiouser and curiouser!',
    by: 'Lewis Carroll',
    from: 'Alice’s Adventures in Wonderland',
  },
  {
    text: 'It’s no use going back to yesterday, because I was a different person then.',
    by: 'Lewis Carroll',
    from: 'Alice’s Adventures in Wonderland',
  },
  {
    text: 'Why, sometimes I’ve believed as many as six impossible things before breakfast.',
    by: 'Lewis Carroll',
    from: 'Through the Looking-Glass',
  },
  {
    text: 'Isn’t it nice to think that tomorrow is a new day with no mistakes in it yet?',
    by: 'L. M. Montgomery',
    from: 'Anne of Green Gables',
  },
  {
    text: 'I’m not afraid of storms, for I’m learning how to sail my ship.',
    by: 'Louisa May Alcott',
    from: 'Little Women',
  },
  {
    text: 'There is nothing—absolute nothing—half so much worth doing as simply messing about in boats.',
    by: 'Kenneth Grahame',
    from: 'The Wind in the Willows',
  },
  {
    text: 'Second to the right, and straight on till morning.',
    by: 'J. M. Barrie',
    from: 'Peter Pan',
  },
  {
    text: 'We are all in the gutter, but some of us are looking at the stars.',
    by: 'Oscar Wilde',
    from: 'Lady Windermere’s Fan',
  },
  { text: 'I am no bird; and no net ensnares me', by: 'Charlotte Brontë', from: 'Jane Eyre' },
  {
    text: 'If adventures will not befall a young lady in her own village, she must seek them abroad',
    by: 'Jane Austen',
    from: 'Northanger Abbey',
  },
];

const chinese: LibraryLine[] = [
  {
    text: '海上生明月，/ 天涯共此时。',
    by: '张九龄',
    from: '望月怀远',
    english: 'A bright moon rises from the sea; far apart, we share this hour.',
  },
  {
    text: '行到水穷处，/ 坐看云起时。',
    by: '王维',
    from: '终南别业',
    english: 'Walk to where the water ends, then sit and watch the clouds rise.',
  },
  {
    text: '长风破浪会有时，/ 直挂云帆济沧海。',
    by: '李白',
    from: '行路难',
    english: 'A day will come to ride the wind and the waves, my sail among the clouds.',
  },
  {
    text: '落霞与孤鹜齐飞，/ 秋水共长天一色。',
    by: '王勃',
    from: '滕王阁序',
    english: 'The sunset flies beside a lone wild duck; autumn water and long sky are one colour.',
  },
  {
    text: '春江潮水连海平，/ 海上明月共潮生。',
    by: '张若虚',
    from: '春江花月夜',
    english: 'The spring tide runs level with the sea, and the moon is born on the tide.',
  },
  {
    text: '会当凌绝顶，/ 一览众山小。',
    by: '杜甫',
    from: '望岳',
    english: 'One day I will stand on the highest peak, and see how small the mountains are.',
  },
  {
    text: '随风潜入夜，/ 润物细无声。',
    by: '杜甫',
    from: '春夜喜雨',
    english: 'It slips into the night on the wind, and waters everything without a sound.',
  },
  {
    text: '星垂平野阔，/ 月涌大江流。',
    by: '杜甫',
    from: '旅夜书怀',
    english: 'Stars hang low over the wide plain; the moon surges with the great river.',
  },
  {
    text: '晴空一鹤排云上，/ 便引诗情到碧霄。',
    by: '刘禹锡',
    from: '秋词',
    english: 'A crane climbs through the clouds, and takes my poem up into the blue.',
  },
  {
    text: '欲穷千里目，/ 更上一层楼。',
    by: '王之涣',
    from: '登鹳雀楼',
    english: 'To see a thousand miles further, climb one more flight of stairs.',
  },
  {
    text: '醉后不知天在水，/ 满船清梦压星河。',
    by: '唐珙',
    from: '题龙阳县青草湖',
    english: 'The sky lay in the lake; my boat of clear dreams slept on the River of Stars.',
  },
  {
    text: '山重水复疑无路，/ 柳暗花明又一村。',
    by: '陆游',
    from: '游山西村',
    english: 'Hills and streams, and no way through, it seems; then willows, flowers, a village.',
  },
  {
    text: '落红不是无情物，/ 化作春泥更护花。',
    by: '龚自珍',
    from: '己亥杂诗',
    english:
      'Fallen petals are not without feeling: turned to spring earth, they shelter the flowers.',
  },
  {
    text: '问渠那得清如许？/ 为有源头活水来。',
    by: '朱熹',
    from: '观书有感',
    english: 'How does the pond stay so clear? Fresh water keeps coming from its spring.',
  },
  {
    text: '纸上得来终觉浅，/ 绝知此事要躬行。',
    by: '陆游',
    from: '冬夜读书示子聿',
    english: 'What comes from paper always feels shallow; to truly know a thing, do it.',
  },
  {
    text: '路漫漫其修远兮，/ 吾将上下而求索。',
    by: '屈原',
    from: '离骚',
    english: 'Long, long is the road, and far; I will go high and low in search.',
  },
  {
    text: '千里之行，/ 始于足下。',
    by: '老子',
    from: '道德经',
    english: 'A journey of a thousand miles begins beneath your feet.',
  },
  {
    text: '且将新火试新茶，/ 诗酒趁年华。',
    by: '苏轼',
    from: '望江南',
    english: 'Light a new fire, try the new tea; poems and wine, while we are young.',
  },
  {
    text: '但愿人长久，/ 千里共婵娟。',
    by: '苏轼',
    from: '水调歌头',
    english: 'May we live long, and share this lovely moon a thousand miles apart.',
  },
  {
    text: '莫听穿林打叶声，/ 何妨吟啸且徐行。',
    by: '苏轼',
    from: '定风波',
    english: 'Never mind the rain beating through the leaves; why not hum, and walk on slowly?',
  },
  {
    text: '竹外桃花三两枝，/ 春江水暖鸭先知。',
    by: '苏轼',
    from: '惠崇春江晚景',
    english: 'Beyond the bamboo, some peach blossom; the ducks know first that the river is warm.',
  },
  {
    text: '天接云涛连晓雾，/ 星河欲转千帆舞。',
    by: '李清照',
    from: '渔家傲',
    english: 'Sky meets clouds and dawn mist; the Milky Way turns, and a thousand sails dance.',
  },
  {
    text: '明月松间照，/ 清泉石上流。',
    by: '王维',
    from: '山居秋暝',
    english: 'The moon shines down between the pines; a clear spring runs over the stones.',
  },
  {
    text: '人闲桂花落，/ 夜静春山空。',
    by: '王维',
    from: '鸟鸣涧',
    english: 'At rest, I notice the osmanthus fall; the night is still, the spring hills empty.',
  },
  {
    text: '大鹏一日同风起，/ 扶摇直上九万里。',
    by: '李白',
    from: '上李邕',
    english: 'One day the great roc rises with the wind, and climbs it ninety thousand miles.',
  },
  {
    text: '两岸猿声啼不住，/ 轻舟已过万重山。',
    by: '李白',
    from: '早发白帝城',
    english: 'While gibbons call from either bank, the light boat has passed ten thousand hills.',
  },
  {
    text: '知之者不如好之者，/ 好之者不如乐之者。',
    by: '孔子',
    from: '论语',
    english: 'To know it is less than to love it; to love it is less than to delight in it.',
  },
  {
    text: '采菊东篱下，/ 悠然见南山。',
    by: '陶渊明',
    from: '饮酒',
    english: 'Picking chrysanthemums by the eastern fence, at ease, I see the southern hills.',
  },
  {
    text: '忽如一夜春风来，/ 千树万树梨花开。',
    by: '岑参',
    from: '白雪歌送武判官归京',
    english: 'As if a spring wind came overnight: on ten thousand trees, pear blossom.',
  },
  {
    text: '我见青山多妩媚，/ 料青山见我应如是。',
    by: '辛弃疾',
    from: '贺新郎',
    english: 'How lovely the green hills look to me; I expect I look much the same to them.',
  },
];

export const lines: readonly LibraryLine[] = [...written, ...own, ...quoted, ...chinese];
