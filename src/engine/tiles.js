// 32 × 32 placeholder tiles, painted in code so the game runs with no image files.
// Each terrain gets three variants (chosen by position) so the ground doesn't repeat.
export const TILE = 32

// Every tile: its name, whether you can walk through it, battle cover, the
// group it sits in on the editor palette, and the single character used for
// it in map files. Roof tiles live on their own layer above everything else.
export const TERRAIN = {
  // Ground
  grass: { name: 'Grass', ch: '.', group: 'Ground' },
  road: { name: 'Dirt path', ch: '=', group: 'Ground' },
  gravel: { name: 'Gravel road', ch: ':', group: 'Ground' },
  cobble: { name: 'Cobbles', ch: 'c', group: 'Ground' },
  sand: { name: 'Sand', ch: 's', group: 'Ground' },
  // Water
  water: { name: 'Sea', ch: '~', solid: true, group: 'Water' },
  lake: { name: 'Lake', ch: 'L', solid: true, group: 'Water' },
  jetty: { name: 'Jetty', ch: 'j', group: 'Water' },
  // Nature
  tree: { name: 'Trees', ch: 'T', solid: true, group: 'Nature' },
  rock: { name: 'Rocks', ch: '^', solid: true, group: 'Nature' },
  bush: { name: 'Bushes', ch: 'b', cover: 2, group: 'Nature' },
  // Buildings
  housewall: { name: 'House wall', ch: 'H', solid: true, group: 'Buildings' },
  window: { name: 'Window', ch: 'w', solid: true, group: 'Buildings' },
  door: { name: 'Door', ch: 'D', group: 'Buildings' },
  floor: { name: 'Wooden floor', ch: '_', group: 'Buildings' },
  wall: { name: 'Town wall', ch: '#', solid: true, group: 'Buildings' },
  // Town
  fence: { name: 'Fence', ch: 'f', solid: true, group: 'Town' },
  well: { name: 'Well', ch: 'o', solid: true, group: 'Town' },
  stall: { name: 'Market stall', ch: 'm', solid: true, group: 'Town' },
  // Interior
  stonefloor: { name: 'Stone floor', ch: 'p', group: 'Interior' },
  hearth: { name: 'Forge hearth', ch: 'h', solid: true, group: 'Interior' },
  anvil: { name: 'Anvil', ch: 'a', solid: true, group: 'Interior' },
  table: { name: 'Table', ch: 'x', solid: true, group: 'Interior' },
  bench: { name: 'Bench', ch: 'n', solid: true, group: 'Interior' },
  barrel: { name: 'Barrels', ch: 'r', solid: true, group: 'Interior' },
  bed: { name: 'Bed', ch: 'k', solid: true, group: 'Interior' },
  // Roofs (roof layer)
  roof: { name: 'Tiled roof', ch: 'R', layer: 'roof', group: 'Roofs' },
  thatch: { name: 'Thatched roof', ch: 't', layer: 'roof', group: 'Roofs' },
}

export const PALETTE_GROUPS = [
  'Ground',
  'Water',
  'Nature',
  'Buildings',
  'Town',
  'Interior',
]

// Walls only show their timber front when they face the street. A wall,
// window or door with more building directly below it (another wall or the
// floor of a room) is seen from above instead, as the top of the wall.
// These top versions are drawn automatically and never painted by hand.
const BUILDING = new Set([
  'housewall',
  'window',
  'door',
  'floor',
  'stonefloor',
  'hearth',
  'anvil',
  'table',
  'bench',
  'barrel',
  'bed',
])
const SEEN_FROM_ABOVE = {
  housewall: 'housewallTop',
  window: 'windowTop',
  door: 'doorTop',
}
export function displayTile(name, below) {
  const top = SEEN_FROM_ABOVE[name]
  return top && BUILDING.has(below) ? top : name
}

// Character → tile name, for reading map files
export const CHAR_TO_TILE = Object.fromEntries(
  Object.entries(TERRAIN).map(([name, t]) => [t.ch, name]),
)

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
  gravel(g, r) {
    speckle(g, r, '#9a948a', ['#8a847a', '#aaa498', '#7d776d', '#b8b2a6'], 0.6)
    for (let i = 0; i < 5; i++) {
      px(g, Math.floor(r() * 15) * 2, Math.floor(r() * 15) * 2, '#cfc9bc')
    }
  },
  jetty(g, r, frame) {
    painters.water(g, r, frame)
    for (let i = 0; i < 4; i++) {
      const x = i * 8
      px(g, x, 0, ['#8a6238', '#7d5732', '#94693d'][i % 3], 7, 32)
      px(g, x + 6, 0, '#5a3c1f', 1, 32)
      px(g, x + 2, 4, '#3f2a15', 2, 2)
      px(g, x + 2, 26, '#3f2a15', 2, 2)
    }
  },
  housewall(g, r) {
    // Timber-framed plaster over a stone footing
    g.fillStyle = '#d9ccb0'
    g.fillRect(0, 0, TILE, TILE)
    for (let i = 0; i < 18; i++)
      px(g, Math.floor(r() * 16) * 2, Math.floor(r() * 12) * 2, '#cfc1a3')
    px(g, 0, 0, '#5a3b22', 32, 4)
    px(g, 0, 0, '#5a3b22', 4, 24)
    px(g, 28, 0, '#5a3b22', 4, 24)
    px(g, 0, 22, '#5a3b22', 32, 2)
    g.fillStyle = '#6f675c'
    g.fillRect(0, 24, TILE, 8)
    for (let x = 0; x < TILE; x += 8)
      px(g, x + (r() < 0.5 ? 0 : 2), 26, '#837a6d', 6, 4)
  },
  stonefloor(g, r) {
    g.fillStyle = '#5d5a55'
    g.fillRect(0, 0, TILE, TILE)
    // Big flagstones with dark joints
    const cols = ['#6b6862', '#64615b', '#726f68', '#5f5c56']
    px(g, 0, 0, cols[Math.floor(r() * 4)], 15, 15)
    px(g, 16, 0, cols[Math.floor(r() * 4)], 16, 9)
    px(g, 16, 10, cols[Math.floor(r() * 4)], 16, 5)
    px(g, 0, 16, cols[Math.floor(r() * 4)], 9, 16)
    px(g, 10, 16, cols[Math.floor(r() * 4)], 22, 16)
    for (let i = 0; i < 6; i++)
      px(g, Math.floor(r() * 15) * 2, Math.floor(r() * 15) * 2, '#55524c')
  },
  hearth(g, r, frame) {
    // The forge fire: a stone hearth with glowing coals that flicker
    painters.stonefloor(g, r)
    px(g, 2, 2, '#3e3b37', 28, 28)
    px(g, 4, 4, '#7d776d', 24, 24)
    px(g, 6, 6, '#2a1710', 20, 20)
    const hot = frame
      ? ['#ffb347', '#ff7a2a', '#d8401a']
      : ['#ff9a3a', '#ffcf5a', '#c83a18']
    for (let i = 0; i < 14; i++)
      px(
        g,
        8 + Math.floor(r() * 8) * 2,
        8 + Math.floor(r() * 8) * 2,
        hot[i % 3],
        2,
        2,
      )
    px(g, 12, 12, frame ? '#fff0a8' : '#ffe080', 8, 6)
  },
  anvil(g, r) {
    painters.stonefloor(g, r)
    blob(g, 16, 27, 11, 3, 'rgba(0,0,0,0.35)')
    px(g, 12, 18, '#3a2a1c', 8, 10) // the block it sits on
    px(g, 6, 10, '#2f3338', 22, 8)
    px(g, 2, 11, '#2f3338', 6, 4) // the horn
    px(g, 8, 10, '#5a6068', 18, 2)
    px(g, 10, 17, '#23272b', 14, 2)
  },
  table(g, r) {
    painters.floor(g, r)
    blob(g, 16, 28, 14, 3, 'rgba(0,0,0,0.3)')
    px(g, 2, 6, '#5a3b22', 28, 20)
    px(g, 4, 6, '#7a5230', 24, 18)
    px(g, 4, 12, '#6a4628', 24, 2)
    px(g, 4, 18, '#6a4628', 24, 2)
    px(g, 10, 9, '#d8d0bc', 5, 4) // a bowl and a cup
    px(g, 20, 14, '#8a6a4a', 4, 4)
  },
  bench(g, r) {
    painters.floor(g, r)
    px(g, 2, 12, '#5a3b22', 28, 10)
    px(g, 2, 12, '#7a5230', 28, 6)
    px(g, 4, 22, '#4a301b', 3, 6)
    px(g, 25, 22, '#4a301b', 3, 6)
  },
  barrel(g, r) {
    painters.floor(g, r)
    for (const [cx, cy] of [
      [10, 11],
      [22, 20],
    ]) {
      blob(g, cx, cy + 9, 8, 3, 'rgba(0,0,0,0.3)')
      blob(g, cx, cy, 8, 9, '#6f4a2a')
      blob(g, cx, cy, 6, 7, '#8a5c34')
      px(g, cx - 8, cy - 4, '#3b3836', 16, 2)
      px(g, cx - 8, cy + 3, '#3b3836', 16, 2)
    }
  },
  bed(g, r) {
    painters.floor(g, r)
    px(g, 4, 2, '#5a3b22', 24, 28)
    px(g, 6, 4, '#e9e2d0', 20, 8) // pillow
    px(g, 6, 12, '#6f3a3a', 20, 16) // blanket
    px(g, 6, 12, '#844848', 20, 3)
  },
  housewallTop(g, r) {
    // The top of a timber wall: dark beams with a lighter capping
    g.fillStyle = '#5b3f27'
    g.fillRect(0, 0, TILE, TILE)
    for (let i = 0; i < 6; i++)
      px(
        g,
        Math.floor(r() * 14) * 2 + 2,
        Math.floor(r() * 14) * 2 + 2,
        '#523823',
        4,
        2,
      )
    px(g, 0, 0, '#7a5636', 32, 2)
    px(g, 0, 0, '#7a5636', 2, 32)
    px(g, 0, 30, '#3f2a18', 32, 2)
    px(g, 30, 0, '#3f2a18', 2, 32)
    px(g, 4, 14, '#6e4e31', 24, 4)
  },
  windowTop(g, r) {
    painters.housewallTop(g, r)
    px(g, 8, 12, '#3b2a1a', 16, 8)
    px(g, 10, 14, '#9cc3d8', 12, 4)
    px(g, 10, 14, '#c8e1ee', 4, 2)
  },
  doorTop(g, r) {
    // A doorway seen from above: the threshold boards between the posts
    painters.housewallTop(g, r)
    px(g, 4, 4, '#8f6a42', 24, 24)
    for (let y = 4; y < 28; y += 6) px(g, 4, y + 4, '#6a4b2e', 24, 2)
    px(g, 4, 4, '#3b2a1a', 24, 2)
    px(g, 4, 26, '#3b2a1a', 24, 2)
  },
  window(g, r) {
    painters.housewall(g, r)
    px(g, 9, 6, '#3b2a1a', 14, 14)
    px(g, 11, 8, '#9cc3d8', 10, 10)
    px(g, 15, 8, '#3b2a1a', 2, 10)
    px(g, 11, 12, '#3b2a1a', 10, 2)
    px(g, 11, 8, '#c8e1ee', 4, 2)
  },
  door(g, r) {
    painters.housewall(g, r)
    px(g, 7, 2, '#3b2a1a', 18, 30)
    px(g, 9, 4, '#7a4e2a', 14, 28)
    px(g, 11, 4, '#8a5a31', 2, 28)
    px(g, 17, 4, '#8a5a31', 2, 28)
    px(g, 19, 18, '#d9b35a', 2, 2)
  },
  floor(g, r) {
    g.fillStyle = '#8f6a42'
    g.fillRect(0, 0, TILE, TILE)
    for (let row = 0; row < 4; row++) {
      const y = row * 8
      px(g, 0, y, ['#9a744a', '#8a6540', '#a07a4e'][Math.floor(r() * 3)], 32, 6)
      px(g, 0, y + 6, '#5e4228', 32, 2)
      const joint = Math.floor(r() * 14) * 2 + 2
      px(g, joint, y, '#6a4b2e', 2, 6)
    }
  },
  fence(g, r) {
    painters.grass(g, r)
    px(g, 0, 12, '#8a6238', 32, 3)
    px(g, 0, 20, '#8a6238', 32, 3)
    px(g, 0, 15, '#5a3c1f', 32, 1)
    for (const x of [3, 19]) {
      px(g, x, 8, '#6f4c2a', 5, 20)
      px(g, x, 8, '#9a7044', 5, 2)
    }
  },
  well(g, r) {
    painters.cobble(g, r)
    blob(g, 16, 28, 13, 3, 'rgba(0,0,0,0.3)')
    blob(g, 16, 17, 13, 12, '#77716a')
    blob(g, 16, 16, 12, 11, '#9a948a')
    blob(g, 16, 16, 8, 7, '#1d3a4e')
    blob(g, 15, 15, 5, 4, '#2c5670')
    px(g, 3, 4, '#5a3b22', 2, 22)
    px(g, 27, 4, '#5a3b22', 2, 22)
    px(g, 3, 4, '#6f4a2a', 26, 3)
    px(g, 15, 7, '#cfc9bc', 2, 6)
  },
  stall(g, r) {
    painters.cobble(g, r)
    const stripes = [
      ['#b8382e', '#efe6d2'],
      ['#2f6b8f', '#efe6d2'],
      ['#3f7d35', '#e8d48a'],
    ][Math.floor(r() * 3)]
    px(g, 2, 22, '#6f4a2a', 28, 8)
    for (let i = 0; i < 5; i++)
      px(g, 4 + i * 5, 22, ['#d8a038', '#8fbf4f', '#c2433a'][i % 3], 4, 3)
    for (let i = 0; i < 8; i++) px(g, i * 4, 2, stripes[i % 2], 4, 16)
    px(g, 0, 18, 'rgba(0,0,0,0.35)', 32, 2)
    px(g, 2, 18, '#5a3b22', 2, 12)
    px(g, 28, 18, '#5a3b22', 2, 12)
  },
  roof(g, r) {
    g.fillStyle = '#7b2f24'
    g.fillRect(0, 0, TILE, TILE)
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 4 : 0
      for (let col = -1; col < 4; col++) {
        const x = col * 8 + off
        const y = row * 8
        px(
          g,
          x,
          y,
          ['#a5432f', '#9a3d2b', '#b04b35'][Math.floor(r() * 3)],
          7,
          6,
        )
        px(g, x, y + 4, '#82321f', 7, 2)
      }
    }
  },
  thatch(g, r) {
    speckle(g, r, '#b8974f', ['#a8873f', '#c9a95e', '#9a7b38', '#d4b56a'], 0.7)
    for (let y = 6; y < TILE; y += 8) px(g, 0, y, 'rgba(90,64,24,0.45)', 32, 2)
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
    const frames = ['water', 'lake', 'jetty', 'hearth'].includes(name) ? 2 : 1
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
    // The plain picture of a tile, for palettes
    canvas: (name, variant = 0) => (store[name] || store.grass)[variant][0],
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
