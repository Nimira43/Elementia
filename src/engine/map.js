import { TERRAIN } from './tiles.js'

// Maps are stored as JSON: a legend of single characters and rows of text.
// This turns one into something the scenes can ask questions of.
export function loadMap(json) {
  const terrain = json.rows.map((row) =>
    [...row].map((ch) => json.legend[ch] || 'grass'),
  )
  const width = json.width
  const height = json.height

  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height
  const at = (x, y) => (inside(x, y) ? terrain[y][x] : 'water')

  return {
    id: json.id,
    name: json.name,
    width,
    height,
    terrain,
    spawn: json.spawn,
    encounters: json.encounters || [],
    pickups: json.pickups || [],
    exits: json.exits || [],
    inside,
    at,
    solid: (x, y) => !inside(x, y) || TERRAIN[at(x, y)]?.solid === true,
  }
}
