import { TILE, TERRAIN } from '../engine/tiles.js'
import { loadMap } from '../engine/map.js'
import { createRepeater } from '../engine/input.js'
import {
  createDialog,
  text,
  panel,
  bar,
  wrapText,
  GOLD,
  INK,
  DIM,
} from '../engine/ui.js'
import { saveGame, loadGame } from '../engine/save.js'
import { MAPS } from '../data/maps.js'
import { ACTIONS } from '../data/party.js'
import { ENEMIES } from '../data/enemies.js'
import { partyMembers, removeItem, herbHeal, newGame } from '../state.js'
import { exploreScene } from './explore.js'

// The battlefield is an 18 × 9 window cut from the map around the encounter
const GW = 18
const GH = 9
const GX = 64 // left column shows the turn order
const GY = 0
const PANEL_Y = GY + GH * TILE

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
const ELEMENT_COLOURS = {
  Earth: '#8cc85a',
  Water: '#5fb0ff',
  Fire: '#ff8a3c',
  Air: '#d8f0ff',
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const key = (x, y) => `${x},${y}`

export function battleScene(game, { encounter }) {
  const { W, H, input } = game
  const st = game.state
  const map = loadMap(MAPS[st.map])
  const repeat = createRepeater(input)
  const auto = game.autoBattle

  // ---- The field --------------------------------------------------------
  const ox = clamp(encounter.centre.x - GW / 2, 0, map.width - GW)
  const oy = clamp(encounter.centre.y - Math.floor(GH / 2), 0, map.height - GH)
  const terrainAt = (x, y) => map.at(ox + x, oy + y)
  const inGrid = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH
  const solidAt = (x, y) => !inGrid(x, y) || TERRAIN[terrainAt(x, y)].solid
  const coverAt = (x, y) => TERRAIN[terrainAt(x, y)].cover || 0
  const screen = (x, y) => ({ x: GX + x * TILE, y: GY + y * TILE })

  // ---- The fighters -----------------------------------------------------
  const units = []
  const unitAt = (x, y) => units.find((u) => u.alive && u.x === x && u.y === y)

  function makeUnit(src, team) {
    return {
      ...src,
      team,
      alive: src.hp > 0,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      cd: {},
      rooted: 0,
      stuck: false,
      flip: team === 'enemy',
      fade: 1,
      flash: 0,
      lunge: null,
      path: null,
    }
  }

  // Lines up a team in the given columns, from the middle row outwards
  function place(list, cols) {
    const rows = [4, 3, 5, 2, 6, 1, 7, 0, 8]
    for (const u of list) {
      spot: for (const c of cols) {
        for (const r of rows) {
          if (!solidAt(c, r) && !unitAt(c, r)) {
            u.x = c
            u.y = r
            break spot
          }
        }
      }
      const s = screen(u.x, u.y)
      u.px = s.x
      u.py = s.y
      units.push(u)
    }
  }

  place(
    partyMembers(st).map((m) => makeUnit(m, 'party')),
    [1, 2, 0, 3],
  )
  place(
    encounter.enemies.map((id, i) =>
      makeUnit(
        {
          ...ENEMIES[id],
          id: `${id}-${i}`,
          hp: ENEMIES[id].maxHp,
          mp: 0,
          maxMp: 0,
        },
        'enemy',
      ),
    ),
    [16, 15, 17, 14],
  )

  // ---- Battle state -----------------------------------------------------
  let time = 0
  let phase = 'intro' // intro, menu, move, target, busy, victory, defeat
  let phaseT = 0
  let order = []
  let turn = -1
  let active = null
  let moved = false
  let menu = []
  let menuIdx = 0
  let chosen = null // action id while choosing a target
  let reach = [] // tiles the active unit can move to
  let rangeTiles = []
  const cursor = { x: 0, y: 0 }
  const floats = []
  const shots = []
  const timers = []
  let log = 'Battle!'
  let introSaid = false
  const dialog = createDialog(game)

  const after = (t, fn) => timers.push({ t, fn })
  const float = (u, str, colour) =>
    floats.push({ x: u.px + TILE / 2, y: u.py, text: str, colour, t: 0 })
  const setPhase = (p) => {
    phase = p
    phaseT = 0
  }

  // ---- Rules ------------------------------------------------------------
  function reachable(u) {
    const start = { x: u.x, y: u.y, path: [] }
    const seen = new Map([[key(u.x, u.y), start]])
    let frontier = [start]
    for (let step = 0; step < u.move; step++) {
      const next = []
      for (const node of frontier) {
        for (const [dx, dy] of DIRS) {
          const x = node.x + dx
          const y = node.y + dy
          if (seen.has(key(x, y)) || solidAt(x, y)) continue
          const other = unitAt(x, y)
          if (other && other.team !== u.team) continue // enemies block the way
          const n = { x, y, path: [...node.path, { x, y }] }
          seen.set(key(x, y), n)
          next.push(n)
        }
      }
      frontier = next
    }
    // You can walk through friends, but not stop on them
    return [...seen.values()].filter(
      (n) => !unitAt(n.x, n.y) || unitAt(n.x, n.y) === u,
    )
  }

  function inRange(a, from, to) {
    const d = dist(from, to)
    return d >= a.range[0] && d <= a.range[1]
  }

  // Who the action could hit if the unit stood at (fx, fy)
  function targetsFor(u, a, fx, fy) {
    return units.filter((t) => {
      if (!t.alive) return false
      if (a.kind === 'heal' ? t.team !== u.team : t.team === u.team)
        return false
      if (a.item && t.hp >= t.maxHp) return false // don't waste herbs
      const pos = t === u ? { x: fx, y: fy } : t
      return inRange(a, { x: fx, y: fy }, pos)
    })
  }

  function usable(u, id) {
    const a = ACTIONS[id]
    if (a.item && !st.bag[a.item]) return 'None left in the bag'
    if (a.mp && u.mp < a.mp) return 'Not enough MP'
    if (u.cd[id] > 0)
      return `Recovering: ${u.cd[id]} turn${u.cd[id] > 1 ? 's' : ''}`
    return ''
  }

  const estimate = (u, a, t) =>
    Math.max(1, u[a.stat] + a.power - t.def - coverAt(t.x, t.y))
  const healAmount = (u, a) => a.power + Math.floor(u.mag / 2)

  function rangeLabel(a) {
    const [lo, hi] = a.range
    if (hi === 1 && lo === 1) return 'adjacent'
    return lo === hi ? `range ${hi}` : `range ${lo === 0 ? 'self' : lo}–${hi}`
  }

  // ---- Movement and effects ---------------------------------------------
  function moveAlong(u, path, done) {
    if (!path.length) return done()
    u.path = [...path]
    u.onArrive = done
  }

  function knockBack(from, t) {
    const dx = Math.sign(t.x - from.x)
    const dy = Math.sign(t.y - from.y)
    const nx = t.x + dx
    const ny = t.y + dy
    if (solidAt(nx, ny) || unitAt(nx, ny)) {
      float(t, 'Braced', DIM)
      return
    }
    moveAlong(t, [{ x: nx, y: ny }], () => {})
  }

  function perform(u, id, t, done) {
    const a = ACTIONS[id]
    if (t.x !== u.x) u.flip = t.x < u.x
    if (a.mp) u.mp -= a.mp
    if (a.cooldown) u.cd[id] = a.cooldown + 1

    if (a.range[1] === 1) {
      u.lunge = { dx: Math.sign(t.x - u.x), dy: Math.sign(t.y - u.y), t: 0 }
    } else if (t !== u) {
      shots.push({
        from: { x: u.px + 16, y: u.py + 14 },
        to: { x: t.px + 16, y: t.py + 14 },
        colour: ELEMENT_COLOURS[a.element] || '#e8d9a0',
        t: 0,
      })
    }

    after(0.2, () => {
      if (a.kind === 'heal') {
        const before = t.hp
        const amount = a.item ? herbHeal(t.maxHp) : healAmount(u, a)
        t.hp = Math.min(t.maxHp, t.hp + amount)
        float(t, `+${t.hp - before}`, '#7ee08a')
        if (a.item) {
          removeItem(st, a.item)
          log = `${u.name} uses a healing herb. ${t.name} recovers ${t.hp - before} HP.`
        } else {
          log = `${u.name} casts ${a.name}. ${t.name} recovers ${t.hp - before} HP.`
        }
      } else {
        const dmg = Math.max(
          1,
          estimate(u, a, t) + Math.floor(Math.random() * 3) - 1,
        )
        t.hp = Math.max(0, t.hp - dmg)
        t.flash = 0.3
        float(t, `-${dmg}`, '#ff6b5a')
        log = `${u.name} uses ${a.name}: ${dmg} damage to ${t.name}.`
        if (t.hp <= 0) {
          t.alive = false
          log += ` ${t.name} falls!`
          after(0.15, () =>
            float(t, t.team === 'party' ? 'Down!' : 'Defeated', GOLD),
          )
        } else {
          if (a.root) {
            t.rooted = a.root
            after(0.15, () => float(t, 'Rooted', '#b08a4a'))
          }
          if (a.knockback) knockBack(u, t)
        }
      }
      done()
    })
  }

  // ---- Turns ------------------------------------------------------------
  function startRound() {
    order = units
      .filter((u) => u.alive)
      .sort((a, b) => b.spd - a.spd || (a.team === 'party' ? -1 : 1))
    turn = -1
    nextTurn()
  }

  function checkEnd() {
    if (!units.some((u) => u.team === 'enemy' && u.alive)) {
      setPhase('victory')
      log = 'Victory! The road is clear.'
      return true
    }
    if (!units.some((u) => u.team === 'party' && u.alive)) {
      setPhase('defeat')
      log = 'The party has fallen…'
      return true
    }
    return false
  }

  function nextTurn() {
    if (checkEnd()) return
    turn++
    if (turn >= order.length) return startRound()
    active = order[turn]
    if (!active.alive) return nextTurn()

    const u = active
    for (const id of Object.keys(u.cd)) if (u.cd[id] > 0) u.cd[id]--
    if (u.maxMp) u.mp = Math.min(u.maxMp, u.mp + 1)
    u.stuck = u.rooted > 0
    if (u.rooted > 0) u.rooted--
    moved = false
    cursor.x = u.x
    cursor.y = u.y

    if (u.team === 'enemy' || auto) {
      setPhase('busy')
      log = `${u.name}’s turn.`
      after(0.35, () => think(u))
    } else {
      log = u.stuck ? `${u.name} is held fast by roots.` : `${u.name}’s turn.`
      openMenu()
    }
  }

  // ---- The player's choices ---------------------------------------------
  function openMenu() {
    const u = active
    menu = [
      {
        kind: 'move',
        label: 'Move',
        enabled: !moved && !u.stuck,
        note: u.stuck
          ? 'Held fast by roots this turn.'
          : moved
            ? 'Already moved this turn.'
            : `Walk up to ${u.move} tiles. You can still act afterwards.`,
      },
    ]
    for (const id of u.actions) {
      const a = ACTIONS[id]
      const why = usable(u, id)
      const any = targetsFor(u, a, u.x, u.y).length > 0
      const cost = a.mp ? `${a.mp} MP · ` : ''
      const power =
        a.kind === 'heal'
          ? `heals ${healAmount(u, a)}`
          : `power ${u[a.stat] + a.power}`
      menu.push({
        kind: 'act',
        id,
        label: a.name,
        enabled: !why && any,
        note:
          why ||
          (any
            ? `${cost}${rangeLabel(a)} · ${power}. ${a.desc || ''}`
            : 'No target in range.'),
      })
    }
    // Herbs from the shared bag, if there are any
    if (st.bag.herb) {
      const a = ACTIONS.herb
      const any = targetsFor(u, a, u.x, u.y).length > 0
      menu.push({
        kind: 'act',
        id: 'herb',
        label: `Healing herb ×${st.bag.herb}`,
        enabled: any,
        note: any
          ? `${rangeLabel(a)} · heals half of max HP. ${a.desc}`
          : 'Nobody in reach is hurt.',
      })
    }
    menu.push({
      kind: 'wait',
      label: moved ? 'End turn' : 'Wait',
      enabled: true,
      note: 'End this turn.',
    })
    if (!menu[menuIdx]?.enabled) menuIdx = menu.findIndex((m) => m.enabled)
    setPhase('menu')
  }

  function choose(item) {
    const u = active
    if (!item.enabled) return
    if (item.kind === 'move') {
      reach = reachable(u)
      cursor.x = u.x
      cursor.y = u.y
      setPhase('move')
    } else if (item.kind === 'act') {
      chosen = item.id
      const a = ACTIONS[chosen]
      rangeTiles = []
      for (let y = 0; y < GH; y++)
        for (let x = 0; x < GW; x++)
          if (inRange(a, u, { x, y })) rangeTiles.push({ x, y })
      const first = targetsFor(u, a, u.x, u.y)[0]
      cursor.x = first.x
      cursor.y = first.y
      setPhase('target')
    } else {
      log = `${u.name} waits.`
      setPhase('busy')
      after(0.2, nextTurn)
    }
  }

  function confirmMove() {
    const u = active
    const node = reach.find((n) => n.x === cursor.x && n.y === cursor.y)
    if (!node) return
    if (!node.path.length) return openMenu()
    setPhase('busy')
    moveAlong(u, node.path, () => {
      moved = true
      openMenu()
    })
  }

  function confirmTarget() {
    const u = active
    const a = ACTIONS[chosen]
    const t = targetsFor(u, a, u.x, u.y).find(
      (v) => v.x === cursor.x && v.y === cursor.y,
    )
    if (!t) return
    setPhase('busy')
    perform(u, chosen, t, () => after(0.55, nextTurn))
  }

  // ---- Enemy tactics (also used for ?auto) --------------------------------
  // Distance from every tile to the nearest foe, walking round obstacles
  function distanceField(foes) {
    const field = new Map()
    let frontier = foes.map((f) => ({ x: f.x, y: f.y }))
    for (const f of frontier) field.set(key(f.x, f.y), 0)
    let d = 0
    while (frontier.length) {
      d++
      const next = []
      for (const n of frontier) {
        for (const [dx, dy] of DIRS) {
          const x = n.x + dx
          const y = n.y + dy
          if (solidAt(x, y) || field.has(key(x, y))) continue
          field.set(key(x, y), d)
          next.push({ x, y })
        }
      }
      frontier = next
    }
    return field
  }

  function think(u) {
    const foes = units.filter((o) => o.alive && o.team !== u.team)
    const spots = u.stuck ? [{ x: u.x, y: u.y, path: [] }] : reachable(u)
    let best = null

    for (const s of spots) {
      for (const id of u.actions) {
        if (usable(u, id)) continue
        const a = ACTIONS[id]
        for (const t of targetsFor(u, a, s.x, s.y)) {
          let score
          if (a.kind === 'heal') {
            const missing = t.maxHp - t.hp
            if (missing < 6) continue
            score =
              Math.min(missing, healAmount(u, a)) +
              (t.hp / t.maxHp < 0.4 ? 14 : 0)
          } else {
            const dmg = estimate(u, a, t)
            score = dmg + (dmg >= t.hp ? 20 : 0) + (1 - t.hp / t.maxHp) * 4
            if (u.ai === 'hunter') score += (1 - t.hp / t.maxHp) * 6
            if (a.mp) score -= 1
            if (a.root && t.rooted) score -= 6
          }
          if (u.ai === 'ranged') score += dist(s, t) * 1.5
          score -= s.path.length * 0.05
          if (!best || score > best.score) best = { score, s, id, t }
        }
      }
    }

    if (best) {
      moveAlong(u, best.s.path, () =>
        after(0.2, () =>
          perform(u, best.id, best.t, () => after(0.5, nextTurn)),
        ),
      )
      return
    }

    // Nothing in reach: close the distance, going round trees and rocks
    const field = distanceField(foes)
    let goal = spots[0]
    let goalScore = Infinity
    for (const s of spots) {
      const score = (field.get(key(s.x, s.y)) ?? 99) + s.path.length * 0.01
      if (score < goalScore) {
        goalScore = score
        goal = s
      }
    }
    log = `${u.name} advances.`
    moveAlong(u, goal.path, () => after(0.25, nextTurn))
  }

  // ---- Leaving the battle -----------------------------------------------
  function finish() {
    // Losing reloads the last save (every map change and battle won saves)
    if (phase === 'defeat') {
      const saved = loadGame()
      if (!saved) {
        game.state = newGame()
        return game.scenes.set(exploreScene, { intro: true })
      }
      game.state = { picked: {}, bag: {}, flags: {}, ...saved }
      return game.scenes.set(exploreScene, {
        toast: 'Your last save has been loaded.',
      })
    }
    for (const u of units.filter((v) => v.team === 'party')) {
      const rec = st.party.find((p) => p.id === u.id)
      rec.hp = u.alive
        ? Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.3))
        : Math.round(u.maxHp * 0.25)
      rec.mp = Math.min(u.maxMp, u.mp + 3)
    }
    // Scripted encounters happen once; random ones can come again
    if (!encounter.random) st.cleared[encounter.id] = true
    const saved = saveGame(st)
    game.scenes.set(exploreScene, {
      toast: saved ? 'Victory! (Saved)' : 'Victory!',
    })
  }

  // ---- Mouse helpers ----------------------------------------------------
  // Rows close up a little when the menu is long
  const menuBox = (i) => {
    const step = menu.length > 4 ? 11 : 13
    const top = menu.length > 4 ? 5 : 10
    return { x: 214, y: PANEL_Y + top + i * step, w: 200, h: step }
  }
  function mouseTile() {
    const m = input.mouse
    const x = Math.floor((m.x - GX) / TILE)
    const y = Math.floor((m.y - GY) / TILE)
    return inGrid(x, y) ? { x, y } : null
  }

  // ---- Update -------------------------------------------------------------
  function animate(dt) {
    for (let i = timers.length - 1; i >= 0; i--) {
      timers[i].t -= dt
      if (timers[i].t <= 0) {
        const fn = timers[i].fn
        timers.splice(i, 1)
        fn()
      }
    }
    for (const u of units) {
      if (u.path?.length) {
        const next = u.path[0]
        const target = screen(next.x, next.y)
        if (next.x !== u.x) u.flip = next.x < u.x
        const speed = 260 * dt
        u.px += clamp(target.x - u.px, -speed, speed)
        u.py += clamp(target.y - u.py, -speed, speed)
        if (u.px === target.x && u.py === target.y) {
          u.x = next.x
          u.y = next.y
          u.path.shift()
          if (!u.path.length) {
            u.path = null
            const done = u.onArrive
            u.onArrive = null
            done?.()
          }
        }
      }
      if (u.lunge && (u.lunge.t += dt) > 0.3) u.lunge = null
      if (u.flash > 0) u.flash -= dt
      if (!u.alive && u.team === 'enemy') u.fade = Math.max(0, u.fade - dt * 2)
    }
    for (let i = floats.length - 1; i >= 0; i--)
      if ((floats[i].t += dt) > 1.1) floats.splice(i, 1)
    for (let i = shots.length - 1; i >= 0; i--)
      if ((shots[i].t += dt) > 0.22) shots.splice(i, 1)
  }

  function moveCursor(dir) {
    if (!dir) return
    cursor.x = clamp(cursor.x + dir[0], 0, GW - 1)
    cursor.y = clamp(cursor.y + dir[1], 0, GH - 1)
  }

  return {
    update(dt) {
      time += dt
      phaseT += dt
      animate(dt)
      const m = input.mouse
      const tile = mouseTile()

      if (dialog.active) return dialog.update(dt)
      if (phase === 'intro') {
        // The encounter's own lines play once the "Battle!" banner has shown
        if (phaseT > 1.3 && !introSaid) {
          introSaid = true
          if (encounter.intro?.length) dialog.show(encounter.intro, startRound)
          else startRound()
        }
      } else if (phase === 'menu') {
        const dir = repeat(dt)
        if (dir && dir[1])
          menuIdx = (menuIdx + dir[1] + menu.length) % menu.length
        if (m.moved || m.clicked) {
          menu.forEach((item, i) => {
            const b = menuBox(i)
            if (
              m.x >= b.x &&
              m.x <= b.x + b.w &&
              m.y >= b.y &&
              m.y < b.y + b.h
            ) {
              menuIdx = i
              if (m.clicked) choose(item)
            }
          })
        }
        if (tile && m.moved) Object.assign(cursor, tile)
        if (input.confirm()) choose(menu[menuIdx])
      } else if (phase === 'move' || phase === 'target') {
        moveCursor(repeat(dt))
        if (tile && (m.moved || m.clicked)) Object.assign(cursor, tile)
        if (input.cancel()) openMenu()
        else if (input.confirm() || (m.clicked && tile)) {
          if (phase === 'move') confirmMove()
          else confirmTarget()
        }
      } else if (phase === 'victory' || phase === 'defeat') {
        if (phaseT > 1 && (input.confirm() || m.clicked)) finish()
      }
    },

    draw(ctx) {
      ctx.fillStyle = '#0d0b09'
      ctx.fillRect(0, 0, W, H)

      // The field
      for (let y = 0; y < GH; y++) {
        for (let x = 0; x < GW; x++) {
          const s = screen(x, y)
          game.tiles.draw(ctx, terrainAt(x, y), ox + x, oy + y, s.x, s.y, time)
        }
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.16)'
      ctx.lineWidth = 1
      for (let y = 0; y < GH; y++)
        for (let x = 0; x < GW; x++) {
          const s = screen(x, y)
          ctx.strokeRect(s.x + 0.5, s.y + 0.5, TILE - 1, TILE - 1)
        }

      // Highlights
      const fillTile = (x, y, colour) => {
        const s = screen(x, y)
        ctx.fillStyle = colour
        ctx.fillRect(s.x + 1, s.y + 1, TILE - 2, TILE - 2)
      }
      if (phase === 'move')
        for (const n of reach) fillTile(n.x, n.y, 'rgba(70,130,255,0.38)')
      // Preview the reach of whichever action is highlighted in the menu
      if (phase === 'menu' && menu[menuIdx]?.kind === 'act') {
        const a = ACTIONS[menu[menuIdx].id]
        const colour =
          a.kind === 'heal' ? 'rgba(90,220,120,0.16)' : 'rgba(255,90,70,0.16)'
        for (let y = 0; y < GH; y++)
          for (let x = 0; x < GW; x++)
            if (inRange(a, active, { x, y })) fillTile(x, y, colour)
      }
      if (phase === 'target') {
        const a = ACTIONS[chosen]
        const heal = a.kind === 'heal'
        for (const t of rangeTiles)
          fillTile(
            t.x,
            t.y,
            heal ? 'rgba(90,220,120,0.2)' : 'rgba(255,90,70,0.2)',
          )
        for (const t of targetsFor(active, a, active.x, active.y))
          fillTile(
            t.x,
            t.y,
            heal ? 'rgba(90,220,120,0.45)' : 'rgba(255,90,70,0.45)',
          )
      }
      if (active && active.alive && phase !== 'victory' && phase !== 'defeat') {
        const s = screen(active.x, active.y)
        ctx.strokeStyle = `rgba(232,192,98,${0.5 + Math.sin(time * 6) * 0.3})`
        ctx.lineWidth = 2
        ctx.strokeRect(s.x + 2, s.y + 2, TILE - 4, TILE - 4)
      }

      // Fighters, back to front
      for (const u of [...units].sort((a, b) => a.py - b.py)) {
        if (u.fade <= 0) continue
        let x = u.px
        let y = u.py
        if (u.lunge) {
          const k = Math.sin((u.lunge.t / 0.3) * Math.PI) * 8
          x += u.lunge.dx * k
          y += u.lunge.dy * k
        }
        const bob =
          u === active && u.alive ? Math.round(Math.sin(time * 5) * 1.5) : 0
        ctx.globalAlpha = u.alive ? 1 : u.team === 'party' ? 0.35 : u.fade
        ctx.fillStyle =
          u.team === 'party' ? 'rgba(79,163,255,0.45)' : 'rgba(255,90,74,0.45)'
        ctx.beginPath()
        ctx.ellipse(x + 16, y + 29, 11, 4, 0, 0, Math.PI * 2)
        ctx.fill()
        const hidden = u.flash > 0 && Math.floor(u.flash * 20) % 2
        if (!hidden)
          game.sprites.draw(ctx, u.sprite, x, y - 2 + bob, { flip: u.flip })
        if (u.rooted > 0 && u.alive) {
          ctx.fillStyle = '#8a6a32'
          for (const rx of [6, 12, 20, 25]) ctx.fillRect(x + rx, y + 24, 2, 6)
        }
        ctx.globalAlpha = 1
        if (u.alive)
          bar(
            ctx,
            x + 4,
            y - 4,
            24,
            4,
            u.hp / u.maxHp,
            u.team === 'party' ? '#6fc26a' : '#e2574c',
          )
      }

      // Spells and arrows in flight
      for (const s of shots) {
        const k = Math.min(1, s.t / 0.22)
        const x = s.from.x + (s.to.x - s.from.x) * k
        const y = s.from.y + (s.to.y - s.from.y) * k
        ctx.fillStyle = s.colour
        ctx.beginPath()
        ctx.arc(x, y, 4, 0, Math.PI * 2)
        ctx.fill()
      }

      // Cursor
      if (['menu', 'move', 'target'].includes(phase)) {
        const s = screen(cursor.x, cursor.y)
        ctx.strokeStyle = GOLD
        ctx.lineWidth = 2
        const c = 8
        for (const [cx, cy, sx, sy] of [
          [s.x, s.y, 1, 1],
          [s.x + TILE, s.y, -1, 1],
          [s.x, s.y + TILE, 1, -1],
          [s.x + TILE, s.y + TILE, -1, -1],
        ]) {
          ctx.beginPath()
          ctx.moveTo(cx + sx * c, cy)
          ctx.lineTo(cx, cy)
          ctx.lineTo(cx, cy + sy * c)
          ctx.stroke()
        }
      }

      for (const f of floats) {
        ctx.globalAlpha = Math.min(1, 2.2 - f.t * 2)
        text(ctx, f.text, f.x, f.y - 4 - f.t * 22, {
          size: 11,
          weight: 'bold',
          align: 'center',
          color: f.colour,
        })
        ctx.globalAlpha = 1
      }

      // Message strip along the top of the field
      ctx.fillStyle = 'rgba(10,8,6,0.7)'
      ctx.fillRect(GX, GY, GW * TILE, 16)
      text(ctx, log, GX + 6, GY + 3, { size: 10 })

      drawTurnOrder(ctx)
      drawPanel(ctx)
      dialog.draw(ctx)

      if (phase === 'intro' || phase === 'victory' || phase === 'defeat') {
        const title =
          phase === 'intro'
            ? 'Battle!'
            : phase === 'victory'
              ? 'Victory!'
              : 'Defeated'
        ctx.fillStyle = 'rgba(0,0,0,0.45)'
        ctx.fillRect(GX, 110, GW * TILE, 64)
        text(ctx, title, GX + (GW * TILE) / 2, 120, {
          size: 30,
          align: 'center',
          weight: 'bold',
          font: 'Georgia, serif',
          color: phase === 'defeat' ? '#e2574c' : GOLD,
        })
        if (phase !== 'intro' && phaseT > 1) {
          const prompt =
            phase === 'defeat'
              ? 'Press Enter to load your last save'
              : 'Press Enter'
          text(ctx, prompt, GX + (GW * TILE) / 2, 156, {
            size: 10,
            align: 'center',
            color: DIM,
          })
        }
      }
    },
  }

  // ---- Side column and bottom panel ---------------------------------------
  function drawTurnOrder(ctx) {
    ctx.fillStyle = '#17120d'
    ctx.fillRect(0, 0, GX, PANEL_Y)
    text(ctx, 'TURN', GX / 2, 6, {
      size: 10,
      align: 'center',
      color: GOLD,
      weight: 'bold',
    })
    const upcoming = order.slice(Math.max(0, turn)).filter((u) => u.alive)
    const nextRound = units
      .filter((u) => u.alive)
      .sort((a, b) => b.spd - a.spd || (a.team === 'party' ? -1 : 1))
    const list = [...upcoming, null, ...nextRound].slice(0, 9)
    let y = 22
    for (const u of list) {
      if (!u) {
        ctx.fillStyle = '#5e5547'
        ctx.fillRect(8, y + 3, GX - 16, 1)
        y += 8
        continue
      }
      if (u === active && upcoming[0] === u) {
        ctx.fillStyle = 'rgba(232,192,98,0.2)'
        ctx.fillRect(2, y - 1, GX - 4, 28)
      }
      game.sprites.draw(ctx, u.sprite, 4, y, {
        scale: 1,
        flip: u.team === 'enemy',
      })
      text(ctx, (u.short || u.name).slice(0, 7), 22, y + 2, {
        size: 9,
        color: u.team === 'party' ? INK : '#f0a090',
      })
      bar(
        ctx,
        22,
        y + 14,
        36,
        3,
        u.hp / u.maxHp,
        u.team === 'party' ? '#6fc26a' : '#e2574c',
      )
      y += 30
    }
  }

  function drawPanel(ctx) {
    panel(ctx, 0, PANEL_Y, W, H - PANEL_Y)
    const u = active
    if (u) {
      game.sprites.draw(ctx, u.sprite, 12, PANEL_Y + 18, {
        flip: u.team === 'enemy',
      })
      text(ctx, u.name, 52, PANEL_Y + 10, {
        size: 11,
        weight: 'bold',
        color: u.team === 'party' ? GOLD : '#f0a090',
      })
      const sub =
        u.team === 'party'
          ? [u.role, u.element].filter(Boolean).join(' · ')
          : 'Enemy'
      text(ctx, sub, 52, PANEL_Y + 24, { size: 9, color: DIM })
      text(ctx, `HP ${u.hp}/${u.maxHp}`, 52, PANEL_Y + 37, { size: 9 })
      bar(ctx, 116, PANEL_Y + 39, 80, 6, u.hp / u.maxHp, '#6fc26a')
      if (u.maxMp) {
        text(ctx, `MP ${u.mp}/${u.maxMp}`, 52, PANEL_Y + 50, { size: 9 })
        bar(ctx, 116, PANEL_Y + 52, 80, 6, u.mp / u.maxMp, '#5f9fff')
      }
    }

    if (phase === 'menu') {
      menu.forEach((item, i) => {
        const b = menuBox(i)
        const on = i === menuIdx
        if (on) {
          ctx.fillStyle = 'rgba(232,192,98,0.15)'
          ctx.fillRect(b.x, b.y, b.w, b.h)
        }
        text(ctx, (on ? '▶ ' : '  ') + item.label, b.x + 4, b.y + 1, {
          size: 10,
          color: !item.enabled ? '#6b6153' : on ? GOLD : INK,
        })
      })
      const note = menu[menuIdx]?.note || ''
      wrapText(ctx, note, 196, 9)
        .slice(0, 4)
        .forEach((l, i) =>
          text(ctx, l, 428, PANEL_Y + 12 + i * 12, { size: 9, color: DIM }),
        )
      return
    }

    let hint = ''
    if (phase === 'move')
      hint =
        'Choose a blue tile to move to. Enter or click to confirm, Esc to go back.'
    else if (phase === 'target')
      hint = `${ACTIONS[chosen].name}: choose a highlighted target. Esc to go back.`
    else if (phase === 'busy' && u) hint = `${u.name} is acting…`
    wrapText(ctx, hint, 200, 10).forEach((l, i) =>
      text(ctx, l, 214, PANEL_Y + 12 + i * 13, { size: 10 }),
    )

    // What's under the cursor
    if (phase === 'move' || phase === 'target') {
      const t = terrainAt(cursor.x, cursor.y)
      const cover = coverAt(cursor.x, cursor.y)
      text(
        ctx,
        TERRAIN[t].name + (cover ? ` · cover −${cover}` : ''),
        428,
        PANEL_Y + 12,
        { size: 9, color: DIM },
      )
      const v = unitAt(cursor.x, cursor.y)
      if (v) {
        text(ctx, v.name, 428, PANEL_Y + 26, {
          size: 10,
          color: v.team === 'party' ? GOLD : '#f0a090',
        })
        text(ctx, `HP ${v.hp}/${v.maxHp} · DEF ${v.def}`, 428, PANEL_Y + 40, {
          size: 9,
        })
        if (
          phase === 'target' &&
          v.team !== active.team &&
          ACTIONS[chosen].kind !== 'heal'
        ) {
          text(
            ctx,
            `About ${estimate(active, ACTIONS[chosen], v)} damage`,
            428,
            PANEL_Y + 52,
            { size: 9, color: GOLD },
          )
        }
      }
    }
  }
}
