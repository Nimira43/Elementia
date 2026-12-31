# Elementia

The opening of the story and the whole of Aethelgard to roam. A new game starts in Reuel's forge after dinner. Eleanor and Kelvin slip out into the night-time Port, run into Tves being chased by card players near the west gate, and leave together at dawn. Then the big world map is open: Aethelgard, from the snows of Nordhrim to the ash of Malakor, with fifteen towns, roads between them, healing herbs, and bandits and wolves on the road west of the Port (**Battle incoming!!!**), fought on a tactical grid. Towns are designed in the map editor.

## Run it

```bash
npm install
npm run dev        # the game: http://localhost:5173
npm run editor     # the map editor: http://localhost:5173/editor.html
npm run build      # static build of both in dist/
npm run format     # Prettier (no semicolons, single quotes)
```

Add `?auto` to the URL to let the AI play the party's turns too (handy for testing battles).

## Controls

| Where               | Keys                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Title               | Arrows / Enter, or mouse                                                                                                                              |
| World map and towns | Arrows or WASD to walk, walk into people to talk, Enter to advance text, M for the map of Aethelgard, Esc for menu (Resume / Bag / Map / Save / Quit) |
| Battle menu         | Up/Down to choose, Enter to pick, Esc to back out                                                                                                     |
| Battle grid         | Arrows to move the cursor, Enter or click to confirm, Esc to cancel                                                                                   |

In battle each character can **Move** once and **act** once per turn, in either order. Highlighting an action in the menu shows its reach (red for attacks, green for healing). Bushes give −2 damage cover. Mages regain 1 MP per turn.

## Party (first slice)

- **Eleanor** — Earth. Hammer, _Mend_ (heal), _Earthen Grip_ (roots a foe for a turn).
- **Kelvin** — Warrior. Great hammer, _Smash_ (big hit, knocks back, 2-turn cooldown).
- **Tves** — Water. Staff, _Water Lash_ (ranged magic, 1–4 tiles).

## World map and towns

- Maps come in two kinds. **World** maps are drawn at half size so you see far; **town** maps (and interiors) are drawn full size, like battles.
- **Town icons** on a world map (2 × 2 tiles) lead into a town. Walking out of a town's exit puts you back on the world map beside its icon.
- **Roofs lift off:** roofs are a separate layer. While someone stands under a roof, that whole roof fades away so you can see inside. Big places (the forge, a castle) can be separate interior maps instead, linked with exits and entrances.
- **People** stand on the map and talk when you walk into them.
- **Props** (`props` in the map file): things bigger than a tile, placed on the Markers layer: merchant cog (6 × 3), fishing boat (3 × 2), rowing boat (2 × 1) and treadwheel crane (2 × 2), each facing right or mirrored left. Ships bob on the water. The tiles a prop covers can't be walked through. Defined and painted in `src/engine/props.js`.
- **Named areas:** districts and buildings drawn as rectangles on the Markers layer (`areas` in the map file). Walking into a new district, or through the door of a named building, fades its name in at the top of the screen. Where areas overlap, the smallest wins.
- **Port Halcyon** is a rough first draft (`tools/make-port-halcyon-draft.py`) for you to redesign in the editor. Don't rerun that script once you have, or it'll overwrite your version.

### The world map: Aethelgard

- **`aethelgard.json`**, 915 × 1038 tiles: the western continent of Kaldor, following the atlas roughly (1½ tiles for every pixel of the atlas image). Walking straight across takes a few minutes, longer by road.
- Drawn at half zoom (`ZOOM` in `src/scenes/explore.js`) so you see about 40 × 22 tiles; battles keep the full-size view. One sprite (the party leader) walks the map.
- **Land:** the Cloudpiercing Spires and Nordhrim's snowy peaks, the Ironbold Mountains down the west, the Whispering Pines and the Sylvanwood, Lake Vaelen and Westmere, the rivers of Valoria (crossed by bridges where the roads go), the Murkfens, the Grey Tundra, and Malakor's black crags, ash plains, lava and the Caldera Spire. Mountains, crags, lava and water can't be crossed; hills, marsh, snow, ice and ash can.
- **Towns** (15) sit at their atlas places, joined by gravel highways and dirt paths. Only Port Halcyon is built so far; walking onto any other icon says it isn't built yet. Icons: walled town, port, village, castle, keep, elven spires, mountain gate, dark gate, dark city and dark spire.
- **Regions** (15), each with a danger level from 1 (the Halcyon Coast) to 7 (Malakor). Walking into a new one shows its name and how dangerous it is. They're stored as a coarse grid (`regions`, `regionCell`, `regionRows` in the map file, one letter per 8 × 8 block of tiles), ready for region-based encounters.
- **M** opens the map screen: the whole land, the towns, where the party is, the region and the nearest town.
- **Healing herbs** (340) are scattered across everywhere the party can walk, with a run of them along the road west of the Port. Walking onto one puts it in the shared bag.
- The **bandits** and the **wolves** wait on the highway from Port Halcyon to Saltcombe. Hitting one shows **BATTLE INCOMING!!!**, then the battle opens and the encounter's lines play.
- Generated by `tools/make-aethelgard.py` (`python3 tools/make-aethelgard.py`, needs numpy, scipy, scikit-image and Pillow). The coastline and forests come from masks traced off the atlas (`tools/aethelgard-source.png`); mountain ranges, rivers, the Murkfens, Malakor, towns, roads and regions are lists of atlas points in the script, easy to move. Rerunning rebuilds the whole map, so make big changes in the script and small ones in the editor afterwards.

## The bag

- One shared bag. Each party member adds **20** to what the group can carry (3 people = 60, 4 = 80). Set in `src/data/items.js` (`CARRY_PER_MEMBER`).
- Items live in `ITEMS` in the same file. Healing herb: weight 0.1, restores **50%** of max HP.
- Esc → **Bag** on the overworld: pick an item, then who gets it.
- In battle, **Healing herb ×n** appears in the menu while you have some. Use it on yourself or an adjacent ally who's hurt, and it uses up your action.

## Random encounters

Built in but **switched off** during development (`src/config.js`). Add `?random` to the address to turn them on. Each map can have a `random` table: chance per step, minimum steps between fights, safe terrain (road, cobbles, sand) and enemy groups. Random fights can happen again; scripted ones happen once.

## Story scenes

Scenes live in `src/data/story.js` as plain lists of steps. Each belongs to a map and starts when the party arrives there (`on: 'enter'`) or walks into a rectangle (`on: 'area'`). Its `when` checks the story flags, and when it finishes it sets a flag with its own id, so it plays once (unless `repeat: true`). Flags and the time of day are saved with the game.

| Step                                                                                    | What it does                                                                                   |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `{ say: [{ speaker, text }, …] }`                                                       | Dialogue (leave out `speaker` for narration)                                                   |
| `{ walk: 'kelvin', to: [x, y], speed }`                                                 | Walks someone there, round walls. `'hero'` is Eleanor                                          |
| `{ spawn: 'tves', sprite: 'tves', at: [x, y] }`                                         | Brings someone on. `at: 'hero'` puts them beside Eleanor; `follow: true` makes them follow her |
| `{ remove: 'tves' }`, `{ place: 'hero', at: [x, y] }`, `{ face: 'kelvin', left: true }` | Take off, put somewhere, turn round                                                            |
| `{ fall: 'tves' }`, `{ rise: 'tves' }`                                                  | Knocked down, back up                                                                          |
| `{ follow: 'kelvin' }`, `{ unfollow: 'kelvin' }`                                        | Walk behind Eleanor, or stop                                                                   |
| `{ splash: ['thug1', …] }`                                                              | Water crashes down on them; they drip for a while                                              |
| `{ fade: 'out' }`, `{ fade: 'in' }`, `{ wait: 1 }`                                      | Fades and pauses                                                                               |
| `{ tint: 'night' }`, `'evening'`, `null`                                                | Time of day (null is daylight)                                                                 |
| `{ join: 'tves' }`, `{ flag: 'name' }`, `{ save: true }`                                | Add to the party, set a flag, save                                                             |
| `{ toast: '…' }`, `{ caption: '…', sub: '…' }`                                          | A message, or a big caption                                                                    |
| `{ travel: 'port-halcyon', at: 'forge' }`                                               | Move to another map, arriving at an entrance                                                   |
| `{ together: [ …steps… ] }`                                                             | Several things at once; a `[ … ]` list inside runs in order                                    |

The opening: `forge-talk` (Reuel's forge), `night-walk` (Kelvin walks with Eleanor in the Port until the chase), `tves-chase` (the gate approach, x 1–9, y 11–14), `dawn` (on the world map outside the Port). Tves joins in `tves-chase`; the party starts as Eleanor and Kelvin.

**Reuel's forge** (`reuels-forge.json`) is a separate interior. Both forge doors in Port Halcyon lead into it, and its door leads back out onto the quay. It's a first draft (`tools/make-reuels-forge-draft.py`) for you to redesign. Keep the dinner-table spot (Eleanor 18,6, Kelvin 16,6, Reuel 20,6), or change the numbers in `story.js` to match.

## The map editor

`npm run editor` (or open `/editor.html` while `npm run dev` is running). It paints with the game's own tiles, so what you see is what you get.

- **Layers:** Ground, Roofs, Markers (keys 1 2 3).
- **Tools:** Brush (B, sizes 1–7 with `[` `]`), Fill (F), Rectangle (R), Pick (I, or right-click).
- **Markers:** start point, named entrances, exits (to another map, arriving beside a town icon or at an entrance), people (name, look, what they say), healing herbs, town icons (which map they lead to, where the party comes out), and area names (drag a rectangle over a district or building).
- **View:** mouse wheel zooms, middle-drag or Space-drag pans, 0 fits the map, G toggles the grid, the Roofs menu shows roofs solid, faded or hidden.
- **Undo/redo:** Ctrl+Z, Ctrl+Y.
- **Big maps:** the world map opens fine. Zoomed far out it's drawn as one coloured dot per tile, which is quick; zoom in to paint.
- **Save** (Ctrl+S) writes `src/data/maps/<id>.json` straight into the project, and the game picks it up at once. Every map in that folder is loaded automatically: no code to touch. Without the dev server (the built version), Save downloads the file instead.
- **New…** starts a blank map of any size. Changing a map's id and saving makes a new file and leaves the old one.

### Map files

```json
{
  "id": "port-halcyon",
  "name": "Port Halcyon",
  "kind": "town",
  "width": 44,
  "height": 30,
  "rows": ["#####…", "…"], // one character per tile (the ch codes in src/engine/tiles.js)
  "roofRows": ["   RRRR   ", "…"], // optional roof layer, space = no roof
  "spawn": { "x": 2, "y": 12 },
  "entrances": [{ "id": "gate", "x": 2, "y": 12 }],
  "exits": [
    {
      "x": 0,
      "y": 12,
      "w": 1,
      "h": 2,
      "to": { "map": "aethelgard", "town": "port-halcyon" }
    }
  ],
  "npcs": [
    {
      "id": "gate-guard",
      "name": "Gate guard",
      "sprite": "townsman",
      "x": 3,
      "y": 11,
      "lines": [{ "speaker": "Gate guard", "text": "…" }]
    }
  ],
  "towns": [
    {
      "id": "…",
      "name": "…",
      "icon": "port",
      "x": 0,
      "y": 0,
      "map": "…",
      "exitAt": { "x": 0, "y": 0 }
    }
  ],
  "pickups": [{ "id": "herb-0", "kind": "herb", "x": 4, "y": 35 }],
  "encounters": [],
  "random": null
}
```

Walls work out their own look: a house wall, window or door with the street below it shows its timber front; one with more building below it is drawn from above as a wall top (`displayTile` in `src/engine/tiles.js`). Only the three plain tiles are ever painted.

Dock tiles: crates `X`, sacks `S`, rope coil `O`, mooring post `P` (on jetty planks), fish baskets `F`, drying nets `N`.

Interior tiles: stone floor `p`, forge hearth `h`, anvil `a`, table `x`, bench `n`, barrels `r`, bed `k`.

Wilds tiles (mostly for the world map): hills `v`, mountains `M`, snowy peaks `A`, pines `Y`, snowy pines `U`, snow `W`, tundra `G`, glacier ice `I`, marsh `q`, dead trees `y`, ash plain `z`, black crags `K`, lava `V`, bridge `B`.

Tiles: grass `.`, dirt path `=`, gravel road `:`, cobbles `c`, sand `s`, sea `~`, lake `L`, jetty `j`, trees `T`, rocks `^`, bushes `b`, house wall `H`, window `w`, door `D`, wooden floor `_`, town wall `#`, fence `f`, well `o`, market stall `m`; roofs: tiled `R`, thatched `t`.

## Saving

Saving is in from day one: Esc → Save game, and the game **autosaves** at the start of a new game, whenever the party moves between maps, and after every battle won. **Losing a battle reloads the last save.** Stored in `localStorage` under `elementia-save-v2`. The save keeps only position, HP/MP, cleared encounters, picked herbs and the bag; stats come from `src/data`, so tweaking numbers never breaks old saves.

## Layout

```
editor.html          the map editor page
tools/
  make-aethelgard.py           generates the Aethelgard world map (rebuilds it all)
  aethelgard-source.png        coastline and forest masks traced from the atlas
  make-port-halcyon-draft.py   generated the Port Halcyon draft (likewise)
src/
  editor/            the map editor (editor.js, editor.css)
  main.js            boot, canvas scaling
  config.js          development switches (random encounters)
  state.js           new game / party helpers
  engine/
    loop.js          fixed 60 Hz update, draw every frame
    script.js        runs story scenes step by step
    actors.js        people in scenes: walking, falling, following
    input.js         keyboard + mouse, key repeat
    scenes.js        scene switching
    tiles.js         32×32 placeholder tiles, terrain rules and map characters
    icons.js         town icons for the world map
    props.js         ships and cranes: objects bigger than a tile
    sprites.js       16×16 pixel sprites from letter grids (drawn ×2)
    map.js           JSON map loader
    camera.js        follow camera + map drawing
    ui.js            text, panels, bars, typewriter dialogue
    save.js          localStorage save/load
  data/
    party.js         characters and actions (items used in battle too)
    items.js         things you can carry, and carry weight
    story.js         the story scenes (the opening so far)
    enemies.js       bandits, archer, wolf
    maps/            every map, loaded automatically (see Map files)
  scenes/
    title.js         title screen
    explore.js       world map and towns: walking, people, roofs, herbs, travel, scenes, menu
    worldmap.js      the map screen (M) and the danger words for regions
    battle.js        tactical battle + enemy AI
```

## Adding things

- **A new map or town:** make it in the editor (New…), or drop a JSON file in `src/data/maps/`. It's picked up automatically. The world map already has an icon for each town in the atlas: give a new town the same id (e.g. `saltcombe`), then open `aethelgard` in the editor, select that icon and set its Town map. Add an exit in the town pointing back (`"to": { "map": "aethelgard", "town": "saltcombe" }`). Scripted battles (`encounters`) are still added by hand in the JSON: a trigger rectangle, a battle centre, an enemy list and intro lines.
- **A new tile:** add it to `TERRAIN` in `src/engine/tiles.js` (name, map character, solid or not, palette group) with a painter. It appears in the editor's palette straight away.
- **A new person's look:** add a sprite to `src/engine/sprites.js` and its key to `PEOPLE_SPRITES`.
- **A new enemy:** add an entry to `src/data/enemies.js` (stats, sprite, actions, `ai: 'melee' | 'ranged' | 'hunter'`).
- **A new spell:** add it to `ACTIONS` in `src/data/party.js` and list its id on the character.
- **Real art later:** swap `sprites.js` / `tiles.js` for image sheets — everything else asks for sprites and tiles by name.
