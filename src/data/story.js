// The story's scenes. Each one belongs to a map and starts either when the
// party arrives on that map (on: 'enter') or when the hero walks into an area
// (on: 'area'). `when` checks the story flags; a scene sets a flag with its
// own id when it finishes, so it plays once (unless it says repeat: true).
//
// 'hero' is Eleanor, the party leader. Other people are brought on with
// spawn and taken off with remove. Positions are tiles: [x, y].
//
// Steps: say, walk, wait, spawn, remove, place, face, fall, rise, follow,
// unfollow, splash, fade, tint, flag, join, toast, caption, save, travel,
// together (several at once), and a plain [ ... ] list for a sequence.

const R = (text) => ({ speaker: 'Reuel', text })
const E = (text) => ({ speaker: 'Eleanor', text })
const K = (text) => ({ speaker: 'Kelvin', text })
const T = (text) => ({ speaker: 'Tves', text })
const N = (text) => ({ text }) // narration

export const STORY = [
  // ---- 1. The forge, after dinner ------------------------------------------
  {
    id: 'forge-talk',
    map: 'reuels-forge',
    on: 'enter',
    when: (f) => !f['forge-talk'],
    steps: [
      { tint: 'evening' },
      { spawn: 'kelvin', sprite: 'kelvin', at: [16, 6] },
      { caption: 'Port Halcyon', sub: 'Reuel’s forge, after dinner' },
      { wait: 1.2 },
      {
        say: [
          R(
            'Eleanor, love, come and sit with me a moment. Kelvin, stay. You’ll want to hear this too.',
          ),
        ],
      },
      { walk: 'hero', to: [19, 6] },
      {
        say: [
          R(
            'There are strangers in the Port. Men from the north, asking after anyone with a touch of magic about them.',
          ),
          E('Asking? Asking what?'),
          R(
            'Who, and where, and how young. I don’t know what’s behind it, and that’s what worries me.',
          ),
          R(
            'And it isn’t only the north. There’s trouble brewing in the south, between Threndall and the Lord of Malakor. Raiders have come at the coast from the sea in the east.',
          ),
          K('Four roads out of Halcyon, and three of them lead into trouble.'),
          R(
            'Which is why Kelvin and I want you in Durnholt. The fortified city of the Dwarves. Behind those walls, nobody comes asking.',
          ),
          E('Durnholt? That’s weeks away!'),
          K(
            'It’s a dangerous road in itself. But it’s the least dangerous of the four, and I know it like the back of my hand. I’ve friends there.',
          ),
          R('You’ll go with Kelvin. Tonight.'),
          E('Then come with us.'),
          R(
            'I can’t leave the forge, love. The men here depend on it. And it’s easy enough for me to explain your going.',
          ),
          R(
            'Eleanor, you are a skilled metalworker. I can say to others that Kelvin has taken you to Durnholt to get experience in a Dwarven forge. Nobody will think twice.',
          ),
          R('Keep the medallion close. And keep it hidden.'),
          N(
            'Reuel holds her for a long moment. Neither of them says what they are both thinking.',
          ),
          R('Go on, the pair of you. Before I change my mind.'),
        ],
      },
      { fade: 'out' },
      { remove: 'kelvin' },
      { tint: 'night' },
      { flag: 'forge-talk' },
      { travel: 'port-halcyon', at: 'forge' },
    ],
  },

  // ---- 2. Out into the night -------------------------------------------------
  // Each time the party is in the Port before the chase (also after loading a
  // save), Kelvin walks with Eleanor.
  {
    id: 'night-walk',
    map: 'port-halcyon',
    on: 'enter',
    repeat: true,
    when: (f) => f['forge-talk'] && !f['tves-chase'],
    steps: [
      { tint: 'night' },
      { spawn: 'kelvin', sprite: 'kelvin', at: 'hero', follow: true },
      { toast: 'Night. Make for the west gate, with Kelvin at your side.' },
    ],
  },

  // ---- 3. The chase, near the west gate --------------------------------------
  {
    id: 'tves-chase',
    map: 'port-halcyon',
    on: 'area',
    area: { x: 1, y: 11, w: 9, h: 4 },
    when: (f) => f['forge-talk'] && !f['tves-chase'],
    steps: [
      { unfollow: 'kelvin' },
      {
        together: [
          { walk: 'hero', to: [8, 12] },
          { walk: 'kelvin', to: [9, 12] },
        ],
      },
      { face: 'hero', left: true },
      { face: 'kelvin', left: true },
      { say: [K('Hold up. Someone’s running this way.')] },
      {
        together: [
          [
            { spawn: 'tves', sprite: 'tves', at: [1, 6] },
            { walk: 'tves', to: [4, 13], speed: 9 },
            { fall: 'tves' },
          ],
          [
            { wait: 0.7 },
            { spawn: 'thug1', sprite: 'thug', at: [1, 6] },
            { spawn: 'thug2', sprite: 'thug', at: [1, 6] },
            { spawn: 'thug3', sprite: 'townsman', at: [1, 6] },
            { spawn: 'thug4', sprite: 'thug', at: [1, 6] },
            {
              together: [
                { walk: 'thug1', to: [3, 13], speed: 7 },
                [{ wait: 0.25 }, { walk: 'thug2', to: [4, 12], speed: 7 }],
                [{ wait: 0.5 }, { walk: 'thug3', to: [3, 12], speed: 7 }],
                [{ wait: 0.75 }, { walk: 'thug4', to: [2, 13], speed: 7 }],
              ],
            },
          ],
        ],
      },
      {
        say: [
          N('The young man trips over in the road. The men surround him.'),
          K('That’s Tves. He’s done the odd bit of labouring at the forge.'),
          {
            speaker: 'Card player',
            text: 'Think you can outsmart us, Tves? You cheating scum! We’ll take our coin back and give you a kicking in return.',
          },
        ],
      },
      { wait: 0.4 },
      { splash: ['thug1', 'thug2', 'thug3', 'thug4'] },
      {
        say: [
          N('All of a sudden the men are drenched in water.'),
          { speaker: 'Card player', text: 'What in the—?!' },
          N('Everyone is amazed. Nobody more than Tves.'),
        ],
      },
      { walk: 'kelvin', to: [5, 13], speed: 9 },
      { rise: 'tves' },
      { face: 'kelvin', left: true },
      { say: [K('Up, lad. Now!')] },
      { fade: 'out' },
      { remove: 'thug1' },
      { remove: 'thug2' },
      { remove: 'thug3' },
      { remove: 'thug4' },
      { place: 'hero', at: [1, 12], flip: false },
      { place: 'kelvin', at: [2, 12], flip: true },
      { place: 'tves', at: [2, 13], flip: true },
      { fade: 'in' },
      {
        say: [
          N('Just before they leave the Port, Kelvin grabs Tves.'),
          K('That was your doing?'),
          T('I… I… don’t know!'),
          N(
            'Kelvin looks at Tves’s hands. They are wet, and so are the sleeves of his cloak.',
          ),
          N(
            'Kelvin has seen magic before, but he says no more. Inside, he knows he now has a second ward to protect.',
          ),
          K(
            'I think, young man, you should come with me and Eleanor here. It seems you’ll be facing trouble here in Halcyon if you stay.',
          ),
          T('…Aye. Anywhere but here.'),
        ],
      },
      { join: 'tves' },
      { remove: 'kelvin' },
      { remove: 'tves' },
      { toast: 'Tves joins the party.' },
      { save: true },
    ],
  },

  // ---- 4. Dawn on the west road ----------------------------------------------
  {
    id: 'dawn',
    map: 'aethelgard',
    on: 'enter',
    when: (f) => f['tves-chase'] && !f.dawn,
    steps: [
      { tint: null },
      { wait: 0.6 },
      {
        say: [
          N(
            'Dawn finds them on the west road, with Port Halcyon at their backs.',
          ),
          K('Durnholt’s a long way. Best foot forward.'),
          N(
            'Arrow keys to walk; walk into people to talk; Esc for the menu; M for the map of Aethelgard. Look out for healing herbs off the road.',
          ),
        ],
      },
    ],
  },
]
