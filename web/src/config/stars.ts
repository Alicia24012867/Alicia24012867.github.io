// What the page of the stars (/sky/) tells about them. The stars themselves, their places and
// distances, are in src/stars/catalogue.ts, which `npm run stars` makes from the star catalogues.

/**
 * Stars that have names: what they are called in China, a brief historical or cultural story, and
 * (where different from the star’s own name) its Wikipedia article title. After changing Chinese
 * names, `npm run fonts:lines` cuts the script face they stand in.
 */
export const tales: Readonly<
  Record<string, readonly [chinese: string, tale: string, wiki?: string]>
> = {
  Sirius: [
    '天狼',
    'Brightest of all stars: its dawn return foretold the Nile’s flood in ancient Egypt, and in Song-dynasty verse Su Shi drew his bow northwest toward the Celestial Wolf.',
  ],
  Canopus: [
    '老人',
    'The Old Man of the South, whose sighting in Chinese lore promised a long life; today spacecraft still lock onto it to steer through deep space.',
  ],
  Arcturus: [
    '大角',
    '“Guardian of the Bear” in Hesiod’s Works and Days, marking the autumn grape harvest; in 1933 its light was focused by telescope to switch on the Chicago World’s Fair.',
  ],
  'Rigil Kentaurus': [
    '南门二',
    'The nearest star system to the sun — even its light needs four years. In China it marked the Southern Gate of the sky; sailors knew it as the Centaur’s foot.',
    'Alpha_Centauri',
  ],
  Vega: [
    '织女一',
    'The Weaver Girl of Qixi and the Nineteen Old Poems. In 1850 Harvard astronomers caught it on a daguerreotype — the first star ever photographed, and long the zero point of brightness.',
  ],
  Capella: [
    '五车二',
    'Amalthea, the she-goat of Greek myth, and one of the Five Chariots of the Yellow Emperor in China — two golden suns circling each other every 104 days.',
  ],
  Rigel: [
    '参宿七',
    'Arabic for “left foot of the giant”, shining like a hundred thousand suns; Polynesian voyagers read its cool blue glow as a winter waypoint across the Pacific.',
  ],
  Procyon: [
    '南河三',
    'Greek for “before the dog”, rising just ahead of Sirius to herald it; in ancient China it stood watch on the Southern River of heaven.',
  ],
  Achernar: [
    '水委一',
    'Arabic for “the end of the river”, closing the long winding stream of Eridanus. It spins so swiftly that it flattens itself out of round.',
  ],
  Betelgeuse: [
    '参宿四',
    'Arabic for “hand of the giant”, and a winter general of Orion in China. Its sudden Great Dimming of 2019 had watchers everywhere wondering if it was about to burst.',
  ],
  Hadar: [
    '马腹一',
    'With Alpha Centauri it forms the Southern Pointers that lead the eye to the Southern Cross; its Arabic name meant “settled ground” near the horizon.',
    'Beta_Centauri',
  ],
  Altair: [
    '河鼓二',
    'The Cowherd across the Milky Way from the Weaver Girl, flanked by their two children. In Arabic it is al-nasr al-ṭāʾir — the flying eagle.',
  ],
  Aldebaran: [
    '毕宿五',
    '“The follower”, trailing the Pleiades across the sky, and one of Persia’s four Royal Stars. In 1718 Edmond Halley compared it with Ptolemy’s catalogue and proved stars move.',
  ],
  Antares: [
    '心宿二',
    '“Rival of Mars” in Greek, and the Fire Star of China’s Book of Songs: “in the seventh month the Fire declines; in the ninth we hand out winter clothes.”',
  ],
  Spica: [
    '角宿一',
    'The ear of wheat held by Virgo, and the horn of China’s Azure Dragon. Measuring it against older records let Hipparchus discover the precession of the equinoxes around 130 BC.',
  ],
  Pollux: [
    '北河三',
    'The immortal twin of Greek myth, who gave up half his eternity to stay beside his brother Castor; ancient Mediterranean sailors prayed to the pair in storms.',
    'Pollux_(star)',
  ],
  Fomalhaut: [
    '北落师门',
    'The lonely star of autumn — Watcher of the South among Persia’s four Royal Stars, and in China the northern gate of the imperial camp.',
  ],
  Mimosa: [
    '十字架三',
    'Second-brightest star of the Southern Cross, carried on the flags of Australia, New Zealand, Brazil, Papua New Guinea, and Samoa.',
    'Beta_Crucis',
  ],
  Deneb: [
    '天津四',
    'In China, the Ford of Heaven where the Milky Way is crossed. Few stars visible to the unaided eye shine from so far across the galaxy.',
  ],
  Acrux: [
    '十字架二',
    'The foot of the Southern Cross, pointing toward the south celestial pole for Portuguese caravels and Polynesian double-hulled canoes alike.',
  ],
  Regulus: [
    '轩辕十四',
    'Latin for “little king”, one of Persia’s four Royal Stars, and in China the star of the Yellow Emperor himself; the moon still passes right across it.',
  ],
  Adhara: [
    '弧矢七',
    'Arabic for “the maidens”. Nearly five million years ago it swept close enough to outshine Sirius today — the brightest star Earth’s sky has known in ages.',
    'Epsilon_Canis_Majoris',
  ],
  Gacrux: [
    '十字架一',
    'The warm red top of the Southern Cross; in Brazilian lore it stands for Bahia on the national flag, and Pacific wayfinders read it to find due south.',
  ],
  Shaula: [
    '尾宿八',
    'Arabic for “the raised tail” of the Scorpion; Polynesian navigators saw the same bright curve as Maui’s great fishhook hauling islands from the sea.',
    'Lambda_Scorpii',
  ],
  Bellatrix: [
    '参宿五',
    'Latin for “female warrior” — the Amazon star on Orion’s left shoulder, long counted among the classic navigational stars at sea.',
  ],
  Elnath: [
    '五车五',
    'Arabic for “the butting one”, tipping the Bull’s northern horn; Ptolemy assigned it to both Taurus and Auriga before modern star charts settled the border.',
    'Beta_Tauri',
  ],
  Miaplacidus: [
    '南船五',
    'Its nineteenth-century name blends Arabic miyāh (“waters”) and Latin placidus (“calm”), for the quiet seas beneath the keel of Argo Navis.',
    'Beta_Carinae',
  ],
  Alnilam: [
    '参宿二',
    '“String of pearls” in Arabic, at the middle of Orion’s belt. “Three stars high above, and the New Year is at the door,” says an old Chinese proverb.',
  ],
  Alnair: [
    '鹤一',
    'Arabic for “the bright one” — once the glowing tip of the Southern Fish’s tail until Dutch navigators drew the Crane around it in the 1590s.',
    'Alpha_Gruis',
  ],
  Alioth: [
    '玉衡',
    'Brightest of the seven stars of the Big Dipper, and in China the “Jade Sighting Tube” — named after an ancient instrument for measuring the heavens.',
  ],
  Mirfak: [
    '天船三',
    'Arabic for “elbow of the Pleiades”; in Chinese star maps it sails aboard Tianchuan, the Celestial Boat drifting along the Milky Way.',
    'Alpha_Persei',
  ],
  Dubhe: [
    '天枢',
    'Arabic for “the bear”, and Tian Shu — the “Heavenly Pivot” of China’s Northern Dipper. Follow Merak through here five lengths on, and you find the North Star.',
  ],
  Wezen: [
    '弧矢一',
    'Arabic for “the weight”, because to Arabian watchers it seemed heavy and slow to climb above the southern horizon.',
    'Delta_Canis_Majoris',
  ],
  'Kaus Australis': [
    '箕宿三',
    'Arabic qaws (“bow”) and Latin australis (“southern”), tipping the Archer’s bow; in China it belongs to the Winnowing Basket of the Azure Dragon.',
    'Epsilon_Sagittarii',
  ],
  Avior: [
    '海石一',
    'One of only two bright stars named in the 1930s by Britain’s Nautical Almanac Office specifically for Royal Air Force celestial navigation.',
    'Epsilon_Carinae',
  ],
  Alkaid: [
    '摇光',
    'Arabic for “leader of the mourners” trailing the bier of the Great Bear. When its handle points east at dusk, an ancient Chinese almanac says, spring has come everywhere.',
  ],
  Sargas: [
    '尾宿五',
    'One of the oldest star names still spoken, handed down from ancient Sumerian; in China it sits in the Tail of the Azure Dragon.',
    'Theta_Scorpii',
  ],
  Menkalinan: [
    '五车三',
    'Arabic for “shoulder of the rein-holder”. In 1889 Antonia Maury at Harvard uncovered that it was only the second spectroscopic binary star ever found.',
    'Beta_Aurigae',
  ],
  Alhena: [
    '井宿三',
    'Arabic for “the brand” on a camel’s neck; in ancient China it stood in the Well mansion, whose waters belonged to the Vermilion Bird.',
    'Gamma_Geminorum',
  ],
  Peacock: [
    '孔雀十一',
    'Named in the 1930s for the British Air Almanac after its southern constellation, first charted by Dutch navigators Pieter Keyser and Frederick de Houtman.',
    'Alpha_Pavonis',
  ],
  Mirzam: [
    '军市一',
    'Arabic for “the herald”, rising just ahead of Sirius to announce the Dog Star’s return; in China it stood in the Soldiers’ Market beside the Celestial Wolf.',
    'Beta_Canis_Majoris',
  ],
  Castor: [
    '北河二',
    'Twin brother of Pollux, revered by Greek sailors as a protector at sea. To the eye a single point of light, in truth six suns dancing in pairs.',
    'Castor_(star)',
  ],
  Alphard: [
    '星宿一',
    'Arabic for “the solitary one” — the lone bright heart of the Water Snake in an empty reach of sky, and the leading star of China’s Star mansion.',
  ],
  Hamal: [
    '娄宿三',
    'Arabic for “the lamb”. Two thousand years ago the sun stood here at the vernal equinox, giving the spring point its enduring name: the First Point of Aries.',
  ],
  Polaris: [
    '勾陈一',
    'Confucius likened virtue to the Pole Star standing still while all stars bow around it, and Shakespeare called it “constant as the northern star” — though Earth’s slow wobble will carry the pole on.',
  ],
  Nunki: [
    '斗宿四',
    'A Babylonian name for the sacred city of Eridu. In China it lies in the Southern Dipper, said to keep the ledger of births as the Northern Dipper keeps that of deaths.',
    'Sigma_Sagittarii',
  ],
  Diphda: [
    '土司空',
    'Arabic for “the frog”, gleaming low in the autumn south; in ancient China it was the Minister of Works who watched over walls, dykes, and earthworks.',
    'Beta_Ceti',
  ],
  Alnitak: [
    '参宿一',
    'Arabic for “the girdle”, the easternmost and last of Orion’s three belt stars to rise, standing right beside the dark silhouette of the Horsehead Nebula.',
  ],
  Alpheratz: [
    '壁宿二',
    'Arabic for “the horse’s navel”, shared in old star atlases as both Andromeda’s head and a corner of Pegasus’s Great Square.',
    'Alpha_Andromedae',
  ],
  Mirach: [
    '奎宿九',
    'Arabic for “the girdle” of Andromeda. Stargazers still step two faint stars north from here to catch the dim silver smudge of the Andromeda Galaxy.',
    'Beta_Andromedae',
  ],
  Saiph: [
    '参宿六',
    'Arabic for “sword of the giant”, though over the centuries the name drifted from Orion’s hanging sword down onto his eastern knee.',
  ],
  Menkent: [
    '库楼三',
    'A modern name joining Arabic mankib (“shoulder”) with Centaurus; in ancient China it stood in Kulou, the celestial arsenal and watchtower.',
    'Theta_Centauri',
  ],
  Kochab: [
    '北极二',
    'Three thousand years ago this was the bright star nearest the north pole, and Chinese astronomers revered it as the Emperor’s star of heaven.',
  ],
  Rasalhague: [
    '候',
    'Arabic for “head of the serpent-charmer”; in China a single character, Hou, named the court astrologer who watched the winds and seasons.',
    'Alpha_Ophiuchi',
  ],
  Algol: [
    '大陵五',
    'Arabic for “head of the demon” — Medusa’s blinking eye. Ancient Egyptians noted its 2.86-day dimming on the Cairo Calendar over three thousand years ago.',
  ],
  Denebola: [
    '五帝座一',
    'Arabic for “the lion’s tail”, and in China the Seat of the Five Emperors in the Supreme Palace Enclosure — marking the eastern point of the Spring Triangle.',
  ],
  Sadr: [
    '天津一',
    'Arabic for “the breast” of the Swan, flying south down the summer Milky Way; in China it stands at the head of the Celestial Ford.',
    'Gamma_Cygni',
  ],
  Suhail: [
    '天记',
    'Arabic for “the glorious”, a beloved southern name among Arabian wayfarers; in China Tianji was the heavenly registrar who weighed all living creatures.',
    'Lambda_Velorum',
  ],
  Schedar: [
    '王良四',
    'Arabic for “the breast” of Queen Cassiopeia; in China it belongs to Wang Liang, named after a famed charioteer of the Spring and Autumn period.',
    'Alpha_Cassiopeiae',
  ],
  Mintaka: [
    '参宿三',
    'Arabic for “the belt”, first of Orion’s three belt stars to rise. Lying almost squarely on the celestial equator, it rises due east and sets due west everywhere on Earth.',
  ],
  Alphecca: [
    '贯索四',
    'Arabic for “the bright one of the dish”, and in Greek myth the shining jewel of Ariadne’s crown, set in the sky by Dionysus.',
    'Alpha_Coronae_Borealis',
  ],
  Eltanin: [
    '天棓四',
    'London’s “Zenith Star”: watching it pass directly overhead in 1725–1728 led James Bradley to discover the aberration of light, the first direct proof that Earth moves.',
    'Gamma_Draconis',
  ],
  Naos: [
    '弧矢增廿二',
    'Greek for “ship”, marking the deck of Jason’s Argo; one of the hottest, most fiercely luminous blue stars visible without a telescope.',
    'Zeta_Puppis',
  ],
  Almach: [
    '天大将军一',
    'Arabic for the desert lynx, and in China the Great General of Heaven. Through a small telescope it splits gracefully into a golden star and a sapphire one.',
    'Gamma_Andromedae',
  ],
  Caph: [
    '王良一',
    'Arabic for “the henna-stained hand”. Sitting right on the zero-hour meridian of the sky, it served astronomers as an evening clock hand.',
    'Beta_Cassiopeiae',
  ],
  Mizar: [
    '开阳',
    'Look closely for its faint neighbour Alcor — called “the forgotten one” in Arabic and Fu (“the aide”) in China, long used as a test of sharp eyes.',
  ],
  Dschubba: [
    '房宿三',
    'Arabic for “the forehead” of the Scorpion; in ancient China it stood in Fang, the Room mansion, pictured as the four horses of the heavenly chariot.',
    'Delta_Scorpii',
  ],
  Merak: [
    '天璇',
    'Arabic for “the loins” of the Bear, and one of the two Pointers; sight straight through Dubhe and five lengths onward to find the North Star.',
    'Beta_Ursae_Majoris',
  ],
  Ankaa: [
    '火鸟六',
    'Arabic al-ʿanqāʾ, the mythical Arabian phoenix — lending its legend to the southern constellation charted by Dutch mariners in the late sixteenth century.',
    'Alpha_Phoenicis',
  ],
  Enif: [
    '危宿三',
    'Arabic for “the nose” of the Winged Horse Pegasus; in China it stands in the Rooftop mansion, the high ridge of the northern sky.',
    'Epsilon_Pegasi',
  ],
  Scheat: [
    '室宿二',
    'One corner of the Great Square of Pegasus; its Arabic name meant “the shin” or “the wish”, and in China it formed the northern wall of the Encampment.',
    'Beta_Pegasi',
  ],
  Sabik: [
    '天市左垣十一',
    'Arabic for “the preceding one”; in China it represented the ancient state of Song along the eastern wall of the Heavenly Market.',
    'Eta_Ophiuchi',
  ],
  Phecda: [
    '天玑',
    'Arabic for “the thigh” of the Great Bear, and the third star of China’s Northern Dipper — associated in Han astronomy with the sea and good fortune.',
    'Gamma_Ursae_Majoris',
  ],
  Alderamin: [
    '天钩五',
    'Arabic for “the right arm” of King Cepheus. Slow precession of Earth’s axis will make this our North Star five and a half thousand years from now.',
    'Alpha_Cephei',
  ],
  Aludra: [
    '弧矢二',
    'Arabic for “the maiden”, part of an old Arabian star group beside Sirius; in China it rests on the Celestial Bow aimed at the Wolf Star.',
    'Eta_Canis_Majoris',
  ],
  Markab: [
    '室宿一',
    'Arabic for “the saddle” of Pegasus. When it stood due south at dusk, says China’s Book of Songs, the autumn harvest was in and it was time to build houses.',
    'Alpha_Pegasi',
  ],
  Menkar: [
    '天囷一',
    'Arabic for “the nostril” of the sea monster Cetus; in ancient China it opened Tianqun, the circular granary stored against winter.',
    'Alpha_Ceti',
  ],
  Zosma: [
    '西上相',
    'Greek for “the girdle” across the Lion’s back; in China it was the First Minister of the West in the Supreme Palace Enclosure.',
    'Delta_Leonis',
  ],
  Arneb: [
    '厕一',
    'Arabic for “the hare” crouching beneath Orion’s feet; in down-to-earth ancient Chinese star lore it marked the household outhouse beside the granary.',
    'Alpha_Leporis',
  ],
  Gienah: [
    '轸宿一',
    'Arabic for “the wing” of the Crow; in China it begins the Chariot mansion, the twenty-eighth and final lunar house of the sky.',
    'Gamma_Corvi',
  ],
  Algieba: [
    '轩辕十二',
    'Arabic for “the forehead” of the Lion, part of the Sickle of Leo; William Herschel split it in 1782 into a famous pair of golden giants.',
    'Gamma_Leonis',
  ],
  Zubeneschamali: [
    '氐宿四',
    'Arabic for “the northern claw” — remembering when Greek and Babylonian skies still counted the Scales as the outstretched pincers of Scorpius.',
    'Beta_Librae',
  ],
  Acrab: [
    '房宿四',
    'Arabic al-ʿaqrab, simply “the scorpion”; in Chinese astronomy it was the fourth horse pulling the heavenly quadriga.',
    'Beta_Scorpii',
  ],
  Sheratan: [
    '娄宿一',
    'Arabic for “the two signs”, marking the spring equinox in antiquity alongside Mesarthim; in China it opens the Bond mansion of the White Tiger.',
    'Beta_Arietis',
  ],
  Unukalhai: [
    '天市右垣七',
    'Arabic for “the serpent’s neck”; in Chinese sky maps it stood for the ancient state of Shu on the western wall of the Heavenly Market.',
    'Alpha_Serpentis',
  ],
  Ruchbah: [
    '阁道三',
    'Arabic for “the knee” of Queen Cassiopeia; in China it lay along Gedao, the elevated flying corridor linking imperial palaces across the Milky Way.',
    'Delta_Cassiopeiae',
  ],
  Muphrid: [
    '右摄提一',
    'Arabic for “the solitary lancer” beside Arcturus; in China the Sheti stars assisted the Great Horn in reckoning the twelve months of the year.',
    'Eta_Boötis',
  ],
  Izar: [
    '梗河一',
    'Arabic for “the veil”. Through a telescope a gold giant and a small blue companion sit side by side — so striking that Wilhelm Struve called it Pulcherrima, “the loveliest”.',
    'Epsilon_Boötis',
  ],
  Tarazed: [
    '河鼓三',
    'From Persian for “the beam of the balance”; in Chinese legend, one of the two children the Cowherd carries in baskets across the River of Stars.',
    'Gamma_Aquilae',
  ],
  Zubenelgenubi: [
    '氐宿一',
    'Arabic for “the southern claw” of the Scorpion, before Roman astronomers turned its pincers into the balanced Scales of Libra.',
    'Alpha_Librae',
  ],
  Cursa: [
    '玉井三',
    'Arabic for “footstool of the giant”, set beside Rigel at the head of the river Eridanus; in China it framed the Jade Well beneath Orion.',
    'Beta_Eridani',
  ],
  Algenib: [
    '壁宿一',
    'Arabic for “the flank” of Pegasus; in China it stood in the Wall mansion, revered as the celestial library holding all books under heaven.',
    'Gamma_Pegasi',
  ],
  Vindemiatrix: [
    '东次将',
    'Latin for “the grape-gatherer”: in ancient Rome its first rising before dawn announced that the autumn vintage could begin.',
    'Epsilon_Virginis',
  ],
  Alcyone: [
    '昴宿六',
    'Brightest of the Pleiades — Subaru in Japan, Matariki heralding the Māori New Year, and China’s Mao mansion. How many of the Seven Sisters can you count?',
    'Alcyone_(star)',
  ],
  'Deneb Algedi': [
    '垒壁阵四',
    'Arabic for “tail of the sea-goat”; in China it stood in the Line of Ramparts guarding the southern frontier of the sky.',
    'Delta_Capricorni',
  ],
  Gomeisa: [
    '南河二',
    'Arabic for “the bleary-eyed one” — weeping, in old Arabian myth, for her sister Sirius who crossed the Milky Way and left her behind.',
    'Beta_Canis_Minoris',
  ],
  'Cor Caroli': [
    '常陈一',
    'Named “Charles’s Heart” by Edmond Halley in memory of King Charles I of England; in China it was chief of the emperor’s palace guard.',
    'Cor_Caroli',
  ],
  Sadalsuud: [
    '虚宿一',
    'Arabic for “the luckiest of the lucky”, rising with the gentle end of winter rains in ancient Arabia; in China it begins the Emptiness mansion.',
    'Beta_Aquarii',
  ],
  Sadalmelik: [
    '危宿一',
    'Arabic for “the lucky star of the king”, another herald of spring rains in old Arabian sky-lore; in China it opens the Rooftop mansion.',
    'Alpha_Aquarii',
  ],
  Mira: [
    '刍藁增二',
    'David Fabricius watched it vanish in 1596, and Johannes Hevelius named it “the wonderful” — the first periodic variable star known beyond supernovae.',
  ],
  Albireo: [
    '辇道增七',
    'At the beak of the Swan, its name born from a medieval mistranslation. In a small telescope it opens into one of the sky’s finest pairs — amber gold and deep blue.',
  ],
  Tabit: [
    '参旗六',
    'Arabic for “the endurer”, marking Orion’s raised shield; in China it fluttered on the War Banner beside the Three Stars of Orion.',
    'Pi3_Orionis',
  ],
  Errai: [
    '少卫增八',
    'Arabic for “the shepherd” — the next North Star after Polaris, taking its turn at the pole a thousand years from now.',
    'Gamma_Cephei',
  ],
  Sulafat: [
    '渐台三',
    'Arabic for “the tortoise”, recalling the shell from which Hermes fashioned the first lyre; in China it stood on the Water-Clock Terrace.',
    'Gamma_Lyrae',
  ],
  Megrez: [
    '天权',
    'Arabic for “the root of the tail”, and Tianquan — the “Heavenly Balance” where the Dipper’s handle joins its bowl, famed in Chinese lore as the star of literature.',
    'Delta_Ursae_Majoris',
  ],
  Segin: [
    '阁道二',
    'One corner of Cassiopeia’s W and China’s flying palace corridor; its modern name entered star charts through Antonín Bečvář’s 1951 Atlas Coeli.',
    'Epsilon_Cassiopeiae',
  ],
  Achird: [
    '王良三',
    'One of the nearest sun-like binary stars, less than twenty light-years away; in China it rides beside the master charioteer Wang Liang.',
    'Eta_Cassiopeiae',
  ],
  Sheliak: [
    '渐台二',
    'Arabic for “the harp”. In 1784 eighteen-year-old John Goodricke — deaf from childhood — discovered its rhythmic eclipses just two years before his death.',
    'Beta_Lyrae',
  ],
  Rasalgethi: [
    '帝座',
    'Arabic for “head of the kneeler”, Hercules; in ancient China Dizuo was the Emperor’s Throne at the heart of the Heavenly Market.',
    'Alpha_Herculis',
  ],
  Meissa: [
    '觜宿一',
    'Arabic for “the shining one”, crowning Orion’s head; in China it opened the Turtle Beak mansion of the White Tiger.',
    'Lambda_Orionis',
  ],
  Porrima: [
    '东上相',
    'Named for a Roman goddess of prophecy, and in China the First Minister of the East — two twin stars looping around each other every 169 years.',
    'Gamma_Virginis',
  ],
  Thuban: [
    '右枢',
    'The North Star when the Great Pyramid of Giza was aligned around 2600 BC, and the Right Pivot of the Purple Forbidden Enclosure in China.',
  ],
  Ran: [
    '天苑四',
    'Named for the Norse sea goddess Rán. In 1960 Frank Drake pointed a radio telescope here for Project Ozma — the very first search for signals from another world.',
    'Epsilon_Eridani',
  ],
};

/** What is told of the sun, the moon and the planets. */
export const wanderers = {
  sun: [
    '日',
    'Eratosthenes measured Earth from its solstice shadow in Syene around 240 BC, and Fraunhofer’s dark spectral lines in 1814 first revealed what stars are made of.',
    'Sun',
  ],
  moon: [
    '月',
    'Keeper of tides, lunar calendars, and Su Shi’s Mid-Autumn wish; in 1609 Galileo painted its craters in ink wash for Sidereus Nuncius, proving the heavens are not smooth.',
    'Moon',
  ],
  Mercury: [
    '水星',
    'Elusive enough that legend says Copernicus never saw it through the Baltic mist; in China it was Chenxing, the Hour Star, and its slight orbital drift became Einstein’s 1915 triumph.',
    'Mercury_(planet)',
  ],
  Venus: [
    '金星',
    'Called Qiming at dawn and Changgeng at dusk in China’s Book of Songs. Its 1769 transit across the sun sent Captain Cook to Tahiti to measure the scale of the solar system.',
    'Venus',
  ],
  Mars: [
    '火星',
    'Its red is rust — named for the Roman god of war, and called Yinghuo (“the Dazzling Deluder”) in China when its retrograde loops unsettled imperial courts.',
    'Mars',
  ],
  Jupiter: [
    '木星',
    'China’s Year Star (Suixing), circling once every twelve years to mark the zodiac; in January 1610 Galileo found four moons orbiting it, breaking the Earth-centered cosmos.',
    'Jupiter',
  ],
  Saturn: [
    '土星',
    'Galileo mistook its rings for two “ears” in 1610, Christiaan Huygens solved their shape in 1655, and Giovanni Cassini spotted their dark gap twenty years later.',
    'Saturn',
  ],
} as const satisfies Readonly<
  Record<string, readonly [chinese: string, tale: string, wiki: string]>
>;

/** What was going on down here as the light of a star set out: “It set out in 1163, when …”. */
export const moments: readonly (readonly [year: number, when: string])[] = [
  [-195, 'when the Rosetta Stone was being carved'],
  [43, 'when the Romans were landing in Britain'],
  [196, 'when the Han dynasty was breaking into three kingdoms'],
  [416, 'when Tao Yuanming was picking chrysanthemums by his eastern fence'],
  [618, 'when the Tang dynasty was being founded'],
  [932, 'when the Confucian classics were first being printed from woodblocks'],
  [960, 'when the Song dynasty was about to begin'],
  [1054, 'when astronomers in China saw a new star that shone by day'],
  [1163, 'when the first stone of Notre-Dame was being laid'],
  [1292, 'when Marco Polo was on his way home from China'],
  [1334, 'when Giotto was drawing the bell tower of Florence'],
  [1387, 'when Chaucer was beginning the Canterbury Tales'],
  [1406, 'when timber was being gathered for the Forbidden City'],
  [1420, 'when the Forbidden City was just finished'],
  [1455, 'when Gutenberg was printing his first Bibles'],
  [1472, 'when the young Leonardo was learning to paint'],
  [1485, 'when Botticelli was painting the birth of Venus'],
  [1503, 'when Leonardo was beginning the Mona Lisa'],
  [1522, 'when the last of Magellan’s ships came home from going round the world'],
  [1543, 'when Copernicus put the sun in the middle of the world'],
  [1595, 'when Shakespeare was writing Romeo and Juliet'],
  [1610, 'when Galileo was turning his first telescope to the moon'],
  [1623, 'when Shakespeare’s plays were first printed in one book'],
  [1632, 'when the Taj Mahal was being begun'],
  [1666, 'when Newton was splitting sunlight with a prism'],
  [1705, 'when Halley was working out when his comet would be back'],
  [1717, 'when Handel’s Water Music was first played on the Thames'],
  [1725, 'when Vivaldi’s Four Seasons were newly printed'],
  [1750, 'when Cao Xueqin was writing Dream of the Red Chamber'],
  [1776, 'when the first of Watt’s steam engines were being set to work'],
  [1799, 'when the Rosetta Stone was dug up again'],
  [1824, 'when Beethoven’s Ninth was first heard'],
  [1831, 'when Hokusai was drawing his Great Wave'],
  [1843, 'when Ada Lovelace was writing the first computer program'],
  [1846, 'when Neptune was found with pencil and paper'],
  [1864, 'when Lewis Carroll was writing Alice in Wonderland'],
  [1872, 'when Monet was painting a sunrise in Le Havre'],
  [1883, 'when Gaudí was taking up the Sagrada Família'],
  [1889, 'when van Gogh was painting The Starry Night'],
  [1892, 'when The Nutcracker was first danced'],
  [1895, 'when the first films were shown in Paris'],
  [1903, 'when the Wright brothers first flew'],
  [1912, 'when Henrietta Leavitt found how to measure the way to the stars'],
  [1915, 'when Einstein was finishing his theory of gravity'],
  [1919, 'when a solar eclipse proved Einstein’s curved starlight'],
  [1924, 'when Hubble found that there are other galaxies'],
  [1928, 'when Xu Zhimo was saying goodbye to Cambridge'],
  [1930, 'when Pluto was found'],
  [1936, 'when Turing was dreaming up his machine'],
  [1938, 'when nuclear fission was first discovered'],
  [1941, 'when Konrad Zuse built the Z3, the first programmable computer'],
  [1943, 'when The Little Prince was first printed'],
  [1946, 'when a computer still filled a hall'],
  [1947, 'when the first transistor was made'],
  [1950, 'when Turing was asking whether machines can think'],
  [1953, 'when Tenzing and Hillary stood on top of Everest'],
  [1961, 'when Gagarin was the first of us to go up there'],
  [1968, 'when Apollo 8 was taking the picture of the rising earth'],
  [1969, 'when people first walked on the moon'],
  [1972, 'when the last of the Apollo crews was on the moon'],
  [1977, 'when the two Voyagers were setting out'],
  [1978, 'when Charon, Pluto’s moon, was first spotted'],
  [1981, 'when the space shuttle first flew'],
  [1984, 'when the first Macintosh said hello'],
  [1989, 'when Tim Berners-Lee proposed the World Wide Web'],
  [1990, 'when the first web page was being written'],
  [1993, 'when web pages got their first pictures'],
  [2001, 'when Wikipedia was a few months old'],
  [2007, 'when the first iPhone came out'],
  [2010, 'when Hayabusa brought the first asteroid dust home'],
  [2015, 'when New Horizons was flying past Pluto'],
  [2016, 'when LIGO heard the first ripples of gravitational waves'],
  [2022, 'when the James Webb Space Telescope opened its eyes'],
];
