// Town icons for the world map: 64 × 64 (2 × 2 tiles), painted in code like
// the tiles. 'town' is a walled town; 'port' adds a harbour and a boat.
import { TILE } from './tiles.js'

export const ICON_TILES = 2 // icons cover 2 × 2 tiles

function px(g, x, y, colour, w = 2, h = 2) {
  g.fillStyle = colour
  g.fillRect(x, y, w, h)
}

function house(g, x, y, w, roof, roofDark) {
  // A little house seen from above and the front: roof, then a strip of wall
  px(g, x, y + 8, '#d9ccb0', w, 6)
  px(g, x + Math.floor(w / 2) - 1, y + 10, '#5a3b22', 2, 4)
  for (let i = 0; i < 4; i++) {
    px(g, x - i + 2, y + i * 2, roof, w + i * 2 - 4, 2)
  }
  px(g, x - 2, y + 6, roofDark, w + 4, 2)
}

function paintTown(g, port) {
  // Shadow, then the town wall
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.fillRect(6, 54, 54, 6)
  px(g, 6, 14, '#6f675c', 52, 42)
  px(g, 8, 16, '#8b8376', 48, 38)
  px(g, 10, 18, '#7d9a55', 44, 34) // green inside the walls
  // Battlements
  for (let x = 6; x < 58; x += 6) px(g, x, 12, '#8b8376', 4, 4)
  // Houses
  house(g, 14, 22, 14, '#a5432f', '#7b2f24')
  house(g, 34, 20, 12, '#b8974f', '#8a6c32')
  house(g, 20, 36, 12, '#9a3d2b', '#6f2a1d')
  house(g, 38, 36, 12, '#a5432f', '#7b2f24')
  // Gate
  px(g, 28, 48, '#3b2a1a', 8, 8)
  px(g, 30, 50, '#6a4b2e', 4, 6)
  // Tower and flag
  px(g, 44, 2, '#8b8376', 10, 16)
  px(g, 44, 2, '#a49d90', 10, 2)
  px(g, 48, 6, '#3b2a1a', 2, 4)
  px(g, 52, -4 + 4, '#3b2a1a', 2, 4)
  px(g, 54, 0, '#e8c062', 6, 4)
  if (port) {
    // Harbour wall, jetty and a little boat off the south-east corner
    px(g, 50, 52, '#6f675c', 14, 4)
    px(g, 56, 56, '#8a6238', 4, 8)
    px(g, 4, 58, '#5a3b22', 12, 4)
    px(g, 6, 56, '#7a4e2a', 8, 2)
    px(g, 9, 48, '#e9e2d0', 2, 8)
    px(g, 11, 50, '#e9e2d0', 4, 5)
  }
}

function shadow(g) {
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.fillRect(6, 56, 54, 6)
}

function tower(g, x, y, w, h, stone, light, roof) {
  px(g, x, y, stone, w, h)
  px(g, x, y, light, 2, h)
  if (roof) {
    for (let i = 0; i < w / 2; i++)
      px(g, x + i, y - 2 - i * 2, roof, w - i * 2, 2)
  } else {
    for (let bx = x; bx < x + w; bx += 4) px(g, bx, y - 2, stone, 2, 2)
  }
}

// A few farmhouses round a green, with a fence
function paintVillage(g) {
  shadow(g)
  px(g, 6, 18, '#7d9a55', 52, 38)
  house(g, 8, 22, 14, '#b8974f', '#8a6c32')
  house(g, 34, 18, 14, '#a5432f', '#7b2f24')
  house(g, 22, 38, 12, '#b8974f', '#8a6c32')
  house(g, 42, 38, 12, '#9a3d2b', '#6f2a1d')
  for (let x = 6; x < 58; x += 6) px(g, x, 54, '#6a4b2e', 2, 4)
  px(g, 6, 55, '#8a6238', 52, 2)
  px(g, 26, 26, '#4a4a4a', 4, 4) // the well
}

// The capital: concentric walls round a tall keep
function paintCastle(g) {
  shadow(g)
  px(g, 2, 16, '#6f675c', 60, 42)
  px(g, 4, 18, '#8b8376', 56, 38)
  px(g, 6, 20, '#7d9a55', 52, 34)
  for (let x = 2; x < 62; x += 6) px(g, x, 14, '#8b8376', 4, 4)
  px(g, 14, 24, '#6f675c', 36, 26)
  px(g, 16, 26, '#a49d90', 32, 22)
  tower(g, 2, 14, 8, 44, '#8b8376', '#a49d90')
  tower(g, 54, 14, 8, 44, '#8b8376', '#a49d90')
  tower(g, 24, 6, 16, 36, '#9a9283', '#b8b0a0', '#2f4f8a')
  px(g, 31, 0, '#3b2a1a', 2, 6)
  px(g, 33, 0, '#e8c062', 8, 4)
  px(g, 28, 50, '#3b2a1a', 8, 8)
  px(g, 30, 52, '#6a4b2e', 4, 6)
}

// A lone fortified keep with a flag
function paintKeep(g) {
  shadow(g)
  px(g, 10, 28, '#6f675c', 44, 28)
  px(g, 12, 30, '#7d9a55', 40, 24)
  for (let x = 10; x < 54; x += 6) px(g, x, 26, '#6f675c', 4, 4)
  tower(g, 20, 12, 24, 40, '#8b8376', '#a49d90')
  px(g, 28, 40, '#3b2a1a', 8, 12)
  px(g, 30, 22, '#3b2a1a', 4, 6)
  px(g, 31, 2, '#3b2a1a', 2, 8)
  px(g, 33, 2, '#b3342a', 8, 4)
}

// A great door carved into the rock face
function paintGate(g, dark) {
  shadow(g)
  const rock = dark
    ? ['#3a3434', '#5a5150', '#231f1f']
    : ['#6f6759', '#a39a88', '#544e43']
  for (let y = 4; y < 58; y += 2) {
    const w = Math.min(60, 20 + (y - 4) * 1.4)
    px(g, 32 - w / 2, y, rock[1], w / 2, 2)
    px(g, 32, y, rock[2], w / 2, 2)
  }
  px(g, 18, 26, rock[0], 28, 32)
  px(g, 20, 28, '#2a1f18', 24, 30)
  px(g, 20, 28, '#1a1410', 24, 4)
  px(g, 31, 30, '#4a3a28', 2, 28)
  px(g, 22, 34, '#d8a440', 2, 2)
  px(g, 40, 34, '#d8a440', 2, 2)
  if (dark) {
    px(g, 14, 22, '#ff9a3a', 4, 4)
    px(g, 46, 22, '#ff9a3a', 4, 4)
  }
}

// White elven spires among trees
function paintElven(g) {
  shadow(g)
  blob(g, 14, 48, 10, 8, '#2d6a41')
  blob(g, 50, 46, 10, 9, '#2d6a41')
  px(g, 12, 40, '#e9e6dc', 40, 16)
  px(g, 12, 40, '#ffffff', 40, 2)
  tower(g, 14, 22, 8, 26, '#e9e6dc', '#ffffff', '#5b8fc4')
  tower(g, 42, 24, 8, 24, '#e9e6dc', '#ffffff', '#5b8fc4')
  tower(g, 26, 10, 12, 38, '#f1eee6', '#ffffff', '#5b8fc4')
  px(g, 30, 44, '#8a9bb0', 4, 12)
}

// A grim walled city under black banners
function paintDarkTown(g) {
  shadow(g)
  px(g, 4, 14, '#3a3434', 56, 44)
  px(g, 6, 16, '#4f4747', 52, 40)
  px(g, 8, 18, '#5a5048', 48, 36)
  for (let x = 4; x < 60; x += 6) px(g, x, 12, '#4f4747', 4, 4)
  house(g, 12, 22, 14, '#4a3030', '#2e1e1e')
  house(g, 34, 20, 12, '#3e3a3a', '#262222')
  house(g, 20, 36, 12, '#4a3030', '#2e1e1e')
  house(g, 38, 36, 12, '#3e3a3a', '#262222')
  tower(g, 44, 4, 10, 16, '#3a3434', '#5a5150')
  px(g, 48, -2 + 2, '#1a1414', 2, 6)
  px(g, 50, 0, '#8a1c1c', 6, 4)
  px(g, 28, 48, '#1a1414', 8, 8)
}

// The black basalt tower in the dead volcano
function paintSpire(g) {
  shadow(g)
  blob(g, 32, 50, 28, 10, '#2a2424')
  blob(g, 32, 50, 20, 6, '#c2410c')
  blob(g, 32, 50, 12, 3, '#ffb347')
  for (let y = 0; y < 50; y += 2) {
    const w = 4 + Math.floor(y / 6) * 2
    px(g, 32 - w / 2, y, '#2e2828', w / 2, 2)
    px(g, 32, y, '#141010', w / 2, 2)
  }
  px(g, 30, 14, '#ff7a2a', 4, 4)
  px(g, 31, 0, '#ff9a3a', 2, 2)
}

function blob(g, cx, cy, rx, ry, colour) {
  for (let y = 0; y < 64; y += 2) {
    for (let x = 0; x < 64; x += 2) {
      const dx = (x + 1 - cx) / rx
      const dy = (y + 1 - cy) / ry
      if (dx * dx + dy * dy <= 1) px(g, x, y, colour)
    }
  }
}

export const ICON_KINDS = [
  'town',
  'port',
  'village',
  'castle',
  'keep',
  'gate',
  'elven',
  'darktown',
  'darkgate',
  'spire',
]

export function buildIcons() {
  const store = {}
  for (const kind of ICON_KINDS) {
    const c = document.createElement('canvas')
    c.width = c.height = TILE * ICON_TILES
    const g = c.getContext('2d')
    if (kind === 'town' || kind === 'port') paintTown(g, kind === 'port')
    else if (kind === 'village') paintVillage(g)
    else if (kind === 'castle') paintCastle(g)
    else if (kind === 'keep') paintKeep(g)
    else if (kind === 'gate' || kind === 'darkgate')
      paintGate(g, kind === 'darkgate')
    else if (kind === 'elven') paintElven(g)
    else if (kind === 'darktown') paintDarkTown(g)
    else if (kind === 'spire') paintSpire(g)
    store[kind] = c
  }
  return {
    canvas: (kind) => store[kind] || store.town,
    draw(ctx, kind, x, y) {
      ctx.drawImage(store[kind] || store.town, Math.round(x), Math.round(y))
    },
  }
}
