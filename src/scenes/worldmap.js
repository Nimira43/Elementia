// The map of the world, opened with M on the world map: the whole land at a
// glance, with the towns, the party and the region you're in.
import { TILE } from '../engine/tiles.js'
import { text, panel, GOLD, DIM, INK } from '../engine/ui.js'

// How each danger level is described under a region's name
export const DANGER = [
  '',
  'Peaceful country',
  'Quiet country',
  'Wild country',
  'Dangerous country',
  'Perilous country',
  'Deadly country',
  'The heart of the Shadow',
  'The heart of the Shadow',
]

// One pixel per tile, coloured like the tile. Made once per map.
const pictures = new WeakMap()
const colours = {}
function tileColour(tiles, name) {
  if (!colours[name]) {
    const c = tiles.canvas(name)
    const d = c.getContext('2d').getImageData(0, 0, TILE, TILE).data
    let r = 0
    let g = 0
    let b = 0
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]
      g += d[i + 1]
      b += d[i + 2]
    }
    const n = d.length / 4
    colours[name] = [r / n, g / n, b / n]
  }
  return colours[name]
}

function picture(map, tiles) {
  if (pictures.has(map)) return pictures.get(map)
  const c = document.createElement('canvas')
  c.width = map.width
  c.height = map.height
  const g = c.getContext('2d')
  const img = g.createImageData(map.width, map.height)
  let i = 0
  for (let y = 0; y < map.height; y++) {
    const row = map.terrain[y]
    for (let x = 0; x < map.width; x++, i += 4) {
      const [r, gg, b] = tileColour(tiles, row[x])
      img.data[i] = r
      img.data[i + 1] = gg
      img.data[i + 2] = b
      img.data[i + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  pictures.set(map, c)
  return c
}

export function drawWorldMap(ctx, game, map, hero, time) {
  const { W, H } = game
  ctx.fillStyle = 'rgba(8,6,4,0.88)'
  ctx.fillRect(0, 0, W, H)

  // The map itself, as big as fits on the left
  const pic = picture(map, game.tiles)
  const s = Math.min((H - 24) / map.height, (W - 200) / map.width)
  const mw = Math.round(map.width * s)
  const mh = Math.round(map.height * s)
  const mx = 14
  const my = Math.round((H - mh) / 2)
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(pic, mx, my, mw, mh)
  ctx.strokeStyle = '#8a6c32'
  ctx.lineWidth = 2
  ctx.strokeRect(mx - 1, my - 1, mw + 2, mh + 2)

  // Towns, with their names placed where they don't overlap
  const boxes = []
  const overlaps = (b) =>
    boxes.some(
      (o) =>
        b.x < o.x + o.w &&
        o.x < b.x + b.w &&
        b.y < o.y + o.h &&
        o.y < b.y + b.h,
    )
  ctx.font = '7px sans-serif'
  for (const t of map.towns) {
    const tx = mx + (t.x + 1) * s
    const ty = my + (t.y + 1) * s
    ctx.fillStyle = '#1a1410'
    ctx.fillRect(Math.round(tx) - 2, Math.round(ty) - 2, 5, 5)
    ctx.fillStyle = t.map ? GOLD : '#e9e2d0'
    ctx.fillRect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3)
    const w = ctx.measureText(t.name).width + 2
    const tries = [
      { x: tx + 4, y: ty - 4 },
      { x: tx - 4 - w, y: ty - 4 },
      { x: tx - w / 2, y: ty - 12 },
      { x: tx - w / 2, y: ty + 4 },
    ]
    const fits = (b) =>
      b.x >= mx && b.y >= my && b.x + b.w <= mx + mw && b.y + b.h <= my + mh
    const at = tries
      .map((p) => ({ ...p, w, h: 8 }))
      .find((b) => fits(b) && !overlaps(b))
    if (!at) continue
    boxes.push(at)
    ctx.fillStyle = 'rgba(8,6,4,0.55)'
    ctx.fillRect(at.x - 1, at.y, at.w, at.h)
    text(ctx, t.name, at.x, at.y, { size: 7, color: t.map ? GOLD : INK })
  }

  // The party, blinking
  const hx = mx + (hero.x + 0.5) * s
  const hy = my + (hero.y + 0.5) * s
  if (Math.floor(time * 3) % 2 === 0) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(Math.round(hx) - 2, Math.round(hy) - 2, 5, 5)
    ctx.fillStyle = '#d8401a'
    ctx.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3)
  }

  // The panel on the right
  const px = mx + mw + 14
  const pw = W - px - 12
  panel(ctx, px, 14, pw, H - 28)
  text(ctx, map.name, px + 12, 26, {
    size: 14,
    color: GOLD,
    font: 'Georgia, serif',
  })
  const region = map.regionAt(hero.x, hero.y)
  text(ctx, 'You are in', px + 12, 54, { size: 9, color: DIM })
  text(ctx, region ? region.name : 'the wilds', px + 12, 68, { size: 11 })
  if (region)
    text(ctx, DANGER[region.danger] || '', px + 12, 84, { size: 9, color: DIM })
  const near = nearestTown(map, hero)
  if (near) {
    text(ctx, 'Nearest town', px + 12, 108, { size: 9, color: DIM })
    text(ctx, near.town.name, px + 12, 122, { size: 11 })
    const where = near.close
      ? 'Right here'
      : `${near.dir}, about ${near.dist} paces`
    text(ctx, where, px + 12, 138, {
      size: 9,
      color: DIM,
    })
  }
  ctx.fillStyle = GOLD
  ctx.fillRect(px + 12, H - 76, 3, 3)
  text(ctx, 'Town you can visit', px + 20, H - 79, { size: 8, color: DIM })
  ctx.fillStyle = '#e9e2d0'
  ctx.fillRect(px + 12, H - 64, 3, 3)
  text(ctx, 'Not built yet', px + 20, H - 67, { size: 8, color: DIM })
  text(ctx, 'M or Esc: close', px + 12, H - 44, { size: 9, color: DIM })
}

const DIRS = [
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
  'north',
  'north-east',
]
function nearestTown(map, hero) {
  let best = null
  for (const t of map.towns) {
    const dx = t.x + 0.5 - hero.x
    const dy = t.y + 0.5 - hero.y
    const d = Math.hypot(dx, dy)
    if (!best || d < best.d) best = { town: t, d, dx, dy }
  }
  if (!best) return null
  const a = Math.atan2(best.dy, best.dx)
  const dir = DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8]
  return {
    town: best.town,
    dist: Math.max(10, Math.round(best.d / 10) * 10),
    dir,
    close: best.d < 4,
  }
}
