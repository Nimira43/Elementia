import { text, GOLD, DIM, INK } from '../engine/ui.js'
import { createRepeater } from '../engine/input.js'
import { hasSave, loadGame, saveGame } from '../engine/save.js'
import { drawMap } from '../engine/camera.js'
import { TILE } from '../engine/tiles.js'
import { MAPS, getMap } from '../data/maps.js'
import { newGame } from '../state.js'
import { exploreScene } from './explore.js'

export function titleScene(game) {
  const { W, H, input } = game
  const map = getMap('aethelgard')
  const port = map.towns.find((t) => t.id === 'port-halcyon')
  const repeat = createRepeater(input)
  const canContinue = hasSave()
  let time = 0

  const items = [
    {
      label: 'New game',
      enabled: true,
      go() {
        game.state = newGame()
        saveGame(game.state) // so losing the first fight has a save to go back to
        game.scenes.set(exploreScene, { intro: true })
      },
    },
    {
      label: 'Continue',
      enabled: canContinue,
      go() {
        game.state = { picked: {}, bag: {}, flags: {}, ...loadGame() }
        // A save from a map that no longer exists (the old west road) wakes
        // up on the world map, outside Port Halcyon
        if (!MAPS[game.state.map]) {
          game.state.map = 'aethelgard'
          game.state.x = port.exitAt.x
          game.state.y = port.exitAt.y
        }
        game.scenes.set(exploreScene, { toast: 'Welcome back.' })
      },
    },
  ]
  let sel = canContinue ? 1 : 0
  const box = (i) => ({ x: W / 2 - 70, y: 232 + i * 26, w: 140, h: 22 })

  return {
    update(dt) {
      time += dt
      const dir = repeat(dt)
      if (dir && dir[1]) {
        let next = sel
        do next = (next + dir[1] + items.length) % items.length
        while (!items[next].enabled)
        sel = next
      }
      const m = input.mouse
      if (m.moved || m.clicked) {
        items.forEach((item, i) => {
          const b = box(i)
          const over =
            m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h
          if (over && item.enabled) {
            sel = i
            if (m.clicked) item.go()
          }
        })
      }
      if (input.confirm()) items[sel].go()
    },

    draw(ctx) {
      // A slow drift along the coast road west of Port Halcyon
      const span = 50 * TILE
      const cam = {
        x: Math.round(
          (port.x - 62) * TILE + (Math.sin(time * 0.04) * 0.5 + 0.5) * span,
        ),
        y: (port.y - 7) * TILE,
      }
      drawMap(ctx, game.tiles, map, cam, W, H, time)

      const shade = ctx.createLinearGradient(0, 0, 0, H)
      shade.addColorStop(0, 'rgba(8,6,4,0.55)')
      shade.addColorStop(0.5, 'rgba(8,6,4,0.75)')
      shade.addColorStop(1, 'rgba(8,6,4,0.9)')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, W, H)

      text(ctx, 'ELEMENTIA', W / 2, 92, {
        size: 56,
        align: 'center',
        weight: 'bold',
        font: 'Georgia, serif',
        color: GOLD,
      })
      text(ctx, 'A tale of Kaldor', W / 2, 160, {
        size: 16,
        align: 'center',
        font: 'Georgia, serif',
        color: INK,
      })

      items.forEach((item, i) => {
        const b = box(i)
        const on = i === sel
        if (on) {
          ctx.fillStyle = 'rgba(232,192,98,0.15)'
          ctx.fillRect(b.x, b.y, b.w, b.h)
        }
        text(ctx, (on ? '▶ ' : '  ') + item.label, W / 2, b.y + 5, {
          size: 13,
          align: 'center',
          color: !item.enabled ? '#5e5547' : on ? GOLD : INK,
        })
      })

      text(ctx, 'Prototype 0.1 · The west road', 12, H - 20, {
        size: 10,
        color: DIM,
      })
      text(ctx, 'Arrows and Enter, or the mouse', W - 12, H - 20, {
        size: 10,
        color: DIM,
        align: 'right',
      })
    },
  }
}
