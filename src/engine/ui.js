// Small drawing helpers shared by every scene
export const INK = '#f1e6c8'
export const DIM = '#b8a98a'
export const GOLD = '#e8c062'
export const FONT = 'monospace'

export function text(ctx, str, x, y, opts = {}) {
  const {
    size = 10,
    color = INK,
    align = 'left',
    weight = 'normal',
    font = FONT,
    shadow = true,
    baseline = 'top',
  } = opts
  ctx.font = `${weight} ${size}px ${font}`
  ctx.textAlign = align
  ctx.textBaseline = baseline
  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.75)'
    ctx.fillText(str, Math.round(x) + 1, Math.round(y) + 1)
  }
  ctx.fillStyle = color
  ctx.fillText(str, Math.round(x), Math.round(y))
}

export function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 15, 10, 0.92)'
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = '#8a7346'
  ctx.lineWidth = 2
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2)
  ctx.strokeStyle = 'rgba(232, 192, 98, 0.25)'
  ctx.lineWidth = 1
  ctx.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9)
}

export function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = '#1a1410'
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = color
  ctx.fillRect(x, y, Math.max(0, Math.round(w * Math.min(1, frac))), h)
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'
  ctx.lineWidth = 1
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
}

export function wrapText(ctx, str, maxWidth, size = 10) {
  ctx.font = `${size}px ${FONT}`
  const words = str.split(' ')
  const lines = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

// A message box: show(lines, onDone), then Enter, Space or a click moves it on
export function createDialog(game) {
  let queue = []
  let done = null
  let shown = 0

  return {
    get active() {
      return queue.length > 0
    },
    show(lines, onDone) {
      queue = lines.map((l) => (typeof l === 'string' ? { text: l } : l))
      done = onDone || null
      shown = 0
    },
    update(dt) {
      if (!queue.length) return
      shown += dt * 60
      const { input } = game
      if (input.confirm() || input.mouse.clicked) {
        const full = queue[0].text.length
        if (shown < full) {
          shown = full
          return
        }
        queue.shift()
        shown = 0
        if (!queue.length && done) {
          const fn = done
          done = null
          fn()
        }
      }
    },
    draw(ctx) {
      if (!queue.length) return
      const line = queue[0]
      const x = 40
      const y = game.H - 92
      const w = game.W - 80
      panel(ctx, x, y, w, 80)
      let ty = y + 14
      if (line.speaker) {
        text(ctx, line.speaker, x + 16, ty, {
          color: GOLD,
          weight: 'bold',
          size: 11,
        })
        ty += 16
      }
      const visible = line.text.slice(0, Math.floor(shown))
      for (const l of wrapText(ctx, visible, w - 32, 11)) {
        text(ctx, l, x + 16, ty, { size: 11 })
        ty += 14
      }
      if (
        shown >= line.text.length &&
        Math.floor(performance.now() / 400) % 2
      ) {
        text(ctx, '▼', x + w - 22, y + 62, { color: GOLD })
      }
    },
  }
}
