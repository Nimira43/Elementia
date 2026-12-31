// People brought on by story scenes: they walk along paths round walls, can
// fall over and get up, get soaked, and can follow the hero about.
import { TILE, TERRAIN } from './tiles.js'

const WALK_SPEED = 6.5 // tiles per second, the same as the hero

// The shortest walkable route between two tiles (walls and water block it;
// other people don't, so scenes never jam)
export function findPath(map, from, to) {
  if (from.x === to.x && from.y === to.y) return []
  const key = (x, y) => y * map.width + x
  const prev = new Map([[key(from.x, from.y), null]])
  const queue = [[from.x, from.y]]
  while (queue.length) {
    const [x, y] = queue.shift()
    if (x === to.x && y === to.y) break
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx
      const ny = y + dy
      if (!map.inside(nx, ny) || prev.has(key(nx, ny))) continue
      const walkable = !TERRAIN[map.at(nx, ny)]?.solid && !map.propAt?.(nx, ny)
      if (!walkable && !(nx === to.x && ny === to.y)) continue
      prev.set(key(nx, ny), [x, y])
      queue.push([nx, ny])
    }
  }
  if (!prev.has(key(to.x, to.y))) return [{ x: to.x, y: to.y }] // no route: just go
  const path = []
  let at = [to.x, to.y]
  while (at && !(at[0] === from.x && at[1] === from.y)) {
    path.unshift({ x: at[0], y: at[1] })
    at = prev.get(key(at[0], at[1]))
  }
  return path
}

export function createActors(map) {
  const list = new Map()

  return {
    list,
    get: (id) => list.get(id),

    spawn(id, sprite, x, y, opts = {}) {
      list.set(id, {
        id,
        sprite,
        x,
        y,
        from: { x, y },
        moveT: 1,
        path: [],
        speed: WALK_SPEED,
        flip: !!opts.flip,
        fallen: false,
        wet: 0, // seconds left dripping
        follow: !!opts.follow,
      })
    },

    remove(id) {
      list.delete(id)
    },

    walkTo(id, x, y, speed) {
      const a = list.get(id)
      if (!a) return
      a.path = findPath(map, { x: a.x, y: a.y }, { x, y })
      a.speed = speed || WALK_SPEED
    },

    busy: (id) => {
      const a = list.get(id)
      return !!a && (a.moveT < 1 || a.path.length > 0)
    },

    update(dt) {
      for (const a of list.values()) {
        if (a.wet > 0) a.wet -= dt
        if (a.moveT < 1) {
          a.moveT = Math.min(1, a.moveT + dt * a.speed)
          continue
        }
        const next = a.path.shift()
        if (next) {
          if (next.x !== a.x) a.flip = next.x < a.x
          a.from = { x: a.x, y: a.y }
          a.x = next.x
          a.y = next.y
          a.moveT = 0
        }
      }
    },

    // Followers step into the tile the hero just left
    heroStepped(from) {
      for (const a of list.values()) {
        if (!a.follow) continue
        a.path = [{ x: from.x, y: from.y }]
        a.speed = WALK_SPEED
      }
    },

    // Where each one is drawn, in map pixels, for the scene to sort and draw
    figures() {
      return [...list.values()].map((a) => {
        const t = a.moveT
        return {
          actor: a,
          sprite: a.sprite,
          x: (a.from.x + (a.x - a.from.x) * t) * TILE,
          y: (a.from.y + (a.y - a.from.y) * t) * TILE,
          flip: a.flip,
          bob: t < 1 ? Math.abs(Math.sin(t * Math.PI)) * 3 : 0,
          fallen: a.fallen,
          wet: a.wet,
        }
      })
    },
  }
}
