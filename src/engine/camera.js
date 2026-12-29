import { TILE } from './tiles.js'

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

// Centres the view on a point, without showing past the edges of the map
// (a map smaller than the screen sits in the middle of it)
export function follow(map, px, py, W, H) {
  const mw = map.width * TILE
  const mh = map.height * TILE
  return {
    x:
      mw < W
        ? -Math.round((W - mw) / 2)
        : Math.round(clamp(px - W / 2, 0, mw - W)),
    y:
      mh < H
        ? -Math.round((H - mh) / 2)
        : Math.round(clamp(py - H / 2, 0, mh - H)),
  }
}

// Draws the part of a map the camera can see
export function drawMap(ctx, tiles, map, cam, W, H, time) {
  const x0 = Math.floor(cam.x / TILE)
  const y0 = Math.floor(cam.y / TILE)
  const x1 = Math.min(map.width - 1, Math.floor((cam.x + W) / TILE))
  const y1 = Math.min(map.height - 1, Math.floor((cam.y + H) / TILE))
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      tiles.draw(
        ctx,
        map.look(x, y),
        x,
        y,
        x * TILE - cam.x,
        y * TILE - cam.y,
        time,
      )
    }
  }
}

// Draws the roof layer. alphaFor(group) says how solid each roof is, so a
// roof can fade away while someone is underneath it.
export function drawRoofs(ctx, tiles, map, cam, W, H, alphaFor) {
  if (!map.roofs) return
  const x0 = Math.max(0, Math.floor(cam.x / TILE))
  const y0 = Math.max(0, Math.floor(cam.y / TILE))
  const x1 = Math.min(map.width - 1, Math.floor((cam.x + W) / TILE))
  const y1 = Math.min(map.height - 1, Math.floor((cam.y + H) / TILE))
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const r = map.roofAt(x, y)
      if (!r) continue
      const a = alphaFor(map.roofGroup(x, y))
      if (a <= 0.01) continue
      ctx.globalAlpha = a
      tiles.draw(ctx, r, x, y, x * TILE - cam.x, y * TILE - cam.y)
    }
  }
  ctx.globalAlpha = 1
}
