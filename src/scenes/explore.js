import { TILE } from '../engine/tiles.js'
import { loadMap } from '../engine/map.js'
import { follow, drawMap } from '../engine/camera.js'
import { createRepeater as createKeyRepeater } from '../engine/input.js'
import { createDialog, text, panel, bar, GOLD, DIM } from '../engine/ui.js'
import { saveGame } from '../engine/save.js'
import { MAPS } from '../data/maps.js'
import { PARTY } from '../data/party.js'
import { partyMembers } from '../state.js'
import { battleScene } from './battle.js'
import { titleScene } from './title.js'

const SPEED = 6.5 // tiles per second
const ZOOM = 0.5 // the overworld is drawn at half size so you can see more of it
const HERB_HEAL = 8 // HP each herb gives every party member
const INCOMING_TIME = 1.6 // seconds the "Battle incoming" warning shows

const INTRO = [
  {
    speaker: 'Reuel',
    text: 'Durnholt, Eleanor. Under the mountain, the King’s recruiters can’t reach you. Kelvin knows the way.',
  },
  {
    speaker: 'Kelvin',
    text: 'I know the way. I also know we should have left an hour ago.',
  },
  { speaker: 'Tves', text: 'Then stop talking, dwarf, and start walking.' },
  {
    text: 'Eleanor, Kelvin and Tves leave Port Halcyon by the west gate. Arrow keys to walk; Esc for the menu. Look out for healing herbs off the road.',
  },
]

const inRect = (x, y, r) =>
  x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h

// A clump of healing herbs, drawn in map space on a 32 × 32 tile.
// Drawn big and bright, with a twinkle, so they stand out at overworld zoom.
function drawHerb(ctx, x, y, time, seed) {
  const sway = Math.round(Math.sin(time * 2.5 + seed))
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.fillRect(x + 6, y + 25, 20, 4)
  const block = (bx, by, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x + bx + sway, y + by, w, h)
  }
  // Leaves
  block(12, 18, 8, 8, '#2f7a3a')
  block(6, 16, 8, 6, '#3f9a4a')
  block(18, 16, 8, 6, '#3f9a4a')
  block(10, 10, 6, 8, '#52b45a')
  block(16, 8, 6, 10, '#62c76a')
  // Flowers
  block(8, 6, 6, 6, '#f2a7d8')
  block(18, 2, 6, 6, '#ffffff')
  block(22, 10, 6, 6, '#f2a7d8')
  block(10, 8, 2, 2, '#fff3a0')
  block(20, 4, 2, 2, '#fff3a0')
  block(24, 12, 2, 2, '#fff3a0')
  // Twinkle
  const tw = (Math.sin(time * 4 + seed * 1.7) + 1) / 2
  if (tw > 0.6) {
    const a = (tw - 0.6) / 0.4
    ctx.fillStyle = `rgba(255,255,230,${a})`
    const cx = x + 26
    const cy = y + 2
    ctx.fillRect(cx - 1, cy - 6, 2, 12)
    ctx.fillRect(cx - 6, cy - 1, 12, 2)
  }
}

export function exploreScene(game, params = {}) {
  const { W, H, input } = game
  const st = game.state
  st.picked ||= {}
  const map = loadMap(MAPS[st.map])
  const dialog = createDialog(game)
  const repeat = createKeyRepeater(input)

  // Only the leader is shown on the overworld
  const leader = st.party[0].id
  const hero = {
    sprite: PARTY[leader].sprite,
    x: st.x,
    y: st.y,
    from: { x: st.x, y: st.y },
    flip: true,
  }
  let moveT = 1
  let time = 0
  let toast = params.toast ? { text: params.toast, t: 3 } : null
  let fade = { t: 0.4, dir: -1, then: null } // fades in on arrival
  let menu = null
  let incoming = null // { t, enc } while the battle warning shows

  if (params.intro) dialog.show(INTRO)

  function say(msg, t = 2.5) {
    toast = { text: msg, t }
  }

  function step(dx, dy) {
    if (dx) hero.flip = dx < 0
    const nx = hero.x + dx
    const ny = hero.y + dy
    if (map.solid(nx, ny)) return false
    hero.from = { x: hero.x, y: hero.y }
    hero.x = nx
    hero.y = ny
    moveT = 0
    return true
  }

  function pickHerb(p) {
    const members = st.party
    const hurt = members.filter((m) => m.hp > 0 && m.hp < PARTY[m.id].maxHp)
    if (!hurt.length) {
      say('Healing herbs. Everyone’s fine — leave them for later.')
      return
    }
    for (const m of hurt) m.hp = Math.min(PARTY[m.id].maxHp, m.hp + HERB_HEAL)
    st.picked[p.id] = true
    say(`Healing herbs! The party recovers ${HERB_HEAL} HP.`)
  }

  function arrived() {
    st.x = hero.x
    st.y = hero.y
    for (const p of map.pickups) {
      if (!st.picked[p.id] && p.x === hero.x && p.y === hero.y) pickHerb(p)
    }
    for (const enc of map.encounters) {
      if (!st.cleared[enc.id] && inRect(hero.x, hero.y, enc.trigger)) {
        incoming = { t: 0, enc }
        return
      }
    }
    for (const exit of map.exits) {
      if (inRect(hero.x, hero.y, exit)) {
        dialog.show(exit.message, () => step(1, 0))
        return
      }
    }
  }

  const MENU = [
    { label: 'Resume', go: () => (menu = null) },
    {
      label: 'Save game',
      go() {
        menu = null
        say(saveGame(st) ? 'Game saved.' : 'Could not save in this browser.')
      },
    },
    { label: 'Quit to title', go: () => game.scenes.set(titleScene) },
  ]

  function updateMenu(dt) {
    const dir = repeat(dt)
    if (dir && dir[1])
      menu.sel = (menu.sel + dir[1] + MENU.length) % MENU.length
    if (input.cancel()) menu = null
    else if (input.confirm()) MENU[menu.sel].go()
  }

  function drawIncoming(ctx) {
    const t = incoming.t
    // Red pulses round the edges of the screen
    const pulse = (Math.sin(t * 14) + 1) / 2
    ctx.fillStyle = `rgba(160, 20, 10, ${0.06 + pulse * 0.14})`
    ctx.fillRect(0, 0, W, H)
    const grow = Math.min(1, t * 5)
    const h = 70 * grow
    ctx.fillStyle = 'rgba(10, 6, 4, 0.85)'
    ctx.fillRect(0, H / 2 - h / 2, W, h)
    ctx.fillStyle = GOLD
    ctx.fillRect(0, H / 2 - h / 2, W, 2)
    ctx.fillRect(0, H / 2 + h / 2 - 2, W, 2)
    if (grow >= 1 && Math.floor(t * 6) % 4 !== 3) {
      text(ctx, 'BATTLE INCOMING!!!', W / 2, H / 2 - 17, {
        size: 30,
        align: 'center',
        weight: 'bold',
        font: 'Georgia, serif',
        color: pulse > 0.5 ? '#ff6a4d' : GOLD,
      })
    }
  }

  return {
    update(dt) {
      time += dt
      if (toast && (toast.t -= dt) <= 0) toast = null
      if (fade.dir) {
        fade.t += fade.dir * dt * 2.5
        if (fade.dir > 0 && fade.t >= 1) {
          fade.dir = 0
          fade.then?.()
          return
        }
        if (fade.dir < 0 && fade.t <= 0) fade = { t: 0, dir: 0 }
      }
      if (incoming) {
        incoming.t += dt
        if (incoming.t >= INCOMING_TIME && !fade.dir) {
          const enc = incoming.enc
          fade = {
            t: 0,
            dir: 1,
            then: () => game.scenes.set(battleScene, { encounter: enc }),
          }
        }
        return
      }
      if (dialog.active) return dialog.update(dt)
      if (menu) return updateMenu(dt)
      if (fade.dir > 0) return

      if (moveT < 1) {
        moveT = Math.min(1, moveT + dt * SPEED)
        if (moveT >= 1) arrived()
        return
      }
      if (input.cancel()) {
        menu = { sel: 0 }
        return
      }
      if (input.down('ArrowLeft', 'a')) step(-1, 0)
      else if (input.down('ArrowRight', 'd')) step(1, 0)
      else if (input.down('ArrowUp', 'w')) step(0, -1)
      else if (input.down('ArrowDown', 's')) step(0, 1)
    },

    draw(ctx) {
      // ---- The world, drawn at half size --------------------------------
      const VW = W / ZOOM
      const VH = H / ZOOM
      const px = (hero.from.x + (hero.x - hero.from.x) * moveT) * TILE
      const py = (hero.from.y + (hero.y - hero.from.y) * moveT) * TILE
      const cam = follow(map, px + TILE / 2, py + TILE / 2, VW, VH)
      if (incoming) {
        const shake = Math.max(0, 1 - incoming.t) * 6
        cam.x += Math.round((Math.random() - 0.5) * shake)
        cam.y += Math.round((Math.random() - 0.5) * shake)
      }

      ctx.save()
      ctx.scale(ZOOM, ZOOM)
      drawMap(ctx, game.tiles, map, cam, VW, VH, time)

      for (const [i, p] of map.pickups.entries()) {
        if (st.picked[p.id]) continue
        const x = p.x * TILE - cam.x
        const y = p.y * TILE - cam.y
        if (x > -TILE && y > -TILE && x < VW && y < VH)
          drawHerb(ctx, x, y, time, i)
      }

      const walking = moveT < 1
      const bob = walking ? Math.abs(Math.sin(moveT * Math.PI)) * 3 : 0
      ctx.fillStyle = 'rgba(0,0,0,0.3)'
      ctx.beginPath()
      ctx.ellipse(px - cam.x + 16, py - cam.y + 29, 9, 3, 0, 0, Math.PI * 2)
      ctx.fill()
      game.sprites.draw(ctx, hero.sprite, px - cam.x, py - cam.y - bob, {
        flip: hero.flip,
      })
      ctx.restore()

      // ---- On-screen information, at full size ------------------------
      ctx.fillStyle = 'rgba(10, 7, 4, 0.55)'
      ctx.fillRect(0, 0, W, 22)
      text(ctx, map.name, 10, 6, { size: 10, color: GOLD })
      partyMembers(st).forEach((m, i) => {
        const x = W - 3 * 110 + i * 110
        text(ctx, m.name, x, 6, { size: 9 })
        bar(ctx, x + 46, 8, 54, 6, m.hp / m.maxHp, '#6fc26a')
      })
      text(ctx, 'Esc: menu', 10, H - 16, { size: 9, color: DIM })

      if (toast) {
        ctx.globalAlpha = Math.min(1, toast.t * 2)
        panel(ctx, W / 2 - 160, 34, 320, 26)
        text(ctx, toast.text, W / 2, 42, {
          size: 10,
          align: 'center',
          color: GOLD,
        })
        ctx.globalAlpha = 1
      }

      if (menu) {
        panel(ctx, W / 2 - 90, H / 2 - 50, 180, 100)
        MENU.forEach((item, i) => {
          const on = i === menu.sel
          text(
            ctx,
            (on ? '▶ ' : '  ') + item.label,
            W / 2 - 66,
            H / 2 - 32 + i * 24,
            { size: 12, color: on ? GOLD : undefined },
          )
        })
      }

      dialog.draw(ctx)
      if (incoming) drawIncoming(ctx)

      if (fade.t > 0) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(1, fade.t)})`
        ctx.fillRect(0, 0, W, H)
      }
    },
  }
}
