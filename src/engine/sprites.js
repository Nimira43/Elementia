// Placeholder character sprites: 16 × 16 pixel art, drawn at double size (32 × 32).
// Each letter is a colour from the sprite's palette; '.' is transparent.
// Humanoids face the viewer; the wolf faces right.

const SPRITES = {
  eleanor: {
    palette: {
      H: '#4a2e1c',
      S: '#e6c29c',
      e: '#2a1a10',
      C: '#d8cfb5',
      G: '#46c46a',
      A: '#6e4526',
      L: '#4b4a3c',
      B: '#33241a',
    },
    rows: [
      '......HHHH......',
      '.....HHHHHH.....',
      '....HHSSSSHH....',
      '....HSeSSeSH....',
      '....HSSSSSSHH...',
      '.....SSSSSS.HH..',
      '......SSSS..H...',
      '....CCCGCCCC....',
      '...CCAAAAAACC...',
      '...SCAAAAAACS...',
      '...S.AAAAAA.S...',
      '.....AAAAAA.....',
      '.....LL..LL.....',
      '.....LL..LL.....',
      '.....BB..BB.....',
      '....BBB..BBB....',
    ],
  },
  kelvin: {
    palette: {
      H: '#6d6d6d',
      S: '#d9a982',
      e: '#2a1a10',
      W: '#a5a19a',
      C: '#5b4a3a',
      A: '#5e3b22',
      L: '#3d3a33',
      B: '#2c2018',
      M: '#9aa0ab',
      h: '#6b4428',
    },
    rows: [
      '................',
      '................',
      '.....HHHHHH..MMM',
      '....HHHHHHHH.MMM',
      '....HSSSSSSH..h.',
      '....SeSSSSeS..h.',
      '....SWWWWWWS..h.',
      '...CWWWWWWWWC.h.',
      '..CCAWWWWWWACCh.',
      '..SCAAWWWWAACSh.',
      '..S.AAAAAAAA.S..',
      '....AAAAAAAA....',
      '....LLL..LLL....',
      '....LLL..LLL....',
      '....BBB..BBB....',
      '...BBBB..BBBB...',
    ],
  },
  tves: {
    palette: {
      H: '#141414',
      S: '#b47e55',
      e: '#1a1008',
      N: '#3b6fb0',
      V: '#55585c',
      C: '#e8e4da',
      L: '#2f2f36',
      B: '#2a1e14',
    },
    rows: [
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '...HHSSSSSSHH...',
      '...HHSeSSeSHH...',
      '...HHSSSSSSHH...',
      '...HH.SSSS.HH...',
      '...H.NNNNNN.H...',
      '....VCCCCCCV....',
      '...VVCCCCCCVV...',
      '...SVVCCCCVVS...',
      '...S.VVVVVV.S...',
      '.....LLLLLL.....',
      '.....LL..LL.....',
      '.....LL..LL.....',
      '.....BB..BB.....',
      '....BBB..BBB....',
    ],
  },
  // Reuel Tomas: the master smith. Older, broad, grey beard, leather apron.
  reuel: {
    palette: {
      H: '#cfcac0',
      S: '#d2a07a',
      e: '#2a1a10',
      W: '#e2ded6',
      C: '#7a2f22',
      A: '#5a3a22',
      a: '#3e2816',
      L: '#3a332b',
      B: '#22180f',
    },
    rows: [
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HSSSSSSH....',
      '....SeSSSSeS....',
      '....SSSSSSSS....',
      '....SWWWWWWS....',
      '.....WWWWWW.....',
      '...CCCWWWWCCC...',
      '..SCCAAAAAACCS..',
      '..SS.AAAAAA.SS..',
      '..SS.AaaaaA.SS..',
      '.....AAAAAA.....',
      '.....LL..LL.....',
      '.....LL..LL.....',
      '.....BB..BB.....',
      '....BBB..BBB....',
    ],
  },
  // Townsfolk, for people placed in the editor
  townsman: {
    palette: {
      H: '#7a4b26',
      S: '#e0b48e',
      e: '#2a1a10',
      C: '#4f6f8f',
      c: '#3e5a75',
      b: '#5a3a20',
      L: '#5b5246',
      B: '#2c2018',
    },
    rows: [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HSSSSSSH....',
      '....SeSSSSeS....',
      '.....SSSSSS.....',
      '......SSSS......',
      '....CCCCCCCC....',
      '...CCCCCCCCCC...',
      '...SCCCCCCCCS...',
      '...S.bbbbbb.S...',
      '.....cccccc.....',
      '.....LL..LL.....',
      '.....LL..LL.....',
      '.....BB..BB.....',
      '....BBB..BBB....',
    ],
  },
  townswoman: {
    palette: {
      H: '#b5763a',
      S: '#ecc6a2',
      e: '#2a1a10',
      K: '#e9e2d0',
      D: '#8a3f5a',
      d: '#6f3048',
      A: '#d9d2c0',
      B: '#2c2018',
    },
    rows: [
      '.....KKKKKK.....',
      '....KKHHHHKK....',
      '....KHSSSSHK....',
      '....HSeSSeSH....',
      '....HSSSSSSH....',
      '....HHSSSSHH....',
      '......SSSS......',
      '....DDDDDDDD....',
      '...DDDAAAADDD...',
      '...SDDAAAADDS...',
      '...S.DAAAAD.S...',
      '....DDDDDDDD....',
      '...DDDDDDDDDD...',
      '...ddddddddd....',
      '.....BB..BB.....',
      '....BBB..BBB....',
    ],
  },
  // A rough sort from the Scrapes: stubble, dark jerkin, rolled sleeves
  thug: {
    palette: {
      H: '#2c241c',
      S: '#c99a76',
      s: '#8a6a52',
      e: '#1a120c',
      C: '#3a3a32',
      c: '#2a2a24',
      b: '#6a4a2a',
      L: '#4a4038',
      B: '#1e1812',
    },
    rows: [
      '................',
      '.....HHHHHH.....',
      '....HHHHHHHH....',
      '....HSSSSSSH....',
      '....SeSSSSeS....',
      '....SsSSSSsS....',
      '.....ssssss.....',
      '....CCCCCCCC....',
      '...CCCCCCCCCC...',
      '..SSCCCCCCCCSS..',
      '..SS.bbbbbb.SS..',
      '.....cccccc.....',
      '.....LL..LL.....',
      '.....LL..LL.....',
      '.....BB..BB.....',
      '....BBB..BBB....',
    ],
  },
  bandit: {
    palette: {
      K: '#7c2424',
      S: '#c99a78',
      e: '#1a1008',
      T: '#6a3b2a',
      b: '#2a1a10',
      M: '#b8bcc4',
      h: '#5a3a20',
      L: '#3a2e26',
      B: '#24180f',
    },
    rows: [
      '.....KKKKKK.....',
      '....KKKKKKKK....',
      '....KKSSSSKK....',
      '....KSeSSeSK....',
      '....KKSSSSKK....',
      '.....KKKKKK.....',
      '....TTTTTTTT....',
      '...TTTTTTTTTT.M.',
      '...STTTTTTTTSM..',
      '...S.TbbbbT.SM..',
      '.....TTTTTT.h...',
      '.....TTTTTT.....',
      '.....LL..LL.....',
      '.....LL..LL.....',
      '.....BB..BB.....',
      '....BBB..BBB....',
    ],
  },
  archer: {
    palette: {
      K: '#5c2e20',
      S: '#c99a78',
      e: '#1a1008',
      T: '#5a4a2a',
      b: '#2a1a10',
      w: '#9a7444',
      L: '#3a2e26',
      B: '#24180f',
    },
    rows: [
      '.....KKKKKK.....',
      '....KKKKKKKK....',
      '....KKSSSSKK....',
      '..w.KSeSSeSK....',
      '.w..KKSSSSKK....',
      '.w...KKKKKK.....',
      'w...TTTTTTTT....',
      'w..TTTTTTTTTT...',
      'w..STTTTTTTTS...',
      '.w.S.TbbbbT.S...',
      '.w...TTTTTT.....',
      '..w..TTTTTT.....',
      '.....LL..LL.....',
      '.....LL..LL.....',
      '.....BB..BB.....',
      '....BBB..BBB....',
    ],
  },
  wolf: {
    palette: {
      G: '#7d7d82',
      W: '#b4b4b8',
      e: '#e0c040',
      N: '#1a1a1a',
      T: '#6a6a70',
      D: '#3a3a3e',
    },
    rows: [
      '................',
      '................',
      '................',
      '................',
      '...........GG...',
      '..........GGGG..',
      '.T.......GGGeGN.',
      '.TT.....GGGGGGGN',
      '..TGGGGGGGGGG...',
      '...GGGGGGGGGG...',
      '...GGWWWWWWGG...',
      '...GG.G..GG.G...',
      '...G..G..G..G...',
      '...D..D..D..D...',
      '................',
      '................',
    ],
  },
}

function render(def, flip) {
  const c = document.createElement('canvas')
  c.width = c.height = 16
  const g = c.getContext('2d')
  def.rows.forEach((row, y) => {
    const line = row.padEnd(16, '.').slice(0, 16)
    for (let x = 0; x < 16; x++) {
      const colour = def.palette[line[x]]
      if (!colour) continue
      g.fillStyle = colour
      g.fillRect(flip ? 15 - x : x, y, 1, 1)
    }
  })
  return c
}

// Sprite keys the editor offers for people
export const PEOPLE_SPRITES = [
  'reuel',
  'townsman',
  'townswoman',
  'eleanor',
  'kelvin',
  'tves',
]

export function buildSprites() {
  const store = {}
  for (const [key, def] of Object.entries(SPRITES)) {
    store[key] = { right: render(def, false), left: render(def, true) }
  }

  return {
    keys: Object.keys(store),
    canvas: (key) => store[key]?.right,
    // Draws the sprite with its feet at the bottom of a 32 × 32 box at (x, y)
    draw(ctx, key, x, y, { flip = false, scale = 2, alpha = 1 } = {}) {
      const s = store[key]
      if (!s) return
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(
        flip ? s.left : s.right,
        Math.round(x),
        Math.round(y),
        16 * scale,
        16 * scale,
      )
      ctx.restore()
    },
  }
}
