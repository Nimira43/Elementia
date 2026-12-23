/* ---------- Races & factions ---------- */
const RACES = {
  humans: {
    n: 'Humans',
    f: 'mixed',
    sx: 62,
    sy: 604,
    d: "Kaldor's most numerous people, and its most divided. The Free Kingdom of Valoria holds the western heartland; the shadow-sworn dynasts of Malakor serve Yssalis Vard, Lord of Malakor, in the south; and the nomad clans of Kesh roam the eastern steppes, owing loyalty to no crown.",
  },
  highelves: {
    n: 'High Elves',
    f: 'free',
    sx: 62,
    sy: 625,
    d: "Scholars, mages and mariners of Elenaria on the eastern shore of Aethelgard. Their white spires watch the Dividing Ocean, and their fleets are the West's first warning of anything crossing it.",
  },
  woodelves: {
    n: 'Wood Elves',
    f: 'free',
    sx: 62,
    sy: 646,
    d: 'Wardens of the Sylvanwood and the Whispering Pines. They are slow to join the wars of others, but once roused they are fierce in defence of the old forests.',
  },
  darkelves: {
    n: 'Dark Elves',
    f: 'shadow',
    sx: 62,
    sy: 667,
    d: "The fog-veiled kingdom of Mor'Draken on Ostaria's western cliffs. Shipwrights, spies and poisoners, they are Malakor's fleet and his eyes across the water.",
  },
  orcs: {
    n: 'Orcs',
    f: 'shadow',
    sx: 136,
    sy: 604,
    d: 'War-tribes of the Grodh Badlands, bound together by palisade and fear. They are the iron fist of the Shadow Host.',
  },
  goblins: {
    n: 'Goblins',
    f: 'shadow',
    sx: 136,
    sy: 625,
    d: 'A swarming nation of tunnellers in the Warrens of Zix. They are skilled with scrap-iron, traps and siege works, and endlessly numerous. Another community lives in the Cloudpiercing Spires of Aethelgard: miners and ore traders who raid the elven forests on either side.',
  },
  trolls: {
    n: 'Trolls',
    f: 'shadow',
    sx: 136,
    sy: 646,
    d: 'Bestial marsh-dwellers of the Fens of Skarn and the western Murkfens. They answer to hunger first and Malakor second.',
  },
  ogres: {
    n: 'Ogres',
    f: 'shadow',
    sx: 136,
    sy: 667,
    d: 'Brute raiders from the Crags of Thrag who sell their strength to whoever feeds them best. For now, that is Malakor.',
  },
  dwarves: {
    n: 'Dwarves',
    f: 'free',
    sx: 97,
    sy: 688,
    d: "The stone-halls of Durnholt run beneath the Ironbold Mountains, Aethelgard's western spine. They are stubborn allies of Valoria and the finest smiths in the world.",
  },
}
const FAC = {
  free: ['free', 'The Free Peoples'],
  shadow: ['shadow', 'The Shadow Host'],
  none: ['', 'Unaligned'],
  mixed: ['', 'Divided'],
}

/* ---------- Places: x,y = centre in map pixels (1344×756) ---------- */
const P = [
  { id: 'title', k: 'title', x: 674, y: 59, n: 'KALDOR', pre: 'The World of' },
  { id: 'legend', k: 'legend', x: 117, y: 581, n: 'Races of Kaldor' },
  {
    id: 'aethelgard',
    k: 'continent',
    x: 72,
    y: 317,
    n: 'Aethelgard',
    was: 'Aethelgard & Valoria',
    f: 'free',
    d: 'The western continent, home of the elder alliances. It is green lowland at its heart, walled by the Ironbold Mountains to the west and the Cloudpiercing Spires to the north. Its southern horn is the volcanic waste of Malakor, which casts a shadow over the whole land.',
  },
  {
    id: 'ostaria',
    k: 'continent',
    x: 1142,
    y: 84,
    r: 10,
    n: 'Ostaria',
    was: 'Ostaria & The Wildlands',
    f: 'shadow',
    d: 'The eastern continent, vast and untamed. It runs from the frozen Wildlands through the Kesh steppes and the Red Wastes to the badlands, warrens and crags where the Shadow Host musters.',
  },
  {
    id: 'nordhrim',
    k: 'region',
    big: 1,
    x: 297,
    y: 57,
    n: 'Nordhrim',
    sub: 'the Frozen North',
    was: 'The Frozen North / Boreal Frostlands',
    f: 'none',
    d: 'Pack-ice, glacier and wind-flayed tundra running to the northern pole. Nothing civilised lives here, but things older than civilisation may.',
  },
  {
    id: 'rime',
    k: 'minor',
    x: 349,
    y: 128,
    n: 'The Rime Glaciers',
    was: 'Glacier',
    d: 'A slow white river of ice spilling south from Nordhrim.',
  },
  {
    id: 'spires',
    k: 'region',
    x: 328,
    y: 176,
    n: 'The Cloudpiercing Spires',
    was: 'The Clond-Piercing Spires',
    f: 'none',
    d: 'The highest peaks in Kaldor, whose glacial melt feeds Lake Vaelen and the rivers of Valoria. The Wood Elves keep watch on their lower flanks. A community of goblins lives in the peaks, mining ore to trade (the elves among their customers) and raiding the Whispering Pines and the Sylvanwood.',
  },
  {
    id: 'pines',
    k: 'region',
    x: 190,
    y: 215,
    r: -4,
    n: 'The Whispering Pines',
    race: 'woodelves',
    f: 'free',
    d: "Dark fir valleys in Aethelgard's north-west, home to the Ring of Whispers, an open-canopy sanctuary of the Wood Elves above an alpine tarn.",
    notable: ['The Ring of Whispers'],
  },
  {
    id: 'sylvanwood',
    k: 'region',
    x: 426,
    y: 237,
    n: 'The Sylvanwood',
    race: 'woodelves',
    f: 'free',
    was: 'The Emerald Sylvamvond',
    d: 'An ancient temperate rainforest and the heart of the Wood Elf realm. Their hidden city of Sylvan-Deep hangs among the elder trees, and few outsiders have found it.',
    notable: ['Sylvan-Deep, the hidden forest-city'],
    adv: 'Forest',
    ax: 420,
    ay: 252,
  },
  {
    id: 'hoarfrost',
    k: 'minor',
    x: 672,
    y: 136,
    n: 'The Hoarfrost Shelf',
    was: 'Ice Shehe / Glaciors',
    d: 'A broken ice-shelf calving bergs into the northern Dividing Ocean.',
  },
  {
    id: 'tundra',
    k: 'minor',
    x: 508,
    y: 155,
    n: 'The Grey Tundra',
    was: 'Tundra',
    d: 'Lichen moor and permafrost between Nordhrim and the Sylvanwood.',
  },
  {
    id: 'northmere',
    k: 'town',
    x: 502,
    y: 193,
    n: 'Northmere',
    race: 'humans',
    f: 'free',
    was: 'Deono',
    d: "Valoria's northernmost harbour, which trades furs and whale-oil and keeps a beacon against Dark Elf raiders.",
  },
  {
    id: 'coranel',
    k: 'sea',
    x: 525,
    y: 230,
    n: 'Coranel Bay',
    two: ['Coranel', 'Bay'],
    was: 'Caranaal Bay',
    race: 'highelves',
    d: "The sheltered northern bay of Elenaria, guarded by the elves' naval watch-citadels.",
  },
  {
    id: 'shattered',
    k: 'sea',
    x: 765,
    y: 190,
    n: 'The Shattered Isles',
    was: 'Archallpagos',
    d: 'A northern scatter of reefs and rock islets, a haunt of corsairs and wreckers.',
  },
  {
    id: 'maelstrand',
    k: 'sea',
    x: 1078,
    y: 121,
    n: 'Maelstrand Bay',
    two: ['Maelstrand', 'Bay'],
    was: 'Mllaadan Bay',
    d: "A cold, deep bay on Ostaria's northern coast where whirlpools form at the turn of the tide.",
  },
  {
    id: 'wildlands',
    k: 'region',
    x: 1044,
    y: 176,
    n: 'The Wildlands',
    was: 'The Wiidlands',
    f: 'none',
    d: 'Unmapped taiga, permafrost bog and wild ridges north of the steppes. Frost-beasts and worse stalk them.',
  },
  {
    id: 'wolfscar',
    k: 'town',
    x: 1117,
    y: 196,
    n: 'Wolfscar',
    was: 'Foccooan Indiencliey',
    f: 'none',
    d: "A trappers' stockade at the edge of the Wildlands, the last place in the east that keeps a lamp lit at night.",
  },
  {
    id: 'hrafnwick',
    k: 'town',
    x: 1021,
    y: 242,
    n: 'Hrafnwick',
    race: 'humans',
    f: 'none',
    was: 'Kkrsuing',
    d: 'The northernmost hill-settlement of the Kesh clans, where they gather before the summer grazing.',
  },
  {
    id: 'vaelen',
    k: 'sea',
    x: 271,
    y: 287,
    n: 'Lake Vaelen',
    two: ['Lake', 'Vaelen'],
    race: 'humans',
    d: 'The great freshwater lake of Valoria, fed by the melt of the Cloudpiercing Spires.',
  },
  {
    id: 'highwater',
    k: 'town',
    x: 296,
    y: 338,
    n: 'Highwater Rest',
    race: 'humans',
    f: 'free',
    was: 'Gaslane',
    d: 'A lakeside keep and market town on the southern shore of Lake Vaelen.',
  },
  {
    id: 'valoria',
    k: 'cart',
    x: 403,
    y: 357,
    n: 'Valoria',
    pre: 'Kingdom of',
    race: 'humans',
    f: 'free',
    d: 'The sovereign heartland of humanity. Valoria is rich farmland, river trade and walled towns, bound by old oaths to the elves and dwarves. It will be the first target of any invasion from the south, and Malakor knows it.',
    notable: [
      'Aurelhold, the capital',
      'Highwater Rest',
      'Port Halcyon',
      'Marchwatch, on the southern border',
    ],
  },
  {
    id: 'aurelhold',
    k: 'capital',
    x: 415,
    y: 437,
    n: 'Aurelhold',
    race: 'humans',
    f: 'free',
    d: "The capital of Valoria, a citadel of concentric curtain walls on a river moat. The High King's seat. Allied with the High Elves but full of spies, it is under constant attack from troll raiders to the west and Malakor's fast boat raiders to the east. It holds, but it is a dangerous place.",
    adv: 'City',
    ax: 418,
    ay: 398,
  },
  {
    id: 'thornbury',
    k: 'town',
    x: 450,
    y: 298,
    n: 'Thornbury',
    race: 'humans',
    f: 'free',
    was: 'Hall Congendrado',
    d: 'A walled market town on the road between Valoria and the elf-coast.',
  },
  {
    id: 'westmere',
    k: 'sea',
    x: 136,
    y: 360,
    n: 'Westmere Bay',
    two: ['Westmere', 'Bay'],
    was: 'Euntbrony Bay',
    d: 'A landlocked sea-bay under the Ironbold Mountains, its mouth hidden behind islets.',
  },
  {
    id: 'hallowmead',
    k: 'minor',
    x: 261,
    y: 368,
    n: 'The Hallowmead',
    was: 'Gragalands',
    race: 'humans',
    d: 'Rolling grassland and horse-country west of the capital.',
  },
  {
    id: 'murkfens',
    k: 'region',
    x: 277,
    y: 427,
    n: 'The Murkfens',
    was: 'The Murkwood Fone',
    race: 'trolls',
    f: 'shadow',
    d: 'Mist-laden bog and blackwater pools where roaming troll broods hunt. The trolls here are allies of Yssalis Vard and raid Aurelhold from the west. The Murk-Mounds in its heart are best left unvisited.',
    notable: ['The Murk-Mounds'],
    adv: 'Swamp',
    ax: 262,
    ay: 412,
  },
  {
    id: 'khaz',
    k: 'cart',
    x: 172,
    y: 471,
    n: 'Durnholt',
    pre: 'The Ironbold Mountains',
    race: 'dwarves',
    f: 'free',
    was: 'The Iranbold Mountains / Khaz-Durum',
    d: 'The unbroken western spine of Aethelgard. Behind the Grand Gate of Durnholt (the great door carved in the mountainside) lie columned halls, mines and the Smelting-Forges of Deep-Delve.',
    notable: [
      'The Grand Gate of Durnholt',
      'The Smelting-Forges of Deep-Delve',
    ],
    adv: 'Dungeon',
    ax: 172,
    ay: 440,
  },
  {
    id: 'ashford',
    k: 'town',
    x: 386,
    y: 454,
    n: 'Ashford',
    race: 'humans',
    f: 'free',
    was: 'Esotten',
    d: 'A river-crossing town south of the capital, with a garrison doubled since the smoke over Malakor thickened.',
  },
  {
    id: 'brackenford',
    k: 'town',
    x: 404,
    y: 499,
    n: 'Brackenford',
    race: 'humans',
    f: 'free',
    was: 'Rofiast / Villagen',
    d: 'Farming villages strung along the southern road. Home town of Errik the smith.',
  },
  {
    id: 'elencoran',
    k: 'town',
    x: 504,
    y: 280,
    n: 'Elen-Coran',
    race: 'highelves',
    f: 'free',
    was: 'Fabte',
    d: 'The White Spires of Elen-Coran rise over the coastal bluffs, the elven capital and seat of the Silver Throne, held by High King Halin X.',
  },
  {
    id: 'elenaria',
    k: 'cart',
    x: 573,
    y: 327,
    n: 'Elenaria',
    race: 'highelves',
    f: 'free',
    d: "The realm of the High Elves on Aethelgard's eastern shore, with marble quays, sunlit maritime woods and the finest navy in the West.",
    notable: [
      'The White Spires of Elen-Coran',
      'The Academy of the Silver Veil',
      'The naval watch-citadels',
    ],
  },
  {
    id: 'silverveil',
    k: 'town',
    x: 549,
    y: 396,
    n: 'Silverveil',
    race: 'highelves',
    f: 'free',
    was: 'Dadlop',
    d: 'The Academy of the Silver Veil, where the elves teach the arcane arts, and where some knowledge is guarded rather than taught. Under a new directive from the King, spies now search the land for raw, powerful recruits.',
  },
  {
    id: 'carrow',
    k: 'sea',
    x: 523,
    y: 428,
    n: 'Carrow Bay',
    two: ['Carrow', 'Bay'],
    was: 'Carrpiean Bay',
    d: 'A busy bay between Elenaria and Valoria, crossed by merchant lanes from Port Halcyon.',
  },
  {
    id: 'threndall',
    k: 'capital',
    kl: 'City',
    x: 470,
    y: 548,
    n: 'Threndall',
    race: 'humans',
    f: 'shadow',
    d: "A large walled city on the plain just north of Malakor's mountains. Its people are firmly on the side of Yssalis Vard, and reliable sources say it is where he is sending his troops from Malakor to be mobilised.",
    adv: 'City',
    ax: 473,
    ay: 522,
  },
  {
    id: 'saltcombe',
    k: 'town',
    x: 462,
    y: 467,
    n: 'Saltcombe',
    race: 'humans',
    f: 'free',
    was: 'Wilagm',
    d: "A fishing village and salt-pan town on the coast east of Aurelhold, within reach of Malakor's boat raiders. Its mill is worked by Symone and her father.",
  },
  {
    id: 'halcyon',
    k: 'town',
    x: 566,
    y: 467,
    n: 'Port Halcyon',
    race: 'humans',
    f: 'free',
    was: 'Fluaures',
    d: "Valoria's great sea-port and the West's gateway to the Dividing Ocean, full of smugglers, sailors and spies from every shore. Home of Reuel Smith's forge, which makes frames for the shipyards.",
    adv: 'Port',
    ax: 556,
    ay: 452,
  },
  {
    id: 'mordraken',
    k: 'cart',
    x: 799,
    y: 284,
    n: "of Mor'Draken",
    pre: 'The Dark Elven Kingdom',
    full: "Mor'Draken",
    race: 'darkelves',
    f: 'shadow',
    was: "The Dark Orcn Kingdom of Mor'Draken",
    d: "A kingdom of ash-streaked headlands and cold sea-fogs on Ostaria's western cliffs. Its corsair fleets will carry the Shadow Host across the Dividing Ocean.",
    notable: ['Draken-Gha, the Sunken Fortress', 'The Iron-Vein Keeps'],
  },
  {
    id: 'wraith',
    k: 'sea',
    x: 731,
    y: 338,
    n: 'The Wraith Strait',
    was: 'Dretimitsat',
    d: "Fog-bound waters off Mor'Draken where ships vanish.",
  },
  {
    id: 'drakengha',
    k: 'town',
    x: 778,
    y: 370,
    n: 'Draken-Gha',
    race: 'darkelves',
    f: 'shadow',
    was: 'Charb',
    d: 'The Sunken Fortress, an obsidian bastion sunk into the sea cliffs with drowned sea-caves below.',
    adv: 'Dungeon',
    ax: 792,
    ay: 330,
  },
  {
    id: 'shoals',
    k: 'sea',
    x: 811,
    y: 395,
    n: 'Serpent Shoals',
    two: ['Serpent', 'Shoals'],
    was: 'Somcf Bool',
    d: 'Treacherous shallows where sea-serpents breed.',
  },
  {
    id: 'fevermarsh',
    k: 'minor',
    x: 892,
    y: 391,
    n: 'Fevermarsh',
    was: 'Swemps Sinongle',
    d: 'Steaming lowland where the steppe rivers die into the jungle.',
  },
  {
    id: 'corsair',
    k: 'sea',
    x: 720,
    y: 452,
    n: 'The Corsair Isles',
    was: 'Archelages',
    d: 'An island ring in mid-ocean, contested by pirates, merchant navies and Dark Elf raiders.',
    adv: 'Islands',
    ax: 690,
    ay: 430,
  },
  {
    id: 'ocean',
    k: 'sea',
    big: 1,
    x: 699,
    y: 493,
    n: 'The Great Dividing Ocean',
    two: ['The Great', 'Dividing Ocean'],
    d: 'The open sea that parts West from East, and the only barrier between the Free Peoples and the Shadow Host.',
  },
  {
    id: 'jungles',
    k: 'region',
    x: 879,
    y: 449,
    n: 'The Serpent Jungles',
    was: 'The Serpent Jungfes',
    f: 'none',
    d: 'Disease-ridden equatorial rainforest full of great beasts, venomous plants and the overgrown temples of a forgotten people.',
    adv: 'Jungle',
    ax: 860,
    ay: 432,
  },
  {
    id: 'kesh',
    k: 'region',
    big: 1,
    x: 982,
    y: 292,
    n: 'The Great Steppes of Kesh',
    two: ['The Great Steppes', 'of Kesh'],
    race: 'humans',
    f: 'none',
    d: 'Boundless grassland ridden by the free Kesh clans, who build no walls and bend no knee. Both the West and Malakor will want their horsemen.',
    notable: ['Kesh-Tor, the clan-moot', 'Hrafnwick'],
  },
  {
    id: 'keshtor',
    k: 'town',
    x: 920,
    y: 361,
    n: 'Kesh-Tor',
    race: 'humans',
    f: 'none',
    was: 'Mardencrn',
    d: 'A plateau of megalithic stone circles where the clans meet at the solstice moots.',
  },
  {
    id: 'skarn',
    k: 'cart',
    x: 1204,
    y: 311,
    n: 'of Skarn',
    pre: 'The Troll Fens',
    full: 'The Troll Fens of Skarn',
    race: 'trolls',
    f: 'shadow',
    was: 'The Trall Fens of Skarn',
    d: 'Brackish bayou and peat bog around Eastron Bay, ruled by the biggest troll broods in Kaldor.',
    notable: ['Skarn-Grip'],
  },
  {
    id: 'skarngrip',
    k: 'town',
    x: 1131,
    y: 334,
    n: 'Skarn-Grip',
    race: 'trolls',
    f: 'shadow',
    was: 'Feremps',
    d: 'A sprawling mud-and-timber stockade built over sunken blackwood roots.',
  },
  {
    id: 'eastron',
    k: 'sea',
    x: 1203,
    y: 366,
    n: 'Eastron Bay',
    two: ['Eastron', 'Bay'],
    d: 'A great eastern bay bordered by the Skarn fens.',
  },
  {
    id: 'redwastes',
    k: 'region',
    big: 1,
    x: 1076,
    y: 412,
    n: 'The Red Wastes',
    f: 'none',
    d: 'Crimson dunes, salt beds and boiling springs at the dead centre of Ostaria. The desert divides the steppes from the monster-lands of the south.',
  },
  {
    id: 'saltreach',
    k: 'town',
    x: 1196,
    y: 417,
    n: 'Saltreach',
    f: 'none',
    was: 'Frgo',
    d: "A salt-traders' anchorage at the edge of the Wastes.",
  },
  {
    id: 'kael',
    k: 'sea',
    x: 1255,
    y: 417,
    n: "Kael's Isle",
    was: 'KSwamps',
    d: 'A wooded island off the east coast.',
  },
  {
    id: 'grogmar',
    k: 'cart',
    x: 882,
    y: 536,
    n: "of Grog'Mar",
    pre: 'The Grodh Badlands',
    full: "The Grodh Badlands of Grog'Mar",
    race: 'orcs',
    f: 'shadow',
    d: 'Clay ravines and sandstone mesas walled by tribal ramparts, the war-dominion of the orcs.',
    notable: ['Grog-Morgat', 'The Bone-Gate'],
  },
  {
    id: 'grogmorgat',
    k: 'town',
    x: 839,
    y: 569,
    n: 'Grog-Morgat',
    race: 'orcs',
    f: 'shadow',
    was: 'Tonlid',
    d: 'A mesa-top fortress of iron-bound timber, the war-capital of the orc tribes.',
  },
  {
    id: 'bonegate',
    k: 'town',
    x: 926,
    y: 612,
    n: 'The Bone-Gate',
    race: 'orcs',
    f: 'shadow',
    was: 'Bdchln',
    d: 'A rampart of bone and timber facing the southern coast.',
  },
  {
    id: 'zix',
    k: 'cart',
    x: 1034,
    y: 516,
    n: 'of Zix',
    pre: 'The Goblin Warrens',
    full: 'The Goblin Warrens of Zix',
    race: 'goblins',
    f: 'shadow',
    was: 'The Gubliu Worrens of Zix',
    d: 'Honeycombed hills of burrows, sinkholes and cliff-dwellings south of the Red Wastes.',
    notable: ['Zix-Chasm'],
  },
  {
    id: 'zixchasm',
    k: 'town',
    x: 997,
    y: 561,
    n: 'Zix-Chasm',
    race: 'goblins',
    f: 'shadow',
    was: 'Narrana',
    d: 'The Warren-Mound, a labyrinth of tunnels, collapse-traps and scrap-iron forges.',
    adv: 'Dungeon',
    ax: 1000,
    ay: 545,
  },
  {
    id: 'galinmere',
    k: 'town',
    x: 1061,
    y: 573,
    n: 'Galinmere',
    race: 'goblins',
    f: 'shadow',
    was: 'the Galin Mereron',
    d: "A stilt-village on the fen's edge where goblin scavengers trade with whatever crawls out of the Rotmire.",
  },
  {
    id: 'rotmire',
    k: 'region',
    x: 1079,
    y: 614,
    n: 'The Rotmire',
    was: 'The Troll Fone of Skarn (duplicate)',
    race: 'trolls',
    f: 'shadow',
    d: 'A drowned southern fenland between Zix and Thrag where trolls and goblins fight over carrion.',
  },
  {
    id: 'thrag',
    k: 'cart',
    x: 1207,
    y: 542,
    n: 'of Thrag',
    pre: 'The Ogre Crags',
    full: 'The Ogre Crags of Thrag',
    race: 'ogres',
    f: 'shadow',
    was: 'The Ogre Graga of Thrrg',
    d: "Sheer granite fortress-country on Ostaria's south-eastern rim. The Skull-Perch, a crude giant keep, commands the strait.",
    notable: ['The Skull-Perch of Thrag'],
  },
  {
    id: 'gasaan',
    k: 'sea',
    x: 1279,
    y: 605,
    n: 'The Gasaan Deep',
    two: ['The Gasaan', 'Deep'],
    was: 'Gasaan Ocean',
    d: 'The unexplored eastern ocean.',
  },
  {
    id: 'mournwater',
    k: 'sea',
    x: 229,
    y: 560,
    n: 'Mournwater Bay',
    two: ['Mournwater', 'Bay'],
    was: 'Mugeny Bay',
    d: "Grey water under Malakor's western cliffs, choked with ash-fall.",
  },
  {
    id: 'marchwatch',
    k: 'town',
    x: 286,
    y: 511,
    n: 'Marchwatch',
    race: 'humans',
    f: 'free',
    was: 'Monasthnta',
    d: "Valoria's southern border-fort, the first wall Malakor must break.",
  },
  {
    id: 'blackgate',
    k: 'town',
    dark: 1,
    x: 353,
    y: 561,
    n: 'The Cinder Gate',
    race: 'humans',
    f: 'shadow',
    d: "A fortified pass through Malakor's northern ridges, the only road north for an army.",
  },
  {
    id: 'malakor',
    k: 'cart',
    x: 409,
    y: 636,
    n: 'of Malakor',
    pre: 'The Burnt Realm',
    full: 'The Burnt Realm of Malakor',
    race: 'humans',
    f: 'shadow',
    was: 'The Dresd So vire of Malaker',
    d: "A scorched southern peninsula of ash plains and sulphur vents, burned by its own lord. Yssalis Vard, a human master of Fire kept alive for 300 years by corrupt magic, rules from the Caldera Spire, a tower of black basalt in a dead volcano's caldera. Shadow-sworn dynasts are his captains, and the monstrous races of the East answer his summons. Beaten back twice, he is waking for the third time.",
    notable: ['The Caldera Spire', 'The Cinder Gate', 'The slave-quarries'],
    adv: 'Dungeon',
    ax: 412,
    ay: 600,
  },
  {
    id: 'embers',
    k: 'sea',
    x: 519,
    y: 563,
    n: 'The Bay of Embers',
    two: ['The Bay', 'of Embers'],
    was: 'Iliumoian Bay',
    d: "Waters that glow at night with ash and vent-fire off Malakor's eastern shore.",
  },
  {
    id: 'coralteeth',
    k: 'sea',
    x: 618,
    y: 563,
    n: 'The Coral Teeth',
    was: 'Arpielagos',
    d: 'A crescent of reefs and jungle islets south of the Dividing Ocean.',
  },
  {
    id: 'maw',
    k: 'sea',
    mid: 1,
    x: 742,
    y: 641,
    r: 8,
    n: 'The Frostbound Maw',
    d: 'A labyrinth of sea-ice and bergs that has swallowed every expedition sent south.',
  },
  {
    id: 'sundered',
    k: 'region',
    x: 672,
    y: 712,
    n: 'The Sundered Ice',
    was: 'The Antarctic Reaches',
    f: 'none',
    d: 'The southern ice that seals the edge of the known world.',
  },
]
const ADVTXT = {
  Port: "Port adventure: docks, taverns and smugglers' cellars",
  Jungle: 'Jungle expedition: ruined temples and great beasts',
  Dungeon: 'Dungeon: underground halls, crypts or sea-caves',
  City: 'City map: streets, keep and court',
  Swamp: 'Swamp crossing',
  Forest: 'Forest realm',
  Islands: 'Island-hopping by ship',
}

/* ---------- state ---------- */
const KEY = 'kaldor-labels-v1'
let ov = {}
try {
  ov = JSON.parse(localStorage.getItem(KEY) || '{}')
} catch (e) {}
const hist = []
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(ov))
  } catch (e) {}
}
const get = (p) => Object.assign({}, p, ov[p.id] || {})
const all = () => {
  const base = P.map(get)
  for (const id in ov)
    if (ov[id].custom && !P.find((p) => p.id === id)) base.push(ov[id])
  return base.filter((p) => !p.gone)
}
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  )

const vp = document.getElementById('vp'),
  stage = document.getElementById('stage'),
  lab = document.getElementById('labels'),
  panel = document.getElementById('panel'),
  pb = document.getElementById('pb')
let z = 1,
  tx = 0,
  ty = 0,
  sel = null,
  hlRace = null,
  edit = false

/* ---------- render labels ---------- */
function inner(p) {
  const n = esc(p.n)
  if (p.k === 'title') return `${esc(p.pre)}<b>${n}</b>`
  if (p.k === 'cart') return p.pre ? `${esc(p.pre)}<b>${n}</b>` : `<b>${n}</b>`
  if (p.sub)
    return `${n}<br><span style="font:italic 9px 'IM Fell English',serif;letter-spacing:0">${esc(p.sub)}</span>`
  if (p.two && !ov[p.id]?.n) return p.two.map(esc).join('<br>')
  return n
}
function render() {
  const ps = all()
  lab.innerHTML =
    ps
      .map((p) => {
        const c = [
          'L',
          'k-' + p.k,
          p.big ? 'big' : '',
          p.mid ? 'mid' : '',
          p.dark ? 'dark' : '',
          p.k === 'cart' && !p.pre ? 'one' : '',
          p.id === sel ? 'sel' : '',
        ].join(' ')
        const adv =
          p.adv && !edit
            ? `<i class="adv" style="left:${p.ax}px;top:${p.ay}px"></i>`
            : ''
        return `<div class="${c}" data-id="${esc(p.id)}" style="left:${p.x}px;top:${p.y}px;--r:${p.r || 0}deg" tabindex="0" role="button" aria-label="${esc(p.full || p.n)}">${inner(p)}</div>${adv}`
      })
      .join('') +
    Object.entries(RACES)
      .map(
        ([k, r]) =>
          `<button class="lg${hlRace === k ? ' on' : ''}" data-race="${k}" style="left:${r.sx + 7}px;top:${r.sy}px">${r.n}</button>`,
      )
      .join('')
  applyHL()
}
function applyHL() {
  document.body.classList.toggle('hl', !!hlRace)
  lab.querySelectorAll('.L').forEach((el) => {
    const p = all().find((q) => q.id === el.dataset.id)
    el.classList.toggle('hit', !!(hlRace && p && p.race === hlRace))
  })
}

/* ---------- panel ---------- */
function chips(p) {
  const out = []
  if (p.f && FAC[p.f] && p.f !== 'mixed')
    out.push(`<span class="chip ${FAC[p.f][0]}">${FAC[p.f][1]}</span>`)
  if (p.race && RACES[p.race])
    out.push(
      `<button class="chip link" style="text-decoration:none" data-race="${p.race}">${RACES[p.race].n}</button>`,
    )
  if (p.adv) out.push(`<span class="chip mapc">◆ ${esc(p.adv)} map</span>`)
  return out.length ? `<div class="chips">${out.join('')}</div>` : ''
}
function showHome() {
  setTab('atlas')
  pb.innerHTML = `<button class="close" aria-label="Close">×</button>
  <h2>The World of Kaldor</h2>
  <p>Two continents divided by an ocean. In the West the Free Peoples hold Aethelgard. In the East, and in the volcanic south of Aethelgard itself, the Shadow Host gathers under Yssalis Vard, Lord of Malakor.</p>
  <div class="factions"><div style="background:var(--free-bg);color:var(--free)"><b>The Free Peoples</b>Valoria, Elenaria, the Sylvanwood, Durnholt</div><div style="background:var(--shadow-bg);color:var(--shadow)"><b>The Shadow Host</b>Malakor, Mor'Draken, Grog'Mar, Zix, Thrag, Skarn</div></div>
  <p>The Kesh clans of the steppes are <b>unaligned</b>, and both sides will want their horsemen.</p>
  <h3>How to use this map</h3>
  <ul><li>Click any name for its entry, or a race in the legend to light up its lands.</li><li><span style="color:var(--blood)">◆</span> marks a place planned to have its own local map: a port, jungle, dungeon or city.</li><li><b>Edit labels</b> lets you drag, rename and add places, then export them as JSON for the game.</li></ul>
  <h3>Races</h3><ul>${Object.entries(RACES)
    .map(
      ([k, r]) =>
        `<li><button class="link" data-race="${k}">${r.n}</button></li>`,
    )
    .join('')}</ul>`
}
function showPlace(id) {
  const p = all().find((q) => q.id === id)
  if (!p) return
  if (p.k === 'title' || p.k === 'legend') {
    showHome()
    return
  }
  setTab('atlas')
  const nm = p.full || (p.pre && p.k === 'cart' ? p.pre + ' ' + p.n : p.n)
  const kind =
    p.kl ||
    {
      continent: 'Continent',
      region: 'Region',
      minor: 'Landmark',
      sea: 'Waters',
      town: 'Settlement',
      capital: 'Capital',
      cart: 'Realm',
    }[p.k] ||
    ''
  pb.innerHTML = `<button class="close" aria-label="Close">×</button>
  <div style="font:italic 15px 'IM Fell English',serif;color:var(--muted)">${kind}</div>
  <h2>${esc(nm)}</h2>${chips(p)}
  <p>${esc(p.d || 'No notes yet.')}</p>
  ${p.notable ? `<h3>Notable places</h3><ul>${p.notable.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
  ${p.adv ? `<h3>Local map</h3><p>${esc(ADVTXT[p.adv] || p.adv)}</p>` : ''}
  ${chronFor(p.id)}
  ${p.was ? `<div class="was">Original's label: <i>${esc(p.was)}</i></div>` : ''}
  <p style="margin-top:16px"><button class="link" data-home>← All of Kaldor</button></p>`
  panel.classList.add('open')
}
function showRace(k) {
  setTab('atlas')
  const r = RACES[k]
  const lands = all().filter((p) => p.race === k && p.k !== 'town')
  pb.innerHTML = `<button class="close" aria-label="Close">×</button>
  <div style="font:italic 15px 'IM Fell English',serif;color:var(--muted)">Race</div>
  <h2>${r.n}</h2>${r.f !== 'mixed' ? `<div class="chips"><span class="chip ${FAC[r.f][0]}">${FAC[r.f][1]}</span></div>` : ''}
  <p>${esc(r.d)}</p>
  ${chronFor('race:' + k)}
  <h3>Lands</h3><ul>${lands.map((p) => `<li><button class="link" data-go="${p.id}">${esc(p.full || (p.pre && p.k === 'cart' ? p.pre + ' ' + p.n : p.n))}</button></li>`).join('')}</ul>
  <p style="margin-top:16px"><button class="link" data-home>← All of Kaldor</button></p>`
  panel.classList.add('open')
}
panel.addEventListener('click', (e) => {
  const t = e.target.closest('button')
  if (!t) return
  if (t.classList.contains('close')) {
    panel.classList.remove('open')
    return
  }
  if (t.dataset.race) {
    setRace(t.dataset.race)
    return
  }
  if (t.dataset.go) {
    select(t.dataset.go, true)
    return
  }
  if ('home' in t.dataset) {
    sel = null
    setRace(null)
    showHome()
  }
})
function setRace(k) {
  hlRace = hlRace === k && k ? null : k
  render()
  if (hlRace) showRace(hlRace)
  else showHome()
}
function select(id, fly) {
  sel = id
  render()
  showPlace(id)
  if (fly) {
    const p = all().find((q) => q.id === id)
    if (p) flyTo(p.x, p.y, Math.max(z, 2.2))
  }
}

/* ---------- the Chronicle (chronicle.md) ---------- */
const CHMAP = {
  Aethelgard: ['aethelgard'],
  Ostaria: ['ostaria'],
  'The Kingdom of Valoria': ['valoria'],
  Elenaria: ['elenaria'],
  'The Sylvanwood': ['sylvanwood'],
  'The Whispering Pines': ['pines'],
  Durnholt: ['khaz'],
  'The Burnt Realm of Malakor': ['malakor'],
  'Mor’Draken': ['mordraken'],
  'The Great Steppes of Kesh': ['kesh'],
  'The Grodh Badlands of Grog’Mar': ['grogmar'],
  'The Goblin Warrens of Zix': ['zix'],
  'The Troll Fens of Skarn': ['skarn'],
  'The Ogre Crags of Thrag': ['thrag'],
  'The Murkfens': ['murkfens'],
  'The Rotmire': ['rotmire'],
  'The Red Wastes': ['redwastes'],
  'The Serpent Jungles': ['jungles'],
  'The Wildlands': ['wildlands'],
  Nordhrim: ['nordhrim'],
  'The Great Dividing Ocean': ['ocean'],
  'The Frostbound Maw and the Sundered Ice': ['maw', 'sundered', 'gasaan'],
  Humans: ['race:humans'],
  'High Elves': ['race:highelves'],
  'Wood Elves': ['race:woodelves'],
  'Dark Elves': ['race:darkelves'],
  Orcs: ['race:orcs'],
  Goblins: ['race:goblins'],
  Trolls: ['race:trolls'],
  Ogres: ['race:ogres'],
  Dwarves: ['race:dwarves'],
}
const CH = { intro: [], ages: [], entries: {} }
let chReady = false,
  chScroll = 0
function parseChron(md) {
  let sec = '',
    cur = null,
    skip = false
  for (const raw of md.split(/\r?\n/)) {
    const l = raw.trim()
    if (l.startsWith('# ')) {
      continue
    }
    if (l.startsWith('## ')) {
      sec = l.slice(3)
      cur = null
      continue
    }
    if (l.startsWith('### ')) {
      const t = l.slice(4)
      skip = false
      if (sec === 'The five ages') {
        cur = { t, when: '', gist: '', paras: [] }
        CH.ages.push(cur)
      } else {
        cur = { t, line: '', paras: [] }
        ;(CHMAP[t] || []).forEach((id) => (CH.entries[id] = cur))
      }
      continue
    }
    if (!l) continue
    if (!cur) {
      if (!sec) CH.intro.push(l)
      continue
    }
    if (sec === 'The five ages') {
      if (/^\*[^*].*\*$/.test(l) && !cur.when) cur.when = l.slice(1, -1)
      else if (!cur.gist) cur.gist = l
      else cur.paras.push(l)
      continue
    }
    if (l.startsWith('Places named')) {
      skip = true
      continue
    }
    if (skip || l.startsWith('- ')) continue
    if (l.startsWith('From the atlas:')) continue
    if (!cur.line) cur.line = l
    else cur.paras.push(l)
  }
  chReady = true
}
let NRE = null,
  NID = {}
function buildNames() {
  const L = []
  for (const p of all()) {
    if (p.k === 'legend' || p.k === 'title') continue
    for (const nm of [
      p.full,
      p.k === 'cart' && p.pre ? p.pre + ' ' + p.n : null,
      p.n,
    ])
      if (nm && nm.length > 4 && !nm.startsWith('of ')) {
        for (const v of [nm, nm.startsWith('The ') ? nm.slice(4) : null]) {
          if (!v || v.length < 5) continue
          const key = v.replace(/'/g, '’')
          if (!NID[key]) {
            NID[key] = p.id
            L.push(key)
          }
        }
      }
  }
  L.sort((a, b) => b.length - a.length)
  NRE = new RegExp(
    '(' +
      L.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') +
      ')(?![\\w-])',
    'g',
  )
}
function linky(t, seen) {
  if (!NRE) buildNames()
  const s = t.replace(/'/g, '’')
  let out = '',
    i = 0,
    m
  NRE.lastIndex = 0
  while ((m = NRE.exec(s))) {
    const id = NID[m[1]]
    out += md(s.slice(i, m.index))
    if (id && !seen.has(id)) {
      seen.add(id)
      out += `<button class="link" data-go="${esc(id)}">${esc(m[1])}</button>`
    } else out += esc(m[1])
    i = m.index + m[1].length
  }
  return out + md(s.slice(i))
}
const md = (t) =>
  esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
function chronFor(id) {
  const e = CH.entries[id]
  if (!e) return ''
  const seen = new Set([id.replace('race:', '')])
  return `<h3>From the chronicle</h3><div class="chron">${e.paras.map((x) => `<p>${linky(x, seen)}</p>`).join('')}</div>`
}
function setTab(t) {
  document.getElementById('tbAtlas').classList.toggle('on', t === 'atlas')
  document.getElementById('tbChron').classList.toggle('on', t === 'chron')
}
function showChron() {
  setTab('chron')
  if (!chReady) {
    pb.innerHTML = '<p style="margin-top:12px">Unrolling the chronicle…</p>'
    return
  }
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']
  pb.innerHTML = `<button class="close" aria-label="Close">×</button>
  <h2>The Chronicle of Kaldor</h2>
  ${CH.intro.map((x) => `<p>${md(x)}</p>`).join('')}
  <div class="agenav">${CH.ages.map((a, i) => `<button data-age="${i}">${esc(a.t.split('. ')[0] || roman[i])}</button>`).join('')}</div>
  ${CH.ages
    .map((a, i) => {
      const seen = new Set()
      return `<section class="age chron" id="age${i}"><h3>${esc(a.t)}</h3>${a.when ? `<p class="when">${md(a.when)}</p>` : ''}${a.gist ? `<p class="gist">${md(a.gist)}</p>` : ''}${a.paras.map((x) => `<p>${linky(x, seen)}</p>`).join('')}</section>`
    })
    .join('')}`
  panel.classList.add('open')
  panel.scrollTop = chScroll
}
document.getElementById('tbChron').onclick = () => showChron()
document.getElementById('tbAtlas').onclick = () => {
  sel = null
  hlRace = null
  render()
  showHome()
}
panel.addEventListener('scroll', () => {
  if (document.getElementById('tbChron').classList.contains('on'))
    chScroll = panel.scrollTop
})
panel.addEventListener('click', (e) => {
  const b = e.target.closest('[data-age]')
  if (b) {
    const el = document.getElementById('age' + b.dataset.age)
    if (el) panel.scrollTo({ top: el.offsetTop - 60, behavior: 'smooth' })
  }
})
fetch('chronicle.md')
  .then((r) => (r.ok ? r.text() : Promise.reject()))
  .then((t) => {
    parseChron(t)
    if (document.getElementById('tbChron').classList.contains('on')) showChron()
    else if (sel) showPlace(sel)
  })
  .catch(() => {
    chReady = true
  })

/* ---------- view: pan & zoom ---------- */
const MINZ = () =>
    Math.min(vp.clientWidth / 1344, vp.clientHeight / 756) * 0.98,
  MAXZ = 6
function clamp() {
  const w = 1344 * z,
    h = 756 * z,
    W = vp.clientWidth,
    H = vp.clientHeight
  tx = w < W ? (W - w) / 2 : Math.min(0, Math.max(W - w, tx))
  ty = h < H ? (H - h) / 2 : Math.min(0, Math.max(H - h, ty))
}
function apply() {
  clamp()
  stage.style.transform = `translate(${Math.round(tx)}px,${Math.round(ty)}px) scale(${z})`
  stage.style.setProperty('--inv', Math.min(2.2, Math.pow(z, -0.35)).toFixed(3))
}
function zoomAt(f, cx, cy) {
  const nz = Math.max(MINZ(), Math.min(MAXZ, z * f))
  const mx = (cx - tx) / z,
    my = (cy - ty) / z
  z = nz
  tx = cx - mx * z
  ty = cy - my * z
  apply()
}
function fit() {
  z = MINZ()
  tx = 0
  ty = 0
  apply()
}
let anim = 0
function flyTo(x, y, nz) {
  cancelAnimationFrame(anim)
  const s = { z, tx, ty },
    W = vp.clientWidth,
    H = vp.clientHeight
  nz = Math.max(MINZ(), Math.min(MAXZ, nz))
  const e = { z: nz, tx: W / 2 - x * nz, ty: H / 2 - y * nz }
  const t0 = performance.now(),
    D = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 550
  const step = (t) => {
    const k = Math.min(1, (t - t0) / D),
      q = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
    z = s.z + (e.z - s.z) * q
    tx = s.tx + (e.tx - s.tx) * q
    ty = s.ty + (e.ty - s.ty) * q
    apply()
    if (k < 1) anim = requestAnimationFrame(step)
  }
  anim = requestAnimationFrame(step)
}
vp.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    const r = vp.getBoundingClientRect()
    zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top)
  },
  { passive: false },
)
document.getElementById('zIn').onclick = () =>
  zoomAt(1.4, vp.clientWidth / 2, vp.clientHeight / 2)
document.getElementById('zOut').onclick = () =>
  zoomAt(1 / 1.4, vp.clientWidth / 2, vp.clientHeight / 2)
document.getElementById('zFit').onclick = fit

const ptrs = new Map()
let pan = null,
  pinch = null,
  dragL = null,
  moved = false,
  downT = null
vp.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.zb,#editbar')) return
  cancelAnimationFrame(anim)
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
  moved = false
  downT = e.target
  const L = e.target.closest('.L')
  if (edit && L && L.contentEditable !== 'true' && ptrs.size === 1) {
    const p = all().find((q) => q.id === L.dataset.id)
    dragL = { id: p.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y }
    vp.setPointerCapture(e.pointerId)
    return
  }
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()]
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }
    pan = null
    return
  }
  pan = { x: e.clientX, y: e.clientY, tx, ty }
  vp.setPointerCapture(e.pointerId)
  vp.classList.add('drag')
})
vp.addEventListener('pointermove', (e) => {
  const r = vp.getBoundingClientRect()
  if (edit)
    document.getElementById('coord').textContent =
      `x ${Math.round((e.clientX - r.left - tx) / z)} · y ${Math.round((e.clientY - r.top - ty) / z)}`
  if (!ptrs.has(e.pointerId)) return
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (dragL) {
    const dx = (e.clientX - dragL.sx) / z,
      dy = (e.clientY - dragL.sy) / z
    if (Math.abs(dx) + Math.abs(dy) > 1) moved = true
    const el = lab.querySelector(`[data-id="${CSS.escape(dragL.id)}"]`)
    if (el) {
      el.style.left = dragL.ox + dx + 'px'
      el.style.top = dragL.oy + dy + 'px'
    }
    return
  }
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()]
    const d = Math.hypot(a.x - b.x, a.y - b.y)
    zoomAt(d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top)
    pinch.d = d
    moved = true
    return
  }
  if (pan) {
    const dx = e.clientX - pan.x,
      dy = e.clientY - pan.y
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true
    tx = pan.tx + dx
    ty = pan.ty + dy
    apply()
  }
})
const up = (e) => {
  ptrs.delete(e.pointerId)
  vp.classList.remove('drag')
  if (dragL) {
    if (moved) {
      const el = lab.querySelector(`[data-id="${CSS.escape(dragL.id)}"]`)
      setOv(dragL.id, {
        x: Math.round(parseFloat(el.style.left)),
        y: Math.round(parseFloat(el.style.top)),
      })
    } else select(dragL.id)
    dragL = null
    return
  }
  if (ptrs.size < 2) pinch = null
  if (!ptrs.size) pan = null
  if (!moved && e.type === 'pointerup') {
    const T = downT || e.target,
      L = T.closest && T.closest('.L'),
      lg = T.closest && T.closest('.lg')
    if (lg) setRace(lg.dataset.race)
    else if (L && !edit) select(L.dataset.id)
  }
}
vp.addEventListener('pointerup', up)
vp.addEventListener('pointercancel', up)
lab.addEventListener('keydown', (e) => {
  if (
    (e.key === 'Enter' || e.key === ' ') &&
    e.target.classList.contains('L')
  ) {
    e.preventDefault()
    select(e.target.dataset.id)
  }
})

/* ---------- toggles ---------- */
const tog = (id, cls, inv) => {
  const b = document.getElementById(id)
  b.onclick = () => {
    const on = b.getAttribute('aria-pressed') !== 'true'
    b.setAttribute('aria-pressed', on)
    document.body.classList.toggle(cls, inv ? !on : on)
  }
}
tog('tLabels', 'nolabels', true)
tog('tTowns', 'notowns', true)
tog('tOrig', 'orig', false)
const tE = document.getElementById('tEdit')
tE.onclick = () => {
  edit = !edit
  tE.setAttribute('aria-pressed', edit)
  document.body.classList.toggle('edit', edit)
  render()
}

/* ---------- editing ---------- */
function setOv(id, patch) {
  hist.push(JSON.stringify(ov))
  ov[id] = Object.assign({}, ov[id] || {}, patch)
  save()
  render()
  if (sel === id) showPlace(id)
}
lab.addEventListener('dblclick', (e) => {
  if (!edit) return
  const L = e.target.closest('.L')
  if (!L) return
  const p = all().find((q) => q.id === L.dataset.id)
  L.contentEditable = 'true'
  L.textContent = p.n
  L.focus()
  document.getSelection().selectAllChildren(L)
  const done = (keep) => {
    L.contentEditable = 'false'
    const v = L.textContent.trim()
    if (keep && v && v !== p.n) setOv(p.id, { n: v })
    else render()
  }
  L.onkeydown = (k) => {
    if (k.key === 'Enter') {
      k.preventDefault()
      done(true)
    }
    if (k.key === 'Escape') done(false)
  }
  L.onblur = () => done(true)
})
document.getElementById('eAdd').onclick = () => {
  const id = 'c' + Date.now().toString(36)
  setOv(id, {
    id,
    custom: 1,
    k: 'town',
    n: 'New place',
    x: Math.round((vp.clientWidth / 2 - tx) / z),
    y: Math.round((vp.clientHeight / 2 - ty) / z),
    d: '',
  })
  select(id)
}
document.getElementById('eUndo').onclick = () => {
  if (!hist.length) return
  ov = JSON.parse(hist.pop())
  save()
  render()
}
const dlg = document.getElementById('dlg'),
  dX = document.getElementById('dlgX'),
  dM = document.getElementById('dlgMsg'),
  dOk = document.getElementById('dlgOk')
let dlgMode = ''
function openDlg(mode) {
  dlgMode = mode
  dM.textContent = ''
  document.getElementById('dlgT').textContent =
    mode === 'export'
      ? 'Export labels'
      : mode === 'import'
        ? 'Import labels'
        : 'Reset all edits?'
  document.getElementById('dlgP').textContent =
    mode === 'export'
      ? 'Every place with its map position (x, y in pixels of the 1344 × 756 map), ready to drop into the game.'
      : mode === 'import'
        ? 'Paste a JSON export here to restore its names and positions.'
        : 'This removes every rename, move and added place in this browser.'
  dX.style.display = mode === 'reset' ? 'none' : ''
  dX.value =
    mode === 'export'
      ? JSON.stringify(
          all()
            .filter((p) => p.k !== 'legend')
            .map(({ id, k, n, pre, x, y, r, race, f, d, notable, adv }) => ({
              id,
              kind: k,
              name: pre && k === 'cart' ? pre + ' ' + n : n,
              x,
              y,
              r,
              race,
              faction: f,
              desc: d,
              notable,
              localMap: adv,
            })),
          null,
          1,
        )
      : ''
  document.getElementById('dlgCopy').style.display =
    mode === 'export' ? '' : 'none'
  dOk.style.display = mode === 'export' ? 'none' : ''
  dOk.textContent = mode === 'reset' ? 'Reset' : 'Apply'
  dlg.showModal()
}
document.getElementById('eExport').onclick = () => openDlg('export')
document.getElementById('eImport').onclick = () => openDlg('import')
document.getElementById('eReset').onclick = () => openDlg('reset')
document.getElementById('dlgClose').onclick = () => dlg.close()
document.getElementById('dlgCopy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(dX.value)
    dM.textContent = 'Copied.'
  } catch (e) {
    dX.select()
    dM.textContent = 'Select all and copy by hand.'
  }
}
dOk.onclick = () => {
  if (dlgMode === 'reset') {
    hist.push(JSON.stringify(ov))
    ov = {}
    save()
    render()
    dlg.close()
    return
  }
  try {
    const arr = JSON.parse(dX.value)
    hist.push(JSON.stringify(ov))
    for (const q of arr) {
      const base = P.find((p) => p.id === q.id)
      const name = q.name
      if (base) {
        const n =
          base.pre && base.k === 'cart' && name.startsWith(base.pre + ' ')
            ? name.slice(base.pre.length + 1)
            : name
        ov[q.id] = Object.assign({}, ov[q.id] || {}, {
          n,
          x: q.x,
          y: q.y,
          d: q.desc ?? base.d,
        })
      } else
        ov[q.id] = {
          id: q.id,
          custom: 1,
          k: q.kind || 'town',
          n: name,
          x: q.x,
          y: q.y,
          d: q.desc || '',
          race: q.race,
          f: q.faction,
        }
    }
    save()
    render()
    dlg.close()
  } catch (err) {
    dM.textContent = 'That is not valid JSON from this map.'
  }
}

/* ---------- search ---------- */
const q = document.getElementById('q'),
  hits = document.getElementById('hits')
q.addEventListener('input', () => {
  const s = q.value.trim().toLowerCase()
  if (!s) {
    hits.style.display = 'none'
    return
  }
  const res = all()
    .filter(
      (p) =>
        p.k !== 'legend' &&
        p.k !== 'title' &&
        ((p.full || p.n) + ' ' + (p.pre || '') + ' ' + (p.was || ''))
          .toLowerCase()
          .includes(s),
    )
    .slice(0, 12)
  hits.innerHTML = res.length
    ? res
        .map(
          (p, i) =>
            `<button data-go="${esc(p.id)}" class="${i ? '' : 'on'}">${esc(p.full || (p.pre && p.k === 'cart' ? p.pre + ' ' + p.n : p.n))}<span>${esc(p.kl ? p.kl.toLowerCase() : { continent: 'continent', region: 'region', minor: 'landmark', sea: 'waters', town: 'town', capital: 'capital', cart: 'realm' }[p.k])}</span></button>`,
        )
        .join('')
    : '<div style="padding:10px 12px;color:var(--muted)">No place by that name</div>'
  hits.style.display = 'block'
})
q.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const b = hits.querySelector('button')
    if (b) {
      select(b.dataset.go, true)
      hits.style.display = 'none'
      q.blur()
    }
  }
  if (e.key === 'Escape') {
    hits.style.display = 'none'
  }
})
hits.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) {
    select(b.dataset.go, true)
    hits.style.display = 'none'
  }
})
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.search')) hits.style.display = 'none'
})

/* ---------- boot ---------- */
addEventListener('resize', () => {
  if (z < MINZ()) fit()
  else apply()
})
const start = (d) => {
  if (d && d.ov) ov = d.ov
  render()
  showHome()
  fit()
  if (d && d.sel) select(d.sel)
}
window.claude?.hot?.snapshot?.(() => ({ ov, sel }))
document.fonts?.ready.then(() => render())
window.claude?.hot?.ready
  ? window.claude.hot.ready(start)
  : start(window.claude?.hot?.data ?? {})
