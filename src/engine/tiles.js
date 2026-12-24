// 32 × 32 placeholder tiles, painted in code so the game runs with no image files.
// Each terrain gets three variants (chosen by position) so the ground doesn't repeat.
export const TILE = 32

export const TERRAIN = {
  grass: { name: 'Grass', solid: false },
  road: { name: 'Road', solid: false },
  sand: { name: 'Sand', solid: false },
  cobble: { name: 'Cobbles', solid: false },
  bush: { name: 'Bushes', solid: false, cover: 2 },
  water: { name: 'Sea', solid: true },
  lake: { name: 'Lake', solid: true },
  tree: { name: 'Trees', solid: true },
  rock: { name: 'Rocks', solid: true },
  wall: { name: 'Town wall', solid: true },
}

const VARIANTS = 3

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hash2(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  return (h ^ (h >>> 16)) >>> 0
}

// Everything is painted in 2 × 2 "pixels" so it reads as pixel art at 32 × 32
function px(g, x, y, colour, w = 2, h = 2) {
  g.fillStyle = colour
  g.fillRect(x, y, w, h)
}

function speckle(g, r, base, colours, density) {
  g.fillStyle = base
  g.fillRect(0, 0, TILE, TILE)
  for (let y = 0; y < TILE; y += 2) {
    for (let x = 0; x < TILE; x += 2) {
      if (r() < density) px(g, x, y, colours[Math.floor(r() * colours.length)])
    }
  }
}

function blob(g, cx, cy, rx, ry, colour) {
  for (let y = 0; y < TILE; y += 2) {
    for (let x = 0; x < TILE; x += 2) {
      const dx = (x + 1 - cx) / rx
      const dy = (y + 1 - cy) / ry
      if (dx * dx + dy * dy <= 1) px(g, x, y, colour)
    }
  }
}

const painters = {
  grass(g, r) {
    speckle(g, r, '#5b8f3d', ['#4e7f34', '#679c47', '#72a84e'], 0.35)
    for (let i = 0; i < 4; i++) {
      const x = 2 + Math.floor(r() * 14) * 2
      const y = 4 + Math.floor(r() * 13) * 2
      px(g, x, y, '#86bf5e')
      px(g, x, y - 2, '#7ab354')
    }
  },
  road(g, r) {
    speckle(g, r, '#a4875a', ['#957a4f', '#b39668', '#8a6f47'], 0.4)
    for (let i = 0; i < 3; i++) {
      px(g, Math.floor(r() * 15) * 2, Math.floor(r() * 15) * 2, '#c9b084')
    }
  },
  sand(g, r) {
    speckle(g, r, '#d6c189', ['#cbb47b', '#e0cd99', '#c4ac72'], 0.3)
  },
  cobble(g, r) {
    g.fillStyle = '#5f5a51'
    g.fillRect(0, 0, TILE, TILE)
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 4 : 0
      for (let col = -1; col < 4; col++) {
        const x = col * 8 + off + 1
        const y = row * 8 + 1
        px(
          g,
          x,
          y,
          ['#8d867a', '#968f82', '#837c70'][Math.floor(r() * 3)],
          6,
          6,
        )
        px(g, x, y, '#a49d90', 6, 2)
      }
    }
  },
  water(g, r, frame) {
    speckle(g, r, '#2e6b94', ['#29628a', '#33749e'], 0.3)
    for (let i = 0; i < 3; i++) {
      const y = 4 + i * 10 + Math.floor(r() * 3) * 2
      const x = (Math.floor(r() * 10) * 2 + frame * 6) % 26
      px(g, x, y, '#6aa3c9', 6, 2)
    }
  },
  lake(g, r, frame) {
    speckle(g, r, '#3a7fa3', ['#34769a', '#4489ad'], 0.3)
    for (let i = 0; i < 2; i++) {
      const y = 6 + i * 14 + Math.floor(r() * 3) * 2
      const x = (Math.floor(r() * 10) * 2 + frame * 4) % 26
      px(g, x, y, '#7fb8d6', 4, 2)
    }
  },
  tree(g, r) {
    painters.grass(g, r)
    blob(g, 17, 28, 11, 3, 'rgba(0,0,0,0.3)')
    px(g, 14, 18, '#5a3d22', 4, 10)
    blob(g, 16, 13, 12, 11, '#2b5826')
    blob(g, 14, 11, 9, 8, '#376b30')
    blob(g, 11, 8, 4, 3, '#4d8840')
  },
  rock(g, r) {
    painters.grass(g, r)
    blob(g, 16, 26, 12, 3, 'rgba(0,0,0,0.3)')
    blob(g, 16, 18, 12, 9, '#6f6c66')
    blob(g, 14, 16, 9, 7, '#8c8880')
    blob(g, 11, 13, 4, 3, '#aaa59b')
  },
  bush(g, r) {
    painters.grass(g, r)
    blob(g, 16, 26, 12, 3, 'rgba(0,0,0,0.25)')
    blob(g, 10, 20, 7, 6, '#2f6127')
    blob(g, 22, 21, 7, 6, '#2f6127')
    blob(g, 16, 16, 7, 6, '#3f7d35')
    px(g, 9, 17, '#c2433a')
    px(g, 20, 19, '#c2433a')
  },
  wall(g, r) {
    g.fillStyle = '#4a443c'
    g.fillRect(0, 0, TILE, TILE)
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 8 : 0
      for (let col = -1; col < 3; col++) {
        const x = col * 16 + off + 1
        const y = row * 8 + 1
        px(
          g,
          x,
          y,
          ['#7d7466', '#857b6c', '#746b5e'][Math.floor(r() * 3)],
          14,
          6,
        )
        px(g, x, y, '#958b7b', 14, 2)
      }
    }
  },
}

export function buildTileset() {
  const store = {}
  for (const name of Object.keys(painters)) {
    const frames = name === 'water' || name === 'lake' ? 2 : 1
    store[name] = []
    for (let v = 0; v < VARIANTS; v++) {
      store[name][v] = []
      for (let f = 0; f < frames; f++) {
        const c = document.createElement('canvas')
        c.width = c.height = TILE
        const g = c.getContext('2d')
        // Same seed for each frame, so animated water keeps its shape
        painters[name](g, rng(v * 9973 + name.length * 131 + 7), f)
        store[name][v][f] = c
      }
    }
  }

  return {
    // tx, ty pick the variant; time animates the water
    draw(ctx, name, tx, ty, x, y, time = 0) {
      const set = store[name] || store.grass
      const frames = set[hash2(tx, ty) % VARIANTS]
      const frame =
        frames.length > 1
          ? Math.floor(time * 2 + (tx + ty) * 0.37) % frames.length
          : 0
      ctx.drawImage(frames[frame], Math.round(x), Math.round(y))
    },
  }
}
