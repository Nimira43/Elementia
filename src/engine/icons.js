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

export function buildIcons() {
  const store = {}
  for (const kind of ['town', 'port']) {
    const c = document.createElement('canvas')
    c.width = c.height = TILE * ICON_TILES
    paintTown(c.getContext('2d'), kind === 'port')
    store[kind] = c
  }
  return {
    draw(ctx, kind, x, y) {
      ctx.drawImage(store[kind] || store.town, Math.round(x), Math.round(y))
    },
  }
}
