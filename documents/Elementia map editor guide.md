# Elementia map editor guide

30 December 2026

How to build towns and maps for Elementia in the map editor, and how to check one works before you play it.

## Getting started

Run `npm run editor` in the project folder. It starts the game’s dev server and opens the editor at `/editor.html`; the game itself is at the same address without `/editor.html`, so you can keep both open in two tabs.

- **Open a map:** the *Open a map…* menu at the top lists every map in `src/data/maps`. The editor reopens the last map you worked on.
- **New…** starts a blank map. Give it a name (the id fills itself in), a kind and a size. Pick **Town** for towns and interiors (drawn full size in the game) and **World** for world maps (drawn at half size).
- **Save** (Ctrl+S) writes `src/data/maps/<id>.json`. The game loads every map in that folder by itself, so a saved map is playable straight away: refresh the game tab.
- **Download** saves a copy of the `.json` anywhere you like; **Open file…** loads one back.
- Changing a map’s **Id** in the right-hand panel and saving makes a *new* file and leaves the old one as it was.
- The **Save** button shows a dot (Save •) while there are unsaved changes, and the browser warns you before you close the tab.

The editor inside the artifact works too, but there Save downloads the file instead of writing it into the project.

## Layers, tools and keys

A map has three layers: **Ground** (what you walk on, and the walls), **Roofs** (drawn over everything, lifted in the game while someone stands underneath) and **Markers** (people, exits and the other things the game needs to know about). The tools work on whichever of Ground or Roofs is chosen.

| Do this | Mouse or key |
| --- | --- |
| Choose a layer: Ground, Roofs, Markers | 1, 2, 3 |
| Brush: paint where you click or drag | B |
| Brush size, 1 to 7 tiles | \[ and \] (or the slider) |
| Fill: change a whole connected patch of one tile | F |
| Rectangle: drag out a block of tiles | R |
| Pick: take the tile under the mouse as your brush | I, or right-click |
| Zoom in and out, around the mouse | Mouse wheel |
| Move around the map | Middle-drag, or hold Space and drag |
| Fit the whole map on screen | 0 |
| Grid on or off | G |
| Undo, redo | Ctrl+Z, Ctrl+Y |
| Save | Ctrl+S |
| Delete the selected marker | Delete, or right-click it |
| Deselect | Esc |

- **Roofs** menu at the bottom: *Auto* fades roofs while you paint the ground so you can see under them; *Show*, *Faded* and *Hide* fix it one way.
- The bottom bar names the tile under the mouse and the roof over it, with its x, y position.
- Tiles marked *can’t walk through* in their tooltip are solid: sea, lake, trees, rocks, house walls, windows, town walls, fences, wells and market stalls.

## Building a house

Every house is walls, a floor, at least one door and a roof. Port Halcyon’s houses are built this way, with the roof covering the floor and the walls left showing.

1. **Walls:** on the Ground layer, pick **House wall** and drag a **Rectangle** the size of the whole house, walls included.
2. **Floor:** pick **Wooden floor** and drag a rectangle one tile in from each edge, so a ring of wall is left all round.
3. **Door:** pick **Door**, Brush size 1, and click one wall tile. Make sure the tile outside the door is street, path or grass, not another wall or the sea.
4. **Windows (optional):** paint **Window** over a few wall tiles. Windows are solid like walls.
5. **Roof:** switch to the **Roofs** layer, pick **Tiled roof** or **Thatched roof**, and drag a rectangle over the floor. Each house needs its own roof patch: two roofs that touch count as one, and both lift together.
6. **Rooms inside:** split a floor with a line of house wall and put a door in it. Give each room its own roof patch if it should lift on its own.

**You only ever paint House wall, Window and Door.** The game works out how each one looks: a wall with the street below it shows its timber front, and a wall with more building below it (another wall or a floor) is drawn from above as a dark wall top. So a house shows its front on the street side and a wall-top rim everywhere else, with no extra painting. A door on a side or back wall shows as a doorway seen from above.

**Interiors** have their own tiles in the palette’s Interior group: stone floor, forge hearth, anvil, table, bench, barrels and bed. They count as inside a building, so the walls around them show as wall tops.

Terraced houses can share a wall. Leave the shared wall without roof so the two roof patches don’t touch.

**Big places** such as the forge, the inn or a castle can be a separate interior map instead: a small Town map of the inside, linked to the town by an exit on each side (see the next section).

## Markers and linking maps

On the Markers layer, pick a marker from the palette and click the map to place it. Click a placed marker to edit it in the right-hand panel; drag it to move it; right-click it to delete it.

| Marker | What it does | What to fill in |
| --- | --- | --- |
| Start point | Where the map starts if nothing else says where to arrive. One per map. | Nothing: just place it |
| Entrance | A named arrival spot that other maps can send the party to | Id, such as `gate` or `harbour` |
| Exit | Walking onto it takes the party to another map | Goes to (a map), Arriving at (beside a town icon, an entrance, or the start point), size in tiles |
| Person | Someone to talk to; the party walks into them | Name, Looks like, What they say (one line per speech; start a line with “Kelvin: ” for someone else to answer) |
| Healing herb | A herb to pick up; it stays picked in a save | Nothing |
| Town icon | On a world map: walking onto it enters a town. 2 × 2 tiles | Name, Icon (walled town or port), Town map, Walk in at (an entrance), Party comes out at (x, y) |

**Area name** names a district or a building. Drag a rectangle over it, then set its Name and Kind (district or building) in the panel. In the game its name fades in when the party walks into the district, or through the building’s door. Where areas overlap the smallest wins, so a building inside a district shows its own name with the district underneath. An L-shaped building can be two rectangles with the same name. With the Area name tool chosen, click an area once to select it, then drag to move it.

### Linking a town to the world map

1. In the town, place an **Entrance** just inside the gate and call it `gate`.
2. In the town, place an **Exit** on the gate tiles (set its size to cover the whole gateway). Goes to: the world map. Arriving at: *Beside* the town. Save.
3. Open the world map. On the Markers layer, place a **Town icon** where the town should be.
4. Set its Town map to your town, Walk in at to `gate`, and Party comes out at to a walkable tile next to the icon (shown as a dashed gold square). Save.
5. Refresh the game, walk onto the icon, then walk out of the gate. You should come out beside the icon.

A separate interior, such as the forge, links the same way: an exit on the forge’s door in the town (Arriving at: an entrance inside the forge map), and an exit inside the forge back to an entrance outside its door in the town.

## Checklist before saving

These are the things that break a map without looking wrong in the editor. The first two were missing from the first Port Halcyon.

- [ ] **Is there a way out?** Every town needs at least one Exit, or the party is stuck inside.
- [ ] **Do arrivals land in the right place?** A town icon or exit with no entrance set drops the party at the start point, which may be inside a building.
- [ ] **Does every room have a door,** with street on the outside and floor on the inside?
- [ ] **Does every room have a roof?** A room left without one shows its floor from the street.
- [ ] **Does each building have its own roof patch?** Roofs that touch lift together.
- [ ] **Is every person standing on a walkable tile,** not inside a wall?
- [ ] **Can you reach everything you mean to?** A yard closed in by walls or trees on every side can’t be entered.
- [ ] **Is there a start point?** The editor warns you on save if not.
- [ ] **Play it:** refresh the game, walk in, step into a few houses, talk to people and walk out again.

If something looks wrong, send the map’s `.json` (Download) and it can be checked tile by tile.
