import { TERRAIN, CHAR_TO_TILE } from './tiles.js'

// Maps are stored as JSON: rows of text, one character per tile (see the ch
// codes in tiles.js; a map may also carry its own legend). An optional second
// layer, roofRows, holds roofs, with a space for "no roof".
export function loadMap(json) {
  const legend = { ...CHAR_TO_TILE, ...(json.legend || {}) }
  const read = (rows, blank) =>
    rows.map((row) =>
      [...row.padEnd(json.width, blank === null ? ' ' : '.')]
        .slice(0, json.width)
        .map((ch) => (ch === ' ' ? blank : legend[ch] || blank)),
    )
  const terrain = read(json.rows, 'grass')
  const roofs = json.roofRows ? read(json.roofRows, null) : null
  const width = json.width
  const height = json.height

  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height
  const at = (x, y) => (inside(x, y) ? terrain[y][x] : 'water')
  const roofAt = (x, y) => (roofs && inside(x, y) ? roofs[y][x] : null)

  // Each separate roof (a connected patch of roof tiles) gets a number, so a
  // whole roof can lift off when someone walks underneath it
  const { group: roofGroup, count: roofCount } = roofs
    ? numberRoofs(roofs, width, height)
    : { group: null, count: 0 }

  const people = json.npcs || []
  const personAt = (x, y) => people.find((p) => p.x === x && p.y === y)

  return {
    id: json.id,
    name: json.name,
    kind: json.kind || 'world', // 'world' (half zoom) or 'town' (full size)
    width,
    height,
    terrain,
    roofs,
    roofAt,
    roofCount,
    roofGroup: (x, y) => (roofGroup && inside(x, y) ? roofGroup[y][x] : -1),
    spawn: json.spawn,
    entrances: json.entrances || [],
    encounters: json.encounters || [],
    pickups: json.pickups || [],
    random: json.random || null, // random encounter table, if any
    exits: json.exits || [],
    towns: json.towns || [], // town icons on a world map
    npcs: people,
    personAt,
    inside,
    at,
    solid: (x, y) =>
      !inside(x, y) || TERRAIN[at(x, y)]?.solid === true || !!personAt(x, y),
  }
}

function numberRoofs(roofs, width, height) {
  const group = roofs.map((row) => row.map(() => -1))
  let next = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!roofs[y][x] || group[y][x] >= 0) continue
      const stack = [[x, y]]
      group[y][x] = next
      while (stack.length) {
        const [cx, cy] = stack.pop()
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx
          const ny = cy + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          if (!roofs[ny][nx] || group[ny][nx] >= 0) continue
          group[ny][nx] = next
          stack.push([nx, ny])
        }
      }
      next++
    }
  }
  return { group, count: next }
}
