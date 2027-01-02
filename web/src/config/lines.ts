// The library of lines: each time the homepage is opened, one of them is drawn at random and written
// in the sky over the sea (src/lines/). Add a line anywhere in the lists, or take one out; that is
// all there is to do.
//
//   { text: 'A line from a famous work', by: 'Who wrote it', from: 'The work' }
//   { text: '一句中文', by: '作者', from: '出处', english: 'What it says, in English' }
//
// ` / ` in a text begins a new line, as in a verse, and `\u00a0` is a space where none may begin.
// Each is from a well-known work or a well-known saying in the public domain. It stands word for word
// as in the work named with it, and ends without a full stop where its sentence goes on there. Keep
// an English line to 132 characters and an English rendering to 90, so that every line fits the room
// kept for it; tests/lines.test.mjs says when one does not.
export interface LibraryLine {
  text: string;
  by: string;
  from: string;
  english?: string;
}

/** Poems and plays, and what the old poets say in English. */
const verse: LibraryLine[] = [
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
    text: 'I’ll tell you how the sun rose, — / A ribbon at a time.',
    by: 'Emily Dickinson',
    from: 'Poems',
  },
  {
    text: 'Not knowing when the dawn will come / I open every door',
    by: 'Emily Dickinson',
    from: 'Poems',
  },
  { text: 'To make a prairie it takes a clover and one bee', by: 'Emily Dickinson', from: 'Poems' },
  {
    text: 'But when the trees bow down their heads / The wind is passing by.',
    by: 'Christina Rossetti',
    from: 'Sing-Song',
  },
  {
    text: 'Does the road wind up-hill all the way? / Yes, to the very end.',
    by: 'Christina Rossetti',
    from: 'Up-Hill',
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
    text: 'Heard melodies are sweet, but those unheard / Are sweeter',
    by: 'John Keats',
    from: 'Ode on a Grecian Urn',
  },
  {
    text: 'Season of mists and mellow fruitfulness, / Close bosom-friend of the maturing sun',
    by: 'John Keats',
    from: 'To Autumn',
  },
  {
    text: 'If Winter comes, can Spring be far behind?',
    by: 'Percy Bysshe Shelley',
    from: 'Ode to the West Wind',
  },
  { text: 'I change, but I cannot die.', by: 'Percy Bysshe Shelley', from: 'The Cloud' },
  {
    text: 'The moving Moon went up the sky, / And no where did abide',
    by: 'Samuel Taylor Coleridge',
    from: 'The Rime of the Ancient Mariner',
  },
  {
    text: 'The fair breeze blew, the white foam flew, / The furrow followed free',
    by: 'Samuel Taylor Coleridge',
    from: 'The Rime of the Ancient Mariner',
  },
  {
    text: 'Nature never did betray / The heart that loved her',
    by: 'William Wordsworth',
    from: 'Tintern Abbey',
  },
  {
    text: 'My heart leaps up when I behold / A Rainbow in the sky',
    by: 'William Wordsworth',
    from: 'Poems, in Two Volumes',
  },
  {
    text: 'There is a rapture on the lonely shore, / There is society where none intrudes',
    by: 'Lord Byron',
    from: 'Childe Harold’s Pilgrimage',
  },
  {
    text: 'She walks in Beauty, like the night / Of cloudless climes and starry skies',
    by: 'Lord Byron',
    from: 'Hebrew Melodies',
  },
  {
    text: 'To strive, to seek, to find, and not to yield.',
    by: 'Alfred Tennyson',
    from: 'Ulysses',
  },
  {
    text: 'To follow knowledge, like a sinking star, / Beyond the utmost bound of human thought.',
    by: 'Alfred Tennyson',
    from: 'Ulysses',
  },
  { text: 'I am a part of all that I have met', by: 'Alfred Tennyson', from: 'Ulysses' },
  {
    text: 'Ah, but a man’s reach should exceed his grasp, / Or what’s a heaven for?',
    by: 'Robert Browning',
    from: 'Andrea del Sarto',
  },
  {
    text: 'The sea is calm to-night. / The tide is full, the moon lies fair',
    by: 'Matthew Arnold',
    from: 'Dover Beach',
  },
  {
    text: 'I will go back to the great sweet mother, / Mother and lover of men, the sea.',
    by: 'Algernon Charles Swinburne',
    from: 'The Triumph of Time',
  },
  {
    text: 'Thou canst not stir a flower / Without troubling of a star',
    by: 'Francis Thompson',
    from: 'The Mistress of Vision',
  },
  {
    text: 'Look at the stars! look, look up at the skies!',
    by: 'Gerard Manley Hopkins',
    from: 'The Starlight Night',
  },
  { text: 'Glory be to God for dappled things', by: 'Gerard Manley Hopkins', from: 'Pied Beauty' },
  {
    text: 'There lives the dearest freshness deep down things',
    by: 'Gerard Manley Hopkins',
    from: 'God’s Grandeur',
  },
  {
    text: 'Loveliest of trees, the cherry now / Is hung with bloom along the bough',
    by: 'A. E. Housman',
    from: 'A Shropshire Lad',
  },
  {
    text: 'From far, from eve and morning / And yon twelve-winded sky',
    by: 'A. E. Housman',
    from: 'A Shropshire Lad',
  },
  {
    text: 'Tread softly because you tread on my dreams.',
    by: 'W. B. Yeats',
    from: 'The Wind Among the Reeds',
  },
  {
    text: 'The silver apples of the moon, / The golden apples of the sun.',
    by: 'W. B. Yeats',
    from: 'The Wind Among the Reeds',
  },
  {
    text: 'Home is the sailor, home from sea, / And the hunter home from the hill.',
    by: 'Robert Louis Stevenson',
    from: 'Requiem',
  },
  {
    text: 'And all I ask is a tall ship and a star to steer her by',
    by: 'John Masefield',
    from: 'Sea-Fever',
  },
  {
    text: 'We are the music makers, / And we are the dreamers of dreams',
    by: 'Arthur O’Shaughnessy',
    from: 'Ode',
  },
  {
    text: 'I have loved the stars too truly to be fearful of the night.',
    by: 'Sarah Williams',
    from: 'The Old Astronomer',
  },
  {
    text: 'What is this life if, full of care, / We have no time to stand and stare.',
    by: 'W. H. Davies',
    from: 'Leisure',
  },
  {
    text: 'Not I, not I, but the wind that blows through me!',
    by: 'D. H. Lawrence',
    from: 'Look! We Have Come Through!',
  },
  {
    text: 'Annihilating all that’s made / To a green Thought in a green Shade.',
    by: 'Andrew Marvell',
    from: 'The Garden',
  },
  {
    text: 'The mind is its own place, and in itself / Can make a Heaven of Hell, a Hell of Heaven.',
    by: 'John Milton',
    from: 'Paradise Lost',
  },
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
    text: 'We are such stuff / As dreams are made on',
    by: 'William Shakespeare',
    from: 'The Tempest',
  },
  {
    text: 'The isle is full of noises, / Sounds, and sweet airs, that give delight, and hurt not.',
    by: 'William Shakespeare',
    from: 'The Tempest',
  },
  {
    text: 'I could be bounded in a nutshell, and count myself a king of infinite space',
    by: 'William Shakespeare',
    from: 'Hamlet',
  },
  {
    text: 'There are more things in heaven and earth, Horatio, / Than are dreamt of in your philosophy.',
    by: 'William Shakespeare',
    from: 'Hamlet',
  },
  {
    text: 'Tongues in trees, books in the running brooks, / Sermons in stones, and good in everything.',
    by: 'William Shakespeare',
    from: 'As You Like It',
  },
  {
    text: 'Things won are done; joy’s soul lies in the doing.',
    by: 'William Shakespeare',
    from: 'Troilus and Cressida',
  },
  {
    text: 'A little learning is a dang’rous thing; / Drink deep, or taste not the Pierian spring.',
    by: 'Alexander Pope',
    from: 'An Essay on Criticism',
  },
  {
    text: 'True ease in writing comes from art, not chance, / As those move easiest who have learn’d to dance.',
    by: 'Alexander Pope',
    from: 'An Essay on Criticism',
  },
  {
    text: 'And gladly wolde he lerne, and gladly teche.',
    by: 'Geoffrey Chaucer',
    from: 'The Canterbury Tales',
  },
  {
    text: 'Imagination! who can sing thy force? / Or who describe the swiftness of thy course?',
    by: 'Phillis Wheatley',
    from: 'On Imagination',
  },
  {
    text: 'Blossomed the lovely stars, the forget-me-nots of the angels.',
    by: 'Henry Wadsworth Longfellow',
    from: 'Evangeline',
  },
  {
    text: 'The little waves, with their soft, white hands, / Efface the footprints in the sands',
    by: 'Henry Wadsworth Longfellow',
    from: 'The Tide Rises, the Tide Falls',
  },
  {
    text: 'All that we see or seem / Is but a dream within a dream.',
    by: 'Edgar Allan Poe',
    from: 'A Dream within a Dream',
  },
  {
    text: 'A morning-glory at my window satisfies me / more than the metaphysics of books.',
    by: 'Walt Whitman',
    from: 'Song of Myself',
  },
  { text: 'I am large, I contain multitudes.', by: 'Walt Whitman', from: 'Song of Myself' },
  {
    text: 'I believe a leaf of grass is no less than the journey work of the stars',
    by: 'Walt Whitman',
    from: 'Song of Myself',
  },
  {
    text: 'Look’d up in perfect silence at the stars.',
    by: 'Walt Whitman',
    from: 'When I Heard the Learn’d Astronomer',
  },
  {
    text: 'Afoot and light-hearted I take to the open road',
    by: 'Walt Whitman',
    from: 'Song of the Open Road',
  },
  {
    text: 'To me every hour of the light and dark is a miracle',
    by: 'Walt Whitman',
    from: 'Miracles',
  },
  {
    text: 'I will touch a hundred flowers / And not pick one.',
    by: 'Edna St. Vincent Millay',
    from: 'Afternoon on a Hill',
  },
  {
    text: 'O world, I cannot hold thee close enough!',
    by: 'Edna St. Vincent Millay',
    from: 'God’s World',
  },
  {
    text: 'The world stands out on either side / No wider than the heart is wide',
    by: 'Edna St. Vincent Millay',
    from: 'Renascence',
  },
  {
    text: 'We were very tired, we were very merry— / We had gone back and forth all night on the ferry.',
    by: 'Edna St. Vincent Millay',
    from: 'Recuerdo',
  },
  { text: 'Life has loveliness to sell', by: 'Sara Teasdale', from: 'Barter' },
  {
    text: 'I took the one less traveled by, / And that has made all the difference.',
    by: 'Robert Frost',
    from: 'The Road Not Taken',
  },
  {
    text: 'The woods are lovely, dark and deep. / But I have promises to keep',
    by: 'Robert Frost',
    from: 'Stopping by Woods on a Snowy Evening',
  },
  { text: 'The fog comes / on little cat feet.', by: 'Carl Sandburg', from: 'Fog' },
  {
    text: 'My soul has grown deep like the rivers.',
    by: 'Langston Hughes',
    from: 'The Negro Speaks of Rivers',
  },
  {
    text: 'Do I dare / Disturb the universe?',
    by: 'T. S. Eliot',
    from: 'The Love Song of J. Alfred Prufrock',
  },
  {
    text: 'There are two ways of spreading light: to be / The candle or the mirror that reflects it.',
    by: 'Edith Wharton',
    from: 'Vesalius in Zante',
  },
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
    text: '“What language is thine, O sea?” / “The language of eternal question.”',
    by: 'Rabindranath Tagore',
    from: 'Stray Birds',
  },
  {
    text: 'If you shut your door to all errors truth will be shut out.',
    by: 'Rabindranath Tagore',
    from: 'Stray Birds',
  },
  {
    text: 'Let your life lightly dance on the edges of Time / like dew on the tip of a leaf.',
    by: 'Rabindranath Tagore',
    from: 'The Gardener',
  },
  {
    text: 'Where the mind is without fear and the head is held high',
    by: 'Rabindranath Tagore',
    from: 'Gitanjali',
  },
  { text: 'Work is love made visible.', by: 'Kahlil Gibran', from: 'The Prophet' },
  {
    text: 'Let there be spaces in your togetherness, / And let the winds of the heavens dance between you.',
    by: 'Kahlil Gibran',
    from: 'The Prophet',
  },
  {
    text: 'Forget not that the earth delights to feel your bare feet and the winds long to play with your hair.',
    by: 'Kahlil Gibran',
    from: 'The Prophet',
  },
  {
    text: 'Awake! for Morning in the Bowl of Night / Has flung the Stone that puts the Stars to Flight',
    by: 'Omar Khayyám',
    from: 'Rubáiyát',
  },
  {
    text: 'Old pond — frogs jumping in — sound of water.',
    by: 'Matsuo Bashō',
    from: 'in Lafcadio Hearn’s translation',
  },
  { text: 'I do not think to touch the sky with my two arms.', by: 'Sappho', from: 'Fragments' },
  {
    text: 'There is a time for making speeches, and a time for going to bed',
    by: 'Homer',
    from: 'The Odyssey',
  },
  {
    text: 'Happy, who had the skill to understand / Nature’s hid causes',
    by: 'Virgil',
    from: 'Georgics',
  },
  {
    text: 'Come now, have courage to be wise: begin: / You’re halfway over when you once plunge in',
    by: 'Horace',
    from: 'Epistles',
  },
  { text: 'All things are ever changing; nothing perishes.', by: 'Ovid', from: 'Metamorphoses' },
  { text: 'Thence we came forth to rebehold the stars.', by: 'Dante Alighieri', from: 'Inferno' },
  {
    text: 'The Love which moves the sun and the other stars.',
    by: 'Dante Alighieri',
    from: 'Paradiso',
  },
  {
    text: 'My worthy friend, gray are all theories, / And green alone Life’s golden tree.',
    by: 'Johann Wolfgang von Goethe',
    from: 'Faust',
  },
  {
    text: 'All the rivers run into the sea; yet the sea is not full',
    by: 'Ecclesiastes',
    from: 'The King James Bible',
  },
  {
    text: 'Truly the light is sweet, and a pleasant thing it is for the eyes to behold the sun',
    by: 'Ecclesiastes',
    from: 'The King James Bible',
  },
  {
    text: 'For, lo, the winter is past, the rain is over and gone',
    by: 'The Song of Solomon',
    from: 'The King James Bible',
  },
];

/** Novels, essays and philosophy. */
const prose: LibraryLine[] = [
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
    text: 'If the stars should appear one night in a thousand years, how would men believe and adore',
    by: 'Ralph Waldo Emerson',
    from: 'Nature',
  },
  {
    text: 'Very early I knew that the only object in life was to grow.',
    by: 'Margaret Fuller',
    from: 'Memoirs',
  },
  {
    text: 'Curiosity is, in great and generous minds, the first passion and the last',
    by: 'Samuel Johnson',
    from: 'The Rambler',
  },
  {
    text: 'Knowledge is of two kinds. We know a subject ourselves, or we know where we can find information upon it.',
    by: 'Samuel Johnson',
    from: 'Boswell’s Life of Johnson',
  },
  {
    text: 'Digressions, incontestably, are the sunshine;—they are the life, the soul of reading!',
    by: 'Laurence Sterne',
    from: 'Tristram Shandy',
  },
  {
    text: 'The winds and waves are always on the side of the ablest navigators.',
    by: 'Edward Gibbon',
    from: 'The Decline and Fall of the Roman Empire',
  },
  {
    text: 'We have it in our power to begin the world over again.',
    by: 'Thomas Paine',
    from: 'Common Sense',
  },
  {
    text: 'If adventures will not befall a young lady in her own village, she must seek them abroad',
    by: 'Jane Austen',
    from: 'Northanger Abbey',
  },
  { text: 'What are men to rocks and mountains?', by: 'Jane Austen', from: 'Pride and Prejudice' },
  {
    text: 'Till this moment, I never knew myself.',
    by: 'Jane Austen',
    from: 'Pride and Prejudice',
  },
  { text: 'I am no bird; and no net ensnares me', by: 'Charlotte Brontë', from: 'Jane Eyre' },
  {
    text: 'I’ve dreamt in my life dreams that have stayed with me ever after, and changed my ideas',
    by: 'Emily Brontë',
    from: 'Wuthering Heights',
  },
  {
    text: 'Nothing contributes so much to tranquillise the mind as a steady purpose',
    by: 'Mary Shelley',
    from: 'Frankenstein',
  },
  {
    text: 'What do we live for, if it is not to make life less difficult to each other?',
    by: 'George Eliot',
    from: 'Middlemarch',
  },
  {
    text: 'It is a narrow mind which cannot look at a subject from various points of view.',
    by: 'George Eliot',
    from: 'Middlemarch',
  },
  {
    text: 'The growing good of the world is partly dependent on unhistoric acts',
    by: 'George Eliot',
    from: 'Middlemarch',
  },
  {
    text: 'There is nothing in the world so irresistibly contagious as laughter and good-humour.',
    by: 'Charles Dickens',
    from: 'A Christmas Carol',
  },
  {
    text: 'We are all in the gutter, but some of us are looking at the stars.',
    by: 'Oscar Wilde',
    from: 'Lady Windermere’s Fan',
  },
  {
    text: 'The truth is rarely pure and never simple.',
    by: 'Oscar Wilde',
    from: 'The Importance of Being Earnest',
  },
  {
    text: 'To burn always with this hard, gemlike flame, to maintain this ecstasy, is success in life.',
    by: 'Walter Pater',
    from: 'The Renaissance',
  },
  {
    text: 'Have nothing in your houses that you do not know to be useful or believe to be beautiful.',
    by: 'William Morris',
    from: 'Hopes and Fears for Art',
  },
  {
    text: 'It is a strange thing how little in general people know about the sky.',
    by: 'John Ruskin',
    from: 'Modern Painters',
  },
  {
    text: 'The greatest thing a human soul ever does in this world is to see something, and tell what it saw in a plain way.',
    by: 'John Ruskin',
    from: 'Modern Painters',
  },
  {
    text: 'Give me the clear blue sky over my head, and the green turf beneath my feet, a winding road before me',
    by: 'William Hazlitt',
    from: 'On Going a Journey',
  },
  {
    text: 'I love to lose myself in other men’s minds. When I am not walking, I am reading',
    by: 'Charles Lamb',
    from: 'Last Essays of Elia',
  },
  {
    text: 'To travel hopefully is a better thing than to arrive, and the true success is to labour.',
    by: 'Robert Louis Stevenson',
    from: 'El Dorado',
  },
  {
    text: 'For my part, I travel not to go anywhere, but to go. I travel for travel’s sake. The great affair is to move',
    by: 'Robert Louis Stevenson',
    from: 'Travels with a Donkey',
  },
  {
    text: 'It is a capital mistake to theorise before one has data.',
    by: 'Arthur Conan Doyle',
    from: 'The Adventures of Sherlock Holmes',
  },
  {
    text: 'It has long been an axiom of mine that the little things are infinitely the most important.',
    by: 'Arthur Conan Doyle',
    from: 'The Adventures of Sherlock Holmes',
  },
  {
    text: 'When you have eliminated the impossible whatever remains, however improbable, must be the truth',
    by: 'Arthur Conan Doyle',
    from: 'The Sign of the Four',
  },
  { text: 'We learn from failure, not from success!', by: 'Bram Stoker', from: 'Dracula' },
  {
    text: 'There is no intelligence where there is no change and no need of change.',
    by: 'H. G. Wells',
    from: 'The Time Machine',
  },
  {
    text: 'I don’t like work—no man does—but I like what is in the work—the chance to find yourself.',
    by: 'Joseph Conrad',
    from: 'Heart of Darkness',
  },
  {
    text: 'An adventure is only an inconvenience rightly considered.',
    by: 'G. K. Chesterton',
    from: 'All Things Considered',
  },
  {
    text: 'The world will never starve for want of wonders; but only for want of wonder.',
    by: 'G. K. Chesterton',
    from: 'Tremendous Trifles',
  },
  {
    text: 'You see things; and you say ‘Why?’ But I dream things that never were; and I say ‘Why not?’',
    by: 'George Bernard Shaw',
    from: 'Back to Methuselah',
  },
  {
    text: 'Only connect the prose and the passion, and both will be exalted',
    by: 'E. M. Forster',
    from: 'Howards End',
  },
  {
    text: 'Mrs. Dalloway said she would buy the flowers herself.',
    by: 'Virginia Woolf',
    from: 'Mrs. Dalloway',
  },
  {
    text: 'Lock up your libraries if you like; but there is no gate, no lock, no bolt, that you can set upon the freedom of my mind.',
    by: 'Virginia Woolf',
    from: 'A Room of One’s Own',
  },
  {
    text: 'One cannot think well, love well, sleep well, if one has not dined well.',
    by: 'Virginia Woolf',
    from: 'A Room of One’s Own',
  },
  {
    text: 'The heaventree of stars hung with humid nightblue fruit.',
    by: 'James Joyce',
    from: 'Ulysses',
  },
  {
    text: 'A man of genius makes no mistakes. His errors are volitional and are the portals of discovery.',
    by: 'James Joyce',
    from: 'Ulysses',
  },
  {
    text: 'It is not down in any map; true places never are.',
    by: 'Herman Melville',
    from: 'Moby-Dick',
  },
  {
    text: 'I know not all that may be coming, but be it what it will, I’ll go to it laughing.',
    by: 'Herman Melville',
    from: 'Moby-Dick',
  },
  { text: 'Meditation and water are wedded for ever.', by: 'Herman Melville', from: 'Moby-Dick' },
  {
    text: 'I am tormented with an everlasting itch for things remote.',
    by: 'Herman Melville',
    from: 'Moby-Dick',
  },
  {
    text: 'It’s lovely to live on a raft.',
    by: 'Mark Twain',
    from: 'Adventures of Huckleberry Finn',
  },
  {
    text: 'I’m not afraid of storms, for I’m learning how to sail my ship.',
    by: 'Louisa May Alcott',
    from: 'Little Women',
  },
  { text: 'Hope and keep busy', by: 'Louisa May Alcott', from: 'Little Women' },
  {
    text: 'The voice of the sea is seductive; never ceasing, whispering, clamoring, murmuring, inviting the soul to wander',
    by: 'Kate Chopin',
    from: 'The Awakening',
  },
  {
    text: 'The bird that would soar above the level plain of tradition and prejudice must have strong wings.',
    by: 'Kate Chopin',
    from: 'The Awakening',
  },
  {
    text: 'That is happiness; to be dissolved into something complete and great.',
    by: 'Willa Cather',
    from: 'My Ántonia',
  },
  {
    text: 'There are some things you learn best in calm, and some in storm.',
    by: 'Willa Cather',
    from: 'The Song of the Lark',
  },
  {
    text: 'So we beat on, boats against the current, borne back ceaselessly into the past.',
    by: 'F. Scott Fitzgerald',
    from: 'The Great Gatsby',
  },
  {
    text: 'I had that familiar conviction that life was beginning over again with the summer.',
    by: 'F. Scott Fitzgerald',
    from: 'The Great Gatsby',
  },
  {
    text: 'Try to be one of the people on whom nothing is lost!',
    by: 'Henry James',
    from: 'The Art of Fiction',
  },
  {
    text: 'When you sell a man a book you don’t sell him just twelve ounces of paper and ink and glue—you sell him a whole new life.',
    by: 'Christopher Morley',
    from: 'Parnassus on Wheels',
  },
  {
    text: 'Every now and then a man’s mind is stretched by a new idea or sensation, and never shrinks back to its former dimensions.',
    by: 'Oliver Wendell Holmes',
    from: 'The Autocrat of the Breakfast-Table',
  },
  {
    text: 'Everything has its wonders, even darkness and silence',
    by: 'Helen Keller',
    from: 'The Story of My Life',
  },
  {
    text: 'When we try to pick out anything by itself, we find it hitched to everything else in the universe.',
    by: 'John Muir',
    from: 'My First Summer in the Sierra',
  },
  {
    text: 'Everybody needs beauty as well as bread, places to play in and pray in',
    by: 'John Muir',
    from: 'The Yosemite',
  },
  {
    text: 'How was it I did not see that lofty sky before? And how happy I am to have found it at last!',
    by: 'Leo Tolstoy',
    from: 'War and Peace',
  },
  {
    text: 'Patience and time are my warriors, my champions',
    by: 'Leo Tolstoy',
    from: 'War and Peace',
  },
  {
    text: 'It was a wonderful night, such a night as is only possible when we are young, dear reader.',
    by: 'Fyodor Dostoevsky',
    from: 'White Nights',
  },
  {
    text: 'We shall rest. We shall hear the angels. We shall see heaven shining like a jewel.',
    by: 'Anton Chekhov',
    from: 'Uncle Vanya',
  },
  {
    text: 'Where the telescope ends, the microscope begins.',
    by: 'Victor Hugo',
    from: 'Les Misérables',
  },
  {
    text: 'The sea is everything. It covers seven-tenths of the terrestrial globe. Its breath is pure and healthy.',
    by: 'Jules Verne',
    from: 'Twenty Thousand Leagues Under the Sea',
  },
  {
    text: 'Science, my lad, has been built upon many errors; but they are errors which it was good to fall into, for they led to the truth.',
    by: 'Jules Verne',
    from: 'Journey to the Centre of the Earth',
  },
  {
    text: 'The whole art of teaching is only the art of awakening the natural curiosity of young minds',
    by: 'Anatole France',
    from: 'The Crime of Sylvestre Bonnard',
  },
  {
    text: 'He who reads much and travels much sees and knows a great deal.',
    by: 'Miguel de Cervantes',
    from: 'Don Quixote',
  },
  {
    text: 'When I play with my cat who knows whether I do not make her more sport than she makes me?',
    by: 'Michel de Montaigne',
    from: 'Essays',
  },
  {
    text: 'I have here only made a nosegay of foreign flowers, having furnished nothing of my own but the thread to tie them.',
    by: 'Michel de Montaigne',
    from: 'Essays',
  },
  {
    text: 'Let us dream of evanescence, and linger in the beautiful foolishness of things.',
    by: 'Okakura Kakuzō',
    from: 'The Book of Tea',
  },
  {
    text: 'Meanwhile, let us have a sip of tea. The afternoon glow is brightening the bamboos, the fountains are bubbling with delight',
    by: 'Okakura Kakuzō',
    from: 'The Book of Tea',
  },
  {
    text: 'No man is an island, entire of itself',
    by: 'John Donne',
    from: 'Devotions upon Emergent Occasions',
  },
  {
    text: 'You never enjoy the world aright, till the Sea itself floweth in your veins',
    by: 'Thomas Traherne',
    from: 'Centuries of Meditations',
  },
  {
    text: 'We carry with us the wonders we seek without us',
    by: 'Thomas Browne',
    from: 'Religio Medici',
  },
  {
    text: 'Life is a pure flame, and we live by an invisible sun within us.',
    by: 'Thomas Browne',
    from: 'Hydriotaphia',
  },
  {
    text: 'Reading maketh a full man; conference a ready man; and writing an exact man.',
    by: 'Francis Bacon',
    from: 'Of Studies',
  },
  {
    text: 'The beginning is the most important part of any work',
    by: 'Plato',
    from: 'The Republic',
  },
  {
    text: 'Astronomy compels the soul to look upwards and leads us from this world to another.',
    by: 'Plato',
    from: 'The Republic',
  },
  { text: 'All men by nature desire to know.', by: 'Aristotle', from: 'Metaphysics' },
  { text: 'The sun is new every day.', by: 'Heraclitus', from: 'Fragments' },
  {
    text: 'You cannot step twice into the same rivers; for fresh waters are ever flowing in upon you.',
    by: 'Heraclitus',
    from: 'Fragments',
  },
  {
    text: 'Look within. Within is the fountain of good, and it will ever bubble up, if thou wilt ever dig.',
    by: 'Marcus Aurelius',
    from: 'Meditations',
  },
  {
    text: 'Look round at the courses of the stars, as if thou wert going along with them',
    by: 'Marcus Aurelius',
    from: 'Meditations',
  },
  {
    text: 'What then is time? If no one asks me, I know: if I wish to explain it to one that asketh, I know not',
    by: 'Augustine',
    from: 'Confessions',
  },
  {
    text: 'Even by the falling of water-drops a water-pot is filled',
    by: 'The Buddha',
    from: 'Dhammapada',
  },
  {
    text: 'To be possessed of a vigorous mind is not enough; the prime requisite is rightly to apply it.',
    by: 'René Descartes',
    from: 'Discourse on the Method',
  },
  {
    text: 'The eternal silence of these infinite spaces frightens me.',
    by: 'Blaise Pascal',
    from: 'Pensées',
  },
  {
    text: 'The heart has its reasons, which reason does not know.',
    by: 'Blaise Pascal',
    from: 'Pensées',
  },
  {
    text: 'Man is but a reed, the most feeble thing in nature; but he is a thinking reed.',
    by: 'Blaise Pascal',
    from: 'Pensées',
  },
  {
    text: 'The starry heavens above and the moral law within',
    by: 'Immanuel Kant',
    from: 'Critique of Practical Reason',
  },
  {
    text: 'Thoughts without content are void; intuitions without conceptions, blind.',
    by: 'Immanuel Kant',
    from: 'Critique of Pure Reason',
  },
  {
    text: 'One must still have chaos in one, to give birth to a dancing star.',
    by: 'Friedrich Nietzsche',
    from: 'Thus Spake Zarathustra',
  },
  {
    text: 'The art of being wise is the art of knowing what to overlook.',
    by: 'William James',
    from: 'The Principles of Psychology',
  },
  {
    text: 'Why, sometimes I’ve believed as many as six impossible things before breakfast.',
    by: 'Lewis Carroll',
    from: 'Through the Looking-Glass',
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
];

/** Science, and the machines that compute. */
const science: LibraryLine[] = [
  {
    text: 'The Analytical Engine weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves.',
    by: 'Ada Lovelace',
    from: 'Notes on the Analytical Engine',
  },
  {
    text: 'The Analytical Engine has no pretensions whatever to originate anything. It can do whatever we know how to order it to perform.',
    by: 'Ada Lovelace',
    from: 'Notes on the Analytical Engine',
  },
  {
    text: 'In almost every computation a great variety of arrangements for the succession of the processes is possible',
    by: 'Ada Lovelace',
    from: 'Notes on the Analytical Engine',
  },
  {
    text: 'As soon as an Analytical Engine exists, it will necessarily guide the future course of the science.',
    by: 'Charles Babbage',
    from: 'Passages from the Life of a Philosopher',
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
    text: 'It seems to me that the poet has only to perceive that which others do not perceive, to look deeper than others look.',
    by: 'Sofia Kovalevskaya',
    from: 'Her Recollections of Childhood',
  },
  {
    text: 'The glowing tubes looked like faint, fairy lights.',
    by: 'Marie Curie',
    from: 'Autobiographical Notes',
  },
  {
    text: 'Endless forms most beautiful and most wonderful have been, and are being, evolved.',
    by: 'Charles Darwin',
    from: 'On the Origin of Species',
  },
  {
    text: 'A man who dares to waste one hour of time has not discovered the value of life.',
    by: 'Charles Darwin',
    from: 'Life and Letters',
  },
  {
    text: 'Sit down before fact as a little child, be prepared to give up every preconceived notion',
    by: 'T. H. Huxley',
    from: 'Letter to Charles Kingsley',
  },
  {
    text: 'The great tragedy of Science—the slaying of a beautiful hypothesis by an ugly fact',
    by: 'T. H. Huxley',
    from: 'Biogenesis and Abiogenesis',
  },
  {
    text: 'Nothing is too wonderful to be true, if it be consistent with the laws of nature',
    by: 'Michael Faraday',
    from: 'Life and Letters',
  },
  {
    text: 'They are ill discoverers that think there is no land, when they can see nothing but sea.',
    by: 'Francis Bacon',
    from: 'The Advancement of Learning',
  },
  {
    text: 'The great ocean of truth lay all undiscovered before me.',
    by: 'Isaac Newton',
    from: 'Life of Sir Isaac Newton',
  },
  {
    text: 'By the means of Telescopes, there is nothing so far distant but may be represented to our view',
    by: 'Robert Hooke',
    from: 'Micrographia',
  },
  { text: 'The sun does not move.', by: 'Leonardo da Vinci', from: 'Notebooks' },
  {
    text: 'Those who are in love with practice without knowledge are like the sailor who gets into a ship without rudder or compass',
    by: 'Leonardo da Vinci',
    from: 'Notebooks',
  },
  {
    text: 'I, who had ambition not only to go farther than any one had been before, but as far as it was possible for man to go',
    by: 'James Cook',
    from: 'A Voyage Towards the South Pole',
  },
  {
    text: 'The harmony of the world is made manifest in Form and Number',
    by: 'D’Arcy Thompson',
    from: 'On Growth and Form',
  },
  {
    text: 'We have found a strange foot-print on the shores of the unknown.',
    by: 'Arthur Eddington',
    from: 'Space, Time and Gravitation',
  },
  {
    text: 'Perhaps some day in the dim future it will be possible to advance the computations faster than the weather advances',
    by: 'Lewis Fry Richardson',
    from: 'Weather Prediction by Numerical Process',
  },
  {
    text: 'Big whirls have little whirls that feed on their velocity, and little whirls have lesser whirls and so on to viscosity',
    by: 'Lewis Fry Richardson',
    from: 'Weather Prediction by Numerical Process',
  },
  {
    text: 'Civilization advances by extending the number of important operations which we can perform without thinking about them.',
    by: 'Alfred North Whitehead',
    from: 'An Introduction to Mathematics',
  },
  {
    text: 'Mathematics, rightly viewed, possesses not only truth, but supreme beauty',
    by: 'Bertrand Russell',
    from: 'Mysticism and Logic',
  },
  {
    text: 'Thought is only a gleam in the midst of a long night. But it is this gleam which is everything.',
    by: 'Henri Poincaré',
    from: 'The Value of Science',
  },
  {
    text: 'Mathematics is the art of giving the same name to different things.',
    by: 'Henri Poincaré',
    from: 'Science and Method',
  },
  {
    text: 'It is by logic one demonstrates, by intuition one invents.',
    by: 'Henri Poincaré',
    from: 'Science and Method',
  },
  {
    text: 'Mathematics is the queen of the sciences and arithmetic the queen of mathematics.',
    by: 'Carl Friedrich Gauss',
    from: 'Gauss zum Gedächtniss',
  },
  {
    text: 'The essence of mathematics lies in its freedom.',
    by: 'Georg Cantor',
    from: 'Mathematische Annalen',
  },
  {
    text: 'The deep study of nature is the most fruitful source of mathematical discoveries.',
    by: 'Joseph Fourier',
    from: 'Analytical Theory of Heat',
  },
  {
    text: 'A mathematician, who is not somewhat of a poet, will never be a perfect mathematician.',
    by: 'Karl Weierstrass',
    from: 'as quoted by Mittag-Leffler',
  },
  {
    text: 'May not Music be described as the Mathematic of sense, Mathematic as Music of the reason?',
    by: 'J. J. Sylvester',
    from: 'On Newton’s Rule',
  },
  {
    text: 'There is no royal road to geometry.',
    by: 'Euclid',
    from: 'to Ptolemy, as told by Proclus',
  },
];

/** Chinese poems and prose, each with its sense in English. */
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
  {
    text: '天行健，/ 君子以自强不息。',
    by: '周易',
    from: '乾卦',
    english: 'Heaven moves with vigour; so the noble make themselves strong, and never rest.',
  },
  {
    text: '蒹葭苍苍，/ 白露为霜。',
    by: '诗经',
    from: '蒹葭',
    english: 'The reeds grow thick and grey; white dew has turned to frost.',
  },
  {
    text: '苟日新，日日新，/ 又日新。',
    by: '礼记',
    from: '大学',
    english: 'If you can be new one day, be new each day, and new again.',
  },
  { text: '上善若水。', by: '老子', from: '道德经', english: 'The highest good is like water.' },
  {
    text: '飘风不终朝，/ 骤雨不终日。',
    by: '老子',
    from: '道德经',
    english: 'A gale does not last all morning; a downpour does not last all day.',
  },
  {
    text: '逝者如斯夫，/ 不舍昼夜。',
    by: '孔子',
    from: '论语',
    english: 'All that passes is like this river: it rests neither by day nor by night.',
  },
  {
    text: '吾生也有涯，/ 而知也无涯。',
    by: '庄子',
    from: '养生主',
    english: 'My life has a shore; what there is to know has none.',
  },
  {
    text: '天之苍苍，其正色邪？/ 其远而无所至极邪？',
    by: '庄子',
    from: '逍遥游',
    english: 'Is blue the sky’s true colour, or is it only so far away, and without end?',
  },
  {
    text: '子非鱼，/ 安知鱼之乐？',
    by: '庄子',
    from: '秋水',
    english: 'You are not a fish; how do you know that the fish are happy?',
  },
  {
    text: '天地有大美而不言',
    by: '庄子',
    from: '知北游',
    english: 'Heaven and earth have great beauty, and do not speak of it',
  },
  {
    text: '不积小流，/ 无以成江海。',
    by: '荀子',
    from: '劝学',
    english: 'Unless small streams gather, no river and no sea can come to be.',
  },
  {
    text: '日月安属？/ 列星安陈？',
    by: '屈原',
    from: '天问',
    english: 'What do the sun and the moon hold to? How are the stars laid out?',
  },
  {
    text: '宇之表无极，/ 宙之端无穷。',
    by: '张衡',
    from: '灵宪',
    english: 'Space has no edge, and time has no end.',
  },
  {
    text: '割之弥细，/ 所失弥少。',
    by: '刘徽',
    from: '九章算术注',
    english: 'The finer you cut, the less is lost.',
  },
  {
    text: '迢迢牵牛星，/ 皎皎河汉女。',
    by: '佚名',
    from: '古诗十九首',
    english: 'Far, far away, the Herdboy star; bright, bright, the Maiden of the Milky Way.',
  },
  {
    text: '日月之行，若出其中；/ 星汉灿烂，若出其里。',
    by: '曹操',
    from: '观沧海',
    english: 'Sun and moon seem to travel within it; the bright River of Stars, to rise from it.',
  },
  {
    text: '仰观宇宙之大，/ 俯察品类之盛',
    by: '王羲之',
    from: '兰亭集序',
    english: 'Look up at the vastness of the universe; look down at the abundance of things',
  },
  {
    text: '未若柳絮因风起。',
    by: '谢道韫',
    from: '世说新语',
    english: 'Say rather that the snow is willow down, rising on the wind.',
  },
  {
    text: '云无心以出岫，/ 鸟倦飞而知还。',
    by: '陶渊明',
    from: '归去来兮辞',
    english: 'Clouds leave the peaks without a thought; birds, tired of flying, know the way home.',
  },
  {
    text: '奇文共欣赏，/ 疑义相与析。',
    by: '陶渊明',
    from: '移居',
    english: 'Fine writing we enjoy together; hard passages we puzzle out side by side.',
  },
  {
    text: '山中何所有？/ 岭上多白云。',
    by: '陶弘景',
    from: '诏问山中何所有赋诗以答',
    english: 'What is there in the hills? On the ridge, a great many white clouds.',
  },
  {
    text: '登山则情满于山，/ 观海则意溢于海',
    by: '刘勰',
    from: '文心雕龙',
    english: 'Climb a mountain, and it fills the heart; look at the sea, and the heart runs over',
  },
  {
    text: '天苍苍，野茫茫，/ 风吹草低见牛羊。',
    by: '北朝民歌',
    from: '敕勒歌',
    english: 'Blue the sky, wide the plain; the wind bends the grass, and there are the herds.',
  },
  {
    text: '海内存知己，/ 天涯若比邻。',
    by: '王勃',
    from: '送杜少府之任蜀州',
    english: 'With a friend who knows you, the far end of the world is next door.',
  },
  {
    text: '海日生残夜，/ 江春入旧年。',
    by: '王湾',
    from: '次北固山下',
    english:
      'The sun rises from the sea before night is done; spring comes before the year is out.',
  },
  {
    text: '江畔何人初见月？/ 江月何年初照人？',
    by: '张若虚',
    from: '春江花月夜',
    english: 'Who by this river first saw the moon? In what year did it first shine on someone?',
  },
  {
    text: '野旷天低树，/ 江清月近人。',
    by: '孟浩然',
    from: '宿建德江',
    english:
      'On the wide plain the sky stoops to the trees; in the clear river the moon comes near.',
  },
  {
    text: '大漠孤烟直，/ 长河落日圆。',
    by: '王维',
    from: '使至塞上',
    english:
      'In the great desert, one straight thread of smoke; on the long river, a round setting sun.',
  },
  {
    text: '举杯邀明月，/ 对影成三人。',
    by: '李白',
    from: '月下独酌',
    english: 'I raise my cup to invite the moon; with my shadow, that makes three of us.',
  },
  {
    text: '今人不见古时月，/ 今月曾经照古人。',
    by: '李白',
    from: '把酒问月',
    english:
      'We never saw the moon of old times, yet this moon once shone on those who lived then.',
  },
  {
    text: '细雨鱼儿出，/ 微风燕子斜。',
    by: '杜甫',
    from: '水槛遣心',
    english: 'In fine rain the small fish come up; in a light wind the swallows fly aslant.',
  },
  {
    text: '窗含西岭千秋雪，/ 门泊东吴万里船。',
    by: '杜甫',
    from: '绝句',
    english:
      'My window holds the snow of a thousand autumns; at my gate lie boats bound for far Wu.',
  },
  {
    text: '孤舟蓑笠翁，/ 独钓寒江雪。',
    by: '柳宗元',
    from: '江雪',
    english: 'One boat, one old man in a straw cloak, alone, fishing in the cold river’s snow.',
  },
  {
    text: '晚来天欲雪，/ 能饮一杯无？',
    by: '白居易',
    from: '问刘十九',
    english: 'Evening comes, and it looks like snow; will you have a cup with me?',
  },
  {
    text: '可怜九月初三夜，/ 露似真珠月似弓。',
    by: '白居易',
    from: '暮江吟',
    english: 'How dear, this third night of the ninth month: dew like pearls, the moon like a bow.',
  },
  {
    text: '苔痕上阶绿，/ 草色入帘青。',
    by: '刘禹锡',
    from: '陋室铭',
    english: 'Moss climbs the steps in green; the grass sends its colour in through the blinds.',
  },
  {
    text: '天街小雨润如酥，/ 草色遥看近却无。',
    by: '韩愈',
    from: '早春呈水部张十八员外',
    english: 'A little rain, soft as cream; the grass is green from afar, and up close it is gone.',
  },
  {
    text: '遥望齐州九点烟，/ 一泓海水杯中泻。',
    by: '李贺',
    from: '梦天',
    english: 'From afar the land is nine wisps of smoke, and the sea, water poured into a cup.',
  },
  {
    text: '只在此山中，/ 云深不知处。',
    by: '贾岛',
    from: '寻隐者不遇',
    english: 'Somewhere on this very mountain; but the clouds are deep, and who knows where.',
  },
  {
    text: '停车坐爱枫林晚，/ 霜叶红于二月花。',
    by: '杜牧',
    from: '山行',
    english: 'I stop for love of the maples at dusk: frosted leaves, redder than spring flowers.',
  },
  {
    text: '天阶夜色凉如水，/ 卧看牵牛织女星。',
    by: '杜牧',
    from: '秋夕',
    english: 'The night is cool as water; I lie and watch the Herdboy star and the Weaver star.',
  },
  {
    text: '嫦娥应悔偷灵药，/ 碧海青天夜夜心。',
    by: '李商隐',
    from: '嫦娥',
    english:
      'The moon’s lady must regret her stolen elixir: blue sea, dark sky, night after night.',
  },
  {
    text: '天意怜幽草，/ 人间重晚晴。',
    by: '李商隐',
    from: '晚晴',
    english: 'Heaven is kind to the hidden grass; people love a clear evening after rain.',
  },
  {
    text: '春水碧于天，/ 画船听雨眠。',
    by: '韦庄',
    from: '菩萨蛮',
    english: 'The spring water is bluer than the sky; in a painted boat I fall asleep to the rain.',
  },
  {
    text: '疏影横斜水清浅，/ 暗香浮动月黄昏。',
    by: '林逋',
    from: '山园小梅',
    english: 'Sparse shadows slant across clear shallows; a faint scent drifts under a dusky moon.',
  },
  {
    text: '上下天光，/ 一碧万顷',
    by: '范仲淹',
    from: '岳阳楼记',
    english: 'Sky above and its light below, one blue for ten thousand acres',
  },
  {
    text: '无可奈何花落去，/ 似曾相识燕归来。',
    by: '晏殊',
    from: '浣溪沙',
    english: 'Flowers fall, and nothing can be done; swallows return, as if we had met before.',
  },
  {
    text: '月本无光，犹银丸，/ 日耀之乃光耳。',
    by: '沈括',
    from: '梦溪笔谈',
    english:
      'The moon has no light of its own; like a silver ball, it shines when the sun lights it.',
  },
  {
    text: '惟江上之清风，/ 与山间之明月',
    by: '苏轼',
    from: '赤壁赋',
    english: 'Only the clear wind over the river, and the bright moon between the hills',
  },
  {
    text: '人生到处知何似，/ 应似飞鸿踏雪泥。',
    by: '苏轼',
    from: '和子由渑池怀旧',
    english: 'What is it like, this life of wandering? Like a wild goose, stepping on the snow.',
  },
  {
    text: '何夜无月？/ 何处无竹柏？',
    by: '苏轼',
    from: '记承天寺夜游',
    english: 'What night has no moon? What place has no bamboo and no cypress?',
  },
  {
    text: '桃李春风一杯酒，/ 江湖夜雨十年灯。',
    by: '黄庭坚',
    from: '寄黄几复',
    english:
      'Peach, plum, spring wind, one cup of wine; rivers, lakes, night rain, ten years of lamps.',
  },
  {
    text: '自在飞花轻似梦，/ 无边丝雨细如愁。',
    by: '秦观',
    from: '浣溪沙',
    english: 'Petals fly at ease, as light as dreams; endless threads of rain, as fine as sorrow.',
  },
  {
    text: '争渡，争渡，/ 惊起一滩鸥鹭。',
    by: '李清照',
    from: '如梦令',
    english: 'Row, row! And up from the shallows goes a whole flock of gulls and egrets.',
  },
  {
    text: '小楼一夜听春雨，/ 深巷明朝卖杏花。',
    by: '陆游',
    from: '临安春雨初霁',
    english:
      'All night in a small room, spring rain; tomorrow, down the lane, apricot blossom for sale.',
  },
  {
    text: '接天莲叶无穷碧，/ 映日荷花别样红。',
    by: '杨万里',
    from: '晓出净慈寺送林子方',
    english:
      'Lotus leaves to the sky, endless green; lotus flowers in the sun, a red of their own.',
  },
  {
    text: '旧学商量加邃密，/ 新知培养转深沉。',
    by: '朱熹',
    from: '鹅湖寺和陆子寿',
    english: 'Old learning, talked over, grows finer; new knowledge, tended, grows deep.',
  },
  {
    text: '七八个星天外，/ 两三点雨山前。',
    by: '辛弃疾',
    from: '西江月',
    english:
      'Seven or eight stars at the sky’s far edge; two or three drops of rain before the hill.',
  },
  {
    text: '蓦然回首，那人却在，/ 灯火阑珊处。',
    by: '辛弃疾',
    from: '青玉案',
    english: 'I turn my head, and there they are, where the lanterns are few.',
  },
  {
    text: '素月分辉，明河共影，/ 表里俱澄澈。',
    by: '张孝祥',
    from: '念奴娇',
    english:
      'Moon and Milky Way share their light with the lake; all is clear, within and without.',
  },
  {
    text: '数峰清苦，/ 商略黄昏雨。',
    by: '姜夔',
    from: '点绛唇',
    english: 'A few lean peaks are talking over whether it should rain at dusk.',
  },
  {
    text: '有约不来过夜半，/ 闲敲棋子落灯花。',
    by: '赵师秀',
    from: '约客',
    english:
      'Past midnight, and my guest has not come; I tap a chess piece, and the lamp drops its ash.',
  },
  {
    text: '好鸟枝头亦朋友，/ 落花水面皆文章。',
    by: '翁森',
    from: '四时读书乐',
    english: 'Birds on the branch are friends too; every petal on the water is a piece of writing.',
  },
  {
    text: '春有百花秋有月，/ 夏有凉风冬有雪。',
    by: '无门慧开',
    from: '无门关',
    english: 'Flowers in spring, the moon in autumn, a cool wind in summer, snow in winter.',
  },
  {
    text: '春色满园关不住，/ 一枝红杏出墙来。',
    by: '叶绍翁',
    from: '游园不值',
    english:
      'Spring fills the garden and will not be shut in: one red apricot branch climbs the wall.',
  },
  {
    text: '流光容易把人抛，/ 红了樱桃，绿了芭蕉。',
    by: '蒋捷',
    from: '一剪梅',
    english:
      'How easily time leaves us behind: it reddens the cherries, and greens the plantain leaves.',
  },
  {
    text: '知是行之始，/ 行是知之成。',
    by: '王守仁',
    from: '传习录',
    english: 'Knowing is the beginning of doing; doing is the completion of knowing.',
  },
  {
    text: '青山依旧在，/ 几度夕阳红。',
    by: '杨慎',
    from: '临江仙',
    english: 'The green hills are still here; how many times has the setting sun been red?',
  },
  {
    text: '情不知所起，/ 一往而深。',
    by: '汤显祖',
    from: '牡丹亭',
    english: 'Love begins, no one knows where, and goes deep.',
  },
  {
    text: '宠辱不惊，/ 闲看庭前花开花落',
    by: '洪应明',
    from: '菜根谭',
    english: 'Unmoved by favour or disgrace, watch at leisure the courtyard flowers open and fall',
  },
  {
    text: '天与云、与山、与水，/ 上下一白',
    by: '张岱',
    from: '湖心亭看雪',
    english: 'Sky and clouds and hills and water, above and below, all one white',
  },
  {
    text: '当时只道是寻常。',
    by: '纳兰性德',
    from: '浣溪沙',
    english: 'At the time I thought it was only an ordinary day.',
  },
  {
    text: '苔花如米小，/ 也学牡丹开。',
    by: '袁枚',
    from: '苔',
    english:
      'The moss’s flower is as small as a grain of rice, and opens like a peony all the same.',
  },
  {
    text: '似此星辰非昨夜，/ 为谁风露立中宵？',
    by: '黄景仁',
    from: '绮怀',
    english:
      'These stars are not last night’s; for whom do I stand till midnight in the wind and dew?',
  },
  {
    text: '红日初升，/ 其道大光。',
    by: '梁启超',
    from: '少年中国说',
    english: 'The red sun is just rising, and its road is full of light.',
  },
  {
    text: '休言女子非英物，/ 夜夜龙泉壁上鸣。',
    by: '秋瑾',
    from: '鹧鸪天',
    english: 'Do not say that women are no heroes: night after night my sword sings on the wall.',
  },
  {
    text: '长亭外，古道边，/ 芳草碧连天。',
    by: '李叔同',
    from: '送别',
    english: 'Beyond the pavilion, by the old road, the fragrant grass runs green to the sky.',
  },
  {
    text: '轻轻的我走了，/ 正如我轻轻的来',
    by: '徐志摩',
    from: '再别康桥',
    english: 'Softly I am leaving, just as softly as I came',
  },
  {
    text: '我是天空里的一片云，/ 偶尔投影在你的波心',
    by: '徐志摩',
    from: '偶然',
    english: 'I am a cloud in the sky that by chance casts its shadow on the waves of your heart',
  },
  {
    text: '天上飘着些微云，/ 地上吹着些微风。',
    by: '刘半农',
    from: '教我如何不想她',
    english: 'A few thin clouds drift in the sky; a light wind blows over the earth.',
  },
  {
    text: '有一分热，/ 发一分光',
    by: '鲁迅',
    from: '热风',
    english: 'Have one degree of warmth, and give one degree of light',
  },
  {
    text: '地上本没有路，/ 走的人多了，也便成了路。',
    by: '鲁迅',
    from: '故乡',
    english: 'The earth had no roads to begin with; where many people walk, there comes to be one.',
  },
  {
    text: '大胆的假设，/ 小心的求证。',
    by: '胡适',
    from: '清代学者的治学方法',
    english: 'Be bold in your hypothesis; be careful in your proof.',
  },
  {
    text: '曲曲折折的荷塘上面，/ 弥望的是田田的叶子。',
    by: '朱自清',
    from: '荷塘月色',
    english: 'Over the winding lotus pond, as far as one can see, stand leaves beside leaves.',
  },
];

export const lines: readonly LibraryLine[] = [...verse, ...prose, ...science, ...chinese];
