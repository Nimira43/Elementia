// Props: things bigger than one tile, placed on the Markers layer: ships
// moored in the harbour and a treadwheel crane. Each is painted once into a
// canvas (and a mirrored copy, so it can face either way). The tiles a prop
// covers can't be walked through.
import { TILE } from './tiles.js'

export const PROPS = {
  cog: { name: 'Merchant cog', w: 6, h: 3, floats: true },
  fishingboat: { name: 'Fishing boat', w: 3, h: 2, floats: true },
  rowboat: { name: 'Rowing boat', w: 2, h: 1, floats: true },
  crane: { name: 'Treadwheel crane', w: 2, h: 2 },
}

const WOOD_DARK = '#3e2816'
const WOOD = '#6a4a2c'
const DECK = '#9a7446'
const PLANK = '#86633b'
const SAIL = '#e8dcc0'
const SAIL_SHADE = '#c9bb9a'

// A hull seen from above, bow to the right: a long shape with a pointed bow
function hull(g, x0, y0, x1, y1, bowLen) {
  const mid = (y0 + y1) / 2
  g.beginPath()
  g.moveTo(x0 + 4, y0)
  g.lineTo(x1 - bowLen, y0)
  g.quadraticCurveTo(x1, y0 + 2, x1, mid)
  g.quadraticCurveTo(x1, y1 - 2, x1 - bowLen, y1)
  g.lineTo(x0 + 4, y1)
  g.quadraticCurveTo(x0 - 2, mid, x0 + 4, y0)
  g.closePath()
}

function paintShip(g, W, H, opts) {
  const { bow, mast, castle, cargo, nets, oars } = opts
  // Shadow in the water
  g.fillStyle = 'rgba(0,20,40,0.35)'
  hull(g, 6, 8, W - 2, H - 2, bow)
  g.fill()
  // The hull, then the deck inside it
  g.fillStyle = WOOD_DARK
  hull(g, 4, 4, W - 4, H - 6, bow)
  g.fill()
  g.fillStyle = DECK
  hull(g, 8, 8, W - 9, H - 10, bow - 4)
  g.fill()
  // Deck planks
  g.save()
  hull(g, 8, 8, W - 9, H - 10, bow - 4)
  g.clip()
  g.fillStyle = PLANK
  for (let y = 10; y < H - 10; y += 6) g.fillRect(0, y, W, 2)
  g.restore()
  // Rail highlight along the top edge
  g.fillStyle = '#8a6238'
  g.fillRect(10, 5, W - bow - 12, 2)

  if (castle) {
    // The raised stern castle
    const [cx, cw] = castle
    g.fillStyle = WOOD_DARK
    g.fillRect(cx, 8, cw, H - 18)
    g.fillStyle = '#a47a48'
    g.fillRect(cx + 3, 11, cw - 6, H - 24)
    g.fillStyle = '#86633b'
    for (let y = 14; y < H - 14; y += 6) g.fillRect(cx + 3, y, cw - 6, 2)
  }
  if (cargo) {
    // A hatch and a few barrels
    const [hx, hy] = cargo
    g.fillStyle = '#3a2614'
    g.fillRect(hx, hy, 22, 16)
    g.fillStyle = '#5a3e22'
    for (let i = 0; i < 3; i++) g.fillRect(hx + 2 + i * 7, hy + 2, 5, 12)
    for (const [bx, by] of [
      [hx + 28, hy - 6],
      [hx + 28, hy + 10],
    ]) {
      g.fillStyle = '#5a3a20'
      g.beginPath()
      g.arc(bx, by, 5, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#8a5c34'
      g.beginPath()
      g.arc(bx, by, 3, 0, Math.PI * 2)
      g.fill()
    }
  }
  if (nets) {
    // A heap of net at the stern
    const [nx, ny] = nets
    g.fillStyle = '#6a6a5a'
    g.beginPath()
    g.ellipse(nx, ny, 12, 8, 0, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = 'rgba(40,40,30,0.7)'
    g.lineWidth = 1
    for (let i = -10; i <= 10; i += 4) {
      g.beginPath()
      g.moveTo(nx + i, ny - 7)
      g.lineTo(nx + i + 3, ny + 7)
      g.stroke()
    }
    g.fillStyle = '#9a7840'
    g.fillRect(nx + 14, ny - 6, 10, 9) // a basket
    g.fillStyle = '#b8c8d0'
    g.fillRect(nx + 16, ny - 5, 6, 3)
  }
  if (oars) {
    // Thwarts and oars
    g.fillStyle = WOOD
    g.fillRect(22, 7, 4, H - 16)
    g.fillRect(38, 7, 4, H - 16)
    g.fillStyle = '#c9a26a'
    g.fillRect(28, 0, 3, 8)
    g.fillRect(28, H - 8, 3, 8)
    g.fillRect(27, 0, 5, 3)
    g.fillRect(27, H - 3, 5, 3)
  }
  if (mast) {
    const [mx, sailLen] = mast
    const my = (H - 6) / 2 + 2
    // Rigging from the masthead to the rails
    g.strokeStyle = 'rgba(40,28,16,0.8)'
    g.lineWidth = 1
    for (const [tx, ty] of [
      [mx - 24, 6],
      [mx - 24, H - 8],
      [mx + 20, 6],
      [mx + 20, H - 8],
    ]) {
      g.beginPath()
      g.moveTo(mx, my)
      g.lineTo(tx, ty)
      g.stroke()
    }
    // The yard across the ship with the sail furled along it
    g.fillStyle = '#4a3018'
    g.fillRect(mx - 2, my - sailLen / 2, 4, sailLen)
    g.fillStyle = SAIL
    g.fillRect(mx + 2, my - sailLen / 2 + 2, 6, sailLen - 4)
    g.fillStyle = SAIL_SHADE
    for (let y = my - sailLen / 2 + 6; y < my + sailLen / 2 - 4; y += 6)
      g.fillRect(mx + 2, y, 6, 2)
    // The mast itself, seen from above
    g.fillStyle = '#2a1a0c'
    g.beginPath()
    g.arc(mx, my, 5, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#5a3a20'
    g.beginPath()
    g.arc(mx - 1, my - 1, 3, 0, Math.PI * 2)
    g.fill()
  }
}

function paintCrane(g) {
  // Timber base on the jetty
  g.fillStyle = 'rgba(0,0,0,0.3)'
  g.fillRect(6, 52, 54, 8)
  g.fillStyle = WOOD_DARK
  g.fillRect(4, 38, 56, 18)
  g.fillStyle = WOOD
  g.fillRect(6, 40, 52, 14)
  g.fillStyle = '#5a3c22'
  for (let x = 10; x < 58; x += 8) g.fillRect(x, 40, 2, 14)
  // The treadwheel a man walks inside to wind the rope
  g.strokeStyle = WOOD_DARK
  g.lineWidth = 4
  g.beginPath()
  g.arc(22, 30, 17, 0, Math.PI * 2)
  g.stroke()
  g.strokeStyle = '#8a6238'
  g.lineWidth = 2
  g.beginPath()
  g.arc(22, 30, 15, 0, Math.PI * 2)
  g.stroke()
  g.lineWidth = 2
  g.strokeStyle = WOOD
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4
    g.beginPath()
    g.moveTo(22 + Math.cos(a) * 15, 30 + Math.sin(a) * 15)
    g.lineTo(22 - Math.cos(a) * 15, 30 - Math.sin(a) * 15)
    g.stroke()
  }
  g.fillStyle = WOOD_DARK
  g.fillRect(19, 27, 6, 6)
  // The jib reaching out over the water, with the rope, hook and a crate
  g.strokeStyle = WOOD_DARK
  g.lineWidth = 5
  g.beginPath()
  g.moveTo(26, 44)
  g.lineTo(60, 4)
  g.stroke()
  g.strokeStyle = '#8a6238'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(27, 42)
  g.lineTo(59, 5)
  g.stroke()
  g.strokeStyle = '#c9ab7a'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(22, 30)
  g.lineTo(58, 6)
  g.lineTo(58, 22)
  g.stroke()
  g.fillStyle = '#5e4228'
  g.fillRect(52, 22, 12, 10)
  g.fillStyle = '#a07a48'
  g.fillRect(54, 24, 8, 6)
}

const PAINT = {
  cog: (g, W, H) =>
    paintShip(g, W, H, {
      bow: 34,
      castle: [12, 40],
      mast: [104, H - 22],
      cargo: [122, 30],
    }),
  fishingboat: (g, W, H) =>
    paintShip(g, W, H, { bow: 20, mast: [50, H - 18], nets: [26, 30] }),
  rowboat: (g, W, H) => paintShip(g, W, H, { bow: 12, oars: true }),
  crane: (g) => paintCrane(g),
}

export function buildProps() {
  const store = {}
  for (const [kind, def] of Object.entries(PROPS)) {
    const W = def.w * TILE
    const H = def.h * TILE
    const right = document.createElement('canvas')
    right.width = W
    right.height = H
    PAINT[kind](right.getContext('2d'), W, H)
    const left = document.createElement('canvas')
    left.width = W
    left.height = H
    const lg = left.getContext('2d')
    lg.translate(W, 0)
    lg.scale(-1, 1)
    lg.drawImage(right, 0, 0)
    store[kind] = { right, left }
  }
  return {
    canvas: (kind, flip) => store[kind]?.[flip ? 'left' : 'right'],
    // Ships ride the water gently; time makes them bob
    draw(ctx, prop, x, y, time = 0) {
      const def = PROPS[prop.kind]
      const c = store[prop.kind]?.[prop.flip ? 'left' : 'right']
      if (!c) return
      const bob = def.floats
        ? Math.round(Math.sin(time * 1.4 + prop.x * 0.7) * 1.5)
        : 0
      ctx.drawImage(c, Math.round(x), Math.round(y + bob))
    },
  }
}

// The tiles a prop covers
export const propCovers = (p, x, y) => {
  const def = PROPS[p.kind]
  return !!def && x >= p.x && y >= p.y && x < p.x + def.w && y < p.y + def.h
}
