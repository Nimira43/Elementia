import { loadMap } from '../engine/map.js'
// Every map in src/data/maps is picked up automatically, so a map saved from
// the editor is in the game straight away.
const files = import.meta.glob('./maps/*.json', {
  eager: true,
  import: 'default',
})

export const MAPS = Object.fromEntries(
  Object.values(files).map((json) => [json.id, json]),
)

// Maps are read once and kept: the world map is big, so re-reading it every
// time the party walks out of a town would cause a pause.
const loaded = new Map()
export function getMap(id) {
  if (!loaded.has(id)) loaded.set(id, loadMap(MAPS[id]))
  return loaded.get(id)
}
