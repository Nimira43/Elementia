import { TILE } from '../engine/tiles.js'
import { follow, drawMap, drawRoofs } from '../engine/camera.js'
import { ICON_TILES } from '../engine/icons.js'
import { createRepeater as createKeyRepeater } from '../engine/input.js'
import { createDialog, text, panel, bar, GOLD, DIM } from '../engine/ui.js'
import { saveGame } from '../engine/save.js'
import { MAPS, getMap } from '../data/maps.js'
import { PARTY } from '../data/party.js'
import {
  partyMembers,
  addItem,
  removeItem,
  bagWeight,
  carryLimit,
  herbHeal,
} from '../state.js'
import { ITEMS } from '../data/items.js'
import { CONFIG } from '../config.js'
import { STORY } from '../data/story.js'
import { createScript } from '../engine/script.js'
import { createActors, findPath } from '../engine/actors.js'
import { battleScene } from './battle.js'
import { titleScene } from './title.js'
import { drawWorldMap, DANGER } from './worldmap.js'

const SPEED = 6.5 // tiles per second
// The world map is drawn at half size so you can see more of it; towns are
// drawn full size, like battles
const ZOOM = { world: 0.5, town: 1 }
const INCOMING_TIME = 1.6 // seconds the "Battle incoming" warning shows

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

// Darkness for night (blue) and evening (warm), with light round the party
const tintLayer = document.createElement('canvas')
function drawTint(ctx, kind, x, y) {
  const w = 640
  const h = 360
  if (tintLayer.width !== w) {
    tintLayer.width = w
    tintLayer.height = h
  }
  const t = tintLayer.getContext('2d')
  t.globalCompositeOperation = 'source-over'
  t.clearRect(0, 0, w, h)
  t.fillStyle = kind === 'night' ? 'rgba(6,10,34,0.62)' : 'rgba(40,18,4,0.32)'
  t.fillRect(0, 0, w, h)
  t.globalCompositeOperation = 'destination-out'
  const r = kind === 'night' ? 120 : 200
  const g = t.createRadialGradient(x, y, 10, x, y, r)
  g.addColorStop(0, 'rgba(0,0,0,0.85)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  t.fillStyle = g
  t.fillRect(0, 0, w, h)
  ctx.drawImage(tintLayer, 0, 0)
}

export function exploreScene(game, params = {}) {
  const { W, H, input } = game
  const st = game.state
  st.picked ||= {}
  st.bag ||= {}
  st.flags ||= {}
  const map = getMap(st.map)
  const zoom = ZOOM[map.kind] ?? 0.5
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
  let bag = null // the Bag screen: { sel, who, note } (who = choosing a person)
  let stepsSinceBattle = 0
  // The district and building the party is in, for the name captions
  let district = map.areaAt(st.x, st.y, 'district')
  let place = map.areaAt(st.x, st.y, 'place')
  let caption = null // { title, sub, t }
  // The region of the world map the party is in, and the map screen (M)
  let region = map.regionAt(st.x, st.y)
  let atlas = false
  if (region && !params.intro)
    caption = { title: region.name, sub: DANGER[region.danger], t: 0 }
  const roofAlpha = new Map() // roof group → how solid it is right now
  const facing = new Map(map.npcs.map((p) => [p.id, !!p.flip]))

  // ---- Story scenes ----------------------------------------------------------
  const actors = createActors(map)
  let heroPath = [] // steps a scene is walking the hero along
  const queuedSteps = [] // directions tapped while still moving (up to two)
  let particles = [] // drops of water
  let bursts = [] // water crashing down on someone: { x, y, t }
  const world = {
    dialog,
    walk(id, [x, y], speed) {
      if (id === 'hero') {
        heroPath = findPath(map, { x: hero.x, y: hero.y }, { x, y })
        return () => !heroPath.length && moveT >= 1
      }
      actors.walkTo(id, x, y, speed)
      return () => !actors.busy(id)
    },
    fadeTo(dir) {
      if (dir === 'out') {
        fade = { t: fade.t, dir: 1, then: null }
        return () => fade.t >= 1
      }
      fade = { t: 1, dir: -1, then: null }
      return () => fade.t <= 0
    },
    splash(ids) {
      for (const id of ids) {
        const a = actors.get(id)
        if (!a) continue
        a.wet = 8
        bursts.push({ x: a.x * TILE, y: a.y * TILE, t: 0 })
        for (let i = 0; i < 40; i++) {
          const ang = Math.random() * Math.PI * 2
          const sp = 40 + Math.random() * 110
          particles.push({
            x: a.x * TILE + 16,
            y: a.y * TILE + 4,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp - 90,
            life: 0.6 + Math.random() * 0.5,
            delay: 0.22, // the drops fly once the water lands
          })
        }
      }
      splashFlash = 1
      let t = 0
      return (dt) => (t += dt) > 1.1
    },
    spawn(id, step) {
      // 'hero' means a free tile next to the hero (behind, if there is room)
      const at = step.at === 'hero' ? besideHero() : step.at
      actors.spawn(id, step.sprite, at[0], at[1], { follow: step.follow })
    },
    remove: (id) => actors.remove(id),
    place(id, [x, y], flip) {
      if (id === 'hero') {
        hero.x = hero.from.x = st.x = x
        hero.y = hero.from.y = st.y = y
        moveT = 1
        if (flip !== undefined) hero.flip = flip
        return
      }
      const a = actors.get(id)
      if (!a) return
      a.x = a.from.x = x
      a.y = a.from.y = y
      a.moveT = 1
      a.path = []
      if (flip !== undefined) a.flip = flip
    },
    face(id, left) {
      if (id === 'hero') hero.flip = left
      else if (actors.get(id)) actors.get(id).flip = left
    },
    setFallen(id, on) {
      if (actors.get(id)) actors.get(id).fallen = on
    },
    setFollow(id, on) {
      if (actors.get(id)) actors.get(id).follow = on
    },
    setTint: (t) => (st.tint = t),
    setFlag: (f) => (st.flags[f] = true),
    join(id) {
      if (st.party.some((p) => p.id === id)) return
      st.party.push({ id, hp: PARTY[id].maxHp, mp: PARTY[id].maxMp })
    },
    toast: (msg) => say(msg, 3.5),
    caption: (title, sub) => (caption = { title, sub, t: 0 }),
    save: () => saveGame(st),
    // Scenes travel while the screen is already black, so no second fade
    travel(mapId, entrance) {
      const dest = MAPS[mapId]
      const at = dest.entrances?.find((e) => e.id === entrance) || dest.spawn
      st.map = mapId
      st.x = at.x
      st.y = at.y
      saveGame(st)
      game.scenes.set(exploreScene, {})
    },
  }
  function besideHero() {
    const back = hero.flip ? 1 : -1 // the side the hero has their back to
    for (const [dx, dy] of [
      [back, 0],
      [0, 1],
      [0, -1],
      [-back, 0],
    ]) {
      const x = hero.x + dx
      const y = hero.y + dy
      if (!map.solid(x, y)) return [x, y]
    }
    return [hero.x, hero.y]
  }
  const script = createScript(world)
  let splashFlash = 0

  function runScene(scene) {
    script.start(scene.steps, () => {
      if (!scene.repeat) st.flags[scene.id] = true
    })
  }
  function sceneFor(on, x, y) {
    return STORY.find(
      (s) =>
        s.map === map.id &&
        s.on === on &&
        (!s.area || inRect(x, y, s.area)) &&
        (!s.when || s.when(st.flags)),
    )
  }
  const opening = sceneFor('enter')
  if (opening) runScene(opening)

  function say(msg, t = 2.5) {
    toast = { text: msg, t }
  }

  // ---- Moving between maps --------------------------------------------------
  // Fades out, moves the party, saves, and opens the new map
  function travel(mapId, x, y, toast) {
    if (!MAPS[mapId]) {
      say('That place hasn’t been built yet.')
      return false
    }
    fade = {
      t: 0,
      dir: 1,
      then() {
        st.map = mapId
        st.x = x
        st.y = y
        saveGame(st) // autosave whenever the party changes map
        game.scenes.set(exploreScene, { toast })
      },
    }
    return true
  }

  const townAt = (x, y) =>
    map.towns.find(
      (t) =>
        x >= t.x && y >= t.y && x < t.x + ICON_TILES && y < t.y + ICON_TILES,
    )

  function enterTown(town) {
    const dest = MAPS[town.map]
    if (!dest) return say(`${town.name} hasn’t been built yet.`)
    const at = dest.entrances?.find((e) => e.id === town.entry) || dest.spawn
    travel(town.map, at.x, at.y, dest.name)
  }

  // An exit on a town map: back to the world map beside the town's icon,
  // or to a named entrance on another map
  function useExit(exit) {
    const to = exit.to
    const dest = MAPS[to.map]
    if (!dest) return say('That place hasn’t been built yet.')
    let at = dest.spawn
    if (to.town) {
      const t = dest.towns?.find((tt) => tt.id === to.town)
      if (t) at = t.exitAt
    } else if (to.at) {
      at = dest.entrances?.find((e) => e.id === to.at) || at
    }
    travel(to.map, at.x, at.y, dest.kind === 'town' ? dest.name : null)
  }

  function talkTo(person) {
    // People turn to face you
    facing.set(person.id, person.x > hero.x)
    const lines = person.lines?.length
      ? person.lines
      : [{ speaker: person.name, text: '…' }]
    dialog.show(lines)
  }

  function step(dx, dy) {
    if (dx) hero.flip = dx < 0
    const nx = hero.x + dx
    const ny = hero.y + dy
    const person = map.personAt(nx, ny)
    if (person) {
      talkTo(person)
      return false
    }
    if (map.solid(nx, ny)) return false
    hero.from = { x: hero.x, y: hero.y }
    hero.x = nx
    hero.y = ny
    moveT = 0
    actors.heroStepped(hero.from)
    return true
  }

  function pickUp(p) {
    if (!addItem(st, p.kind)) {
      say(`Too heavy — the bag is full (${bagWeight(st)} / ${carryLimit(st)}).`)
      return
    }
    st.picked[p.id] = true
    say(
      `Picked up a ${ITEMS[p.kind].name.toLowerCase()}. (${st.bag[p.kind]} in the bag)`,
    )
  }

  // A random battle, if they're switched on and the dice say so
  function rollRandomBattle() {
    const table = map.random
    if (!CONFIG.randomEncounters || !table) return false
    if (table.safe?.includes(map.at(hero.x, hero.y))) return false
    if (stepsSinceBattle < (table.minSteps ?? 8)) return false
    if (Math.random() >= table.chance) return false
    const group = table.groups[Math.floor(Math.random() * table.groups.length)]
    incoming = {
      t: 0,
      enc: {
        id: 'random',
        random: true,
        centre: { x: hero.x, y: hero.y },
        enemies: group,
        intro: [],
      },
    }
    return true
  }

  // A caption when the party walks into a new district, or through the door
  // of a named building (leaving a building doesn't repeat the district)
  function checkAreas() {
    const d = map.areaAt(hero.x, hero.y, 'district')
    const p = map.areaAt(hero.x, hero.y, 'place')
    // Compared by name, so one place drawn as two rectangles counts as one
    if (p && p.name !== place?.name)
      caption = { title: p.name, sub: d?.name, t: 0 }
    else if (d && d.name !== district?.name && !p)
      caption = { title: d.name, t: 0 }
    district = d
    place = p
    const rg = map.regionAt(hero.x, hero.y)
    if (rg && rg.name !== region?.name)
      caption = { title: rg.name, sub: DANGER[rg.danger], t: 0 }
    region = rg
  }

  function openAtlas() {
    if (map.kind !== 'world') return say('The map is for the open road.')
    atlas = true
  }

  function arrived() {
    st.x = hero.x
    st.y = hero.y
    checkAreas()
    const scene = sceneFor('area', hero.x, hero.y)
    if (scene) return runScene(scene)
    stepsSinceBattle++
    for (const p of map.pickups) {
      if (!st.picked[p.id] && p.x === hero.x && p.y === hero.y) pickUp(p)
    }
    for (const enc of map.encounters) {
      if (!st.cleared[enc.id] && inRect(hero.x, hero.y, enc.trigger)) {
        incoming = { t: 0, enc }
        return
      }
    }
    const town = townAt(hero.x, hero.y)
    if (town) return enterTown(town)
    for (const exit of map.exits) {
      if (inRect(hero.x, hero.y, exit)) {
        if (exit.to) return useExit(exit)
        dialog.show(exit.message, () => step(1, 0))
        return
      }
    }
    rollRandomBattle()
  }

  const MENU = [
    { label: 'Resume', go: () => (menu = null) },
    {
      label: 'Bag',
      go() {
        menu = null
        bag = { sel: 0, who: null, note: '' }
      },
    },
    {
      label: 'Map',
      go() {
        menu = null
        openAtlas()
      },
    },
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

  // ---- The Bag screen ------------------------------------------------------
  const bagItems = () => Object.keys(st.bag).filter((id) => st.bag[id] > 0)

  function updateBag(dt) {
    const dir = repeat(dt)
    const items = bagItems()
    if (bag.who === null) {
      if (dir && dir[1] && items.length)
        bag.sel = (bag.sel + dir[1] + items.length) % items.length
      if (input.cancel()) bag = null
      else if (input.confirm() && items.length) {
        bag.who = 0
        bag.note = 'Who should have it?'
      }
      return
    }
    const n = st.party.length
    if (dir && dir[1]) bag.who = (bag.who + dir[1] + n) % n
    if (input.cancel()) {
      bag.who = null
      bag.note = ''
    } else if (input.confirm()) {
      const id = items[bag.sel]
      const rec = st.party[bag.who]
      const max = PARTY[rec.id].maxHp
      if (rec.hp >= max) {
        bag.note = `${PARTY[rec.id].name} is already at full health.`
        return
      }
      const before = rec.hp
      rec.hp = Math.min(max, rec.hp + herbHeal(max))
      removeItem(st, id)
      bag.note = `${PARTY[rec.id].name} recovers ${rec.hp - before} HP.`
      if (!st.bag[id]) {
        bag.who = null
        bag.sel = 0
      }
    }
  }

  function drawBag(ctx) {
    const x = W / 2 - 170
    const y = 50
    panel(ctx, x, y, 340, 230)
    text(ctx, 'Bag', x + 14, y + 10, { size: 13, color: GOLD, weight: 'bold' })
    text(
      ctx,
      `Carrying ${bagWeight(st)} / ${carryLimit(st)}`,
      x + 326,
      y + 13,
      {
        size: 10,
        align: 'right',
        color: DIM,
      },
    )
    const items = bagItems()
    if (!items.length)
      text(ctx, 'The bag is empty.', x + 14, y + 40, { size: 10, color: DIM })
    items.forEach((id, i) => {
      const on = i === bag.sel
      const it = ITEMS[id]
      const yy = y + 38 + i * 16
      text(ctx, `${on ? '▶ ' : '  '}${it.name} ×${st.bag[id]}`, x + 14, yy, {
        size: 10,
        color: on ? GOLD : undefined,
      })
      const w = Math.round(it.weight * st.bag[id] * 100) / 100
      text(ctx, `${w}`, x + 326, yy, { size: 10, align: 'right', color: DIM })
    })
    if (items.length)
      text(ctx, ITEMS[items[bag.sel]].desc, x + 14, y + 120, {
        size: 9,
        color: DIM,
      })
    if (bag.who !== null) {
      partyMembers(st).forEach((m, i) => {
        const on = i === bag.who
        const yy = y + 142 + i * 16
        text(ctx, `${on ? '▶ ' : '  '}${m.name}`, x + 14, yy, {
          size: 10,
          color: on ? GOLD : undefined,
        })
        bar(ctx, x + 110, yy + 3, 120, 7, m.hp / m.maxHp, '#6fc26a')
        text(ctx, `${m.hp}/${m.maxHp}`, x + 240, yy, { size: 9, color: DIM })
      })
    }
    text(ctx, bag.note, x + 14, y + 196, { size: 9, color: GOLD })
    const help =
      bag.who === null ? 'Enter: use   Esc: close' : 'Enter: give   Esc: back'
    text(ctx, help, x + 14, y + 212, { size: 9, color: DIM })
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
      if (caption && (caption.t += dt) > 3.2) caption = null
      // Roofs fade out while the hero is underneath them
      const under = map.roofGroup(hero.x, hero.y)
      for (let g = 0; g < map.roofCount; g++) {
        const want = g === under ? 0 : 1
        const now = roofAlpha.get(g) ?? want
        const change = Math.min(Math.abs(want - now), dt * 5)
        roofAlpha.set(g, now + Math.sign(want - now) * change)
      }
      if (toast && (toast.t -= dt) <= 0) toast = null
      actors.update(dt)
      splashFlash = Math.max(0, splashFlash - dt * 3)
      for (const b of bursts) b.t += dt
      bursts = bursts.filter((b) => b.t < 0.8)
      for (const p of particles) {
        if (p.delay > 0) {
          p.delay -= dt
          continue
        }
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += 420 * dt
        p.life -= dt
      }
      particles = particles.filter((p) => p.life > 0)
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
      // While a scene plays, it is in charge: no walking, no menu
      if (script.running) {
        if (dialog.active) dialog.update(dt)
        if (moveT < 1) {
          moveT = Math.min(1, moveT + dt * SPEED)
          if (moveT >= 1) {
            st.x = hero.x
            st.y = hero.y
          }
        } else if (heroPath.length) {
          const next = heroPath.shift()
          if (next.x !== hero.x) hero.flip = next.x < hero.x
          hero.from = { x: hero.x, y: hero.y }
          hero.x = next.x
          hero.y = next.y
          moveT = 0
        }
        script.update(dt)
        return
      }
      if (dialog.active) return dialog.update(dt)
      if (menu) return updateMenu(dt)
      if (bag) return updateBag(dt)
      if (atlas) {
        if (input.pressed('m', 'M') || input.cancel() || input.confirm())
          atlas = false
        return
      }
      if (fade.dir > 0) return

      const tapped = () =>
        input.pressed('ArrowLeft', 'a')
          ? [-1, 0]
          : input.pressed('ArrowRight', 'd')
            ? [1, 0]
            : input.pressed('ArrowUp', 'w')
              ? [0, -1]
              : input.pressed('ArrowDown', 's')
                ? [0, 1]
                : null
      if (moveT < 1) {
        // Taps made mid-step are remembered and taken next
        const t = tapped()
        if (t && queuedSteps.length < 2) queuedSteps.push(t)
        moveT = Math.min(1, moveT + dt * SPEED)
        if (moveT < 1) return
        arrived()
        // Carry straight on into the next step, unless arriving started something
        if (incoming || dialog.active || script.running || fade.dir || menu)
          return
      }
      if (input.cancel()) {
        menu = { sel: 0 }
        return
      }
      if (input.pressed('m', 'M')) {
        openAtlas()
        return
      }
      // Held keys keep walking; a quick tap still takes one step
      const key = (...k) => input.down(...k)
      const fresh = tapped()
      if (fresh) queuedSteps.push(fresh)
      const tap = queuedSteps.shift()
      if (key('ArrowLeft', 'a')) step(-1, 0)
      else if (key('ArrowRight', 'd')) step(1, 0)
      else if (key('ArrowUp', 'w')) step(0, -1)
      else if (key('ArrowDown', 's')) step(0, 1)
      else if (tap) step(tap[0], tap[1])
    },

    draw(ctx) {
      // ---- The map, at this map's zoom -----------------------------------
      const VW = W / zoom
      const VH = H / zoom
      const px = (hero.from.x + (hero.x - hero.from.x) * moveT) * TILE
      const py = (hero.from.y + (hero.y - hero.from.y) * moveT) * TILE
      const cam = follow(map, px + TILE / 2, py + TILE / 2, VW, VH)
      if (incoming) {
        const shake = Math.max(0, 1 - incoming.t) * 6
        cam.x += Math.round((Math.random() - 0.5) * shake)
        cam.y += Math.round((Math.random() - 0.5) * shake)
      }

      ctx.save()
      ctx.scale(zoom, zoom)
      if (map.width * TILE < VW || map.height * TILE < VH) {
        ctx.fillStyle = '#0d0b09'
        ctx.fillRect(0, 0, VW, VH)
      }
      drawMap(ctx, game.tiles, map, cam, VW, VH, time)

      for (const t of map.towns) {
        game.icons.draw(
          ctx,
          t.icon || 'town',
          t.x * TILE - cam.x,
          t.y * TILE - cam.y,
        )
      }

      for (const p of map.props) {
        game.props.draw(ctx, p, p.x * TILE - cam.x, p.y * TILE - cam.y, time)
      }

      for (const [i, p] of map.pickups.entries()) {
        if (st.picked[p.id]) continue
        const x = p.x * TILE - cam.x
        const y = p.y * TILE - cam.y
        if (x > -TILE && y > -TILE && x < VW && y < VH)
          drawHerb(ctx, x, y, time, i)
      }

      // People and the hero, back to front so nearer ones overlap
      const walking = moveT < 1
      const bob = walking ? Math.abs(Math.sin(moveT * Math.PI)) * 3 : 0
      const figures = map.npcs.map((p) => ({
        sprite: p.sprite,
        x: p.x * TILE,
        y: p.y * TILE,
        flip: facing.get(p.id),
        bob: 0,
      }))
      figures.push(...actors.figures())
      figures.push({
        sprite: hero.sprite,
        x: px,
        y: py,
        flip: hero.flip,
        bob,
        hero: true,
      })
      // Back to front; the hero goes in front of anyone on the same row
      figures.sort((a, b) => a.y - b.y || (a.hero ? 1 : 0) - (b.hero ? 1 : 0))
      for (const f of figures) {
        const x = f.x - cam.x
        const y = f.y - cam.y
        if (x < -TILE || y < -TILE || x > VW || y > VH) continue
        ctx.fillStyle = 'rgba(0,0,0,0.3)'
        ctx.beginPath()
        ctx.ellipse(x + 16, y + 29, f.fallen ? 14 : 9, 3, 0, 0, Math.PI * 2)
        ctx.fill()
        if (f.fallen) {
          // Lying in the road
          ctx.save()
          ctx.translate(x + 16, y + 24)
          ctx.rotate(f.flip ? Math.PI / 2 : -Math.PI / 2)
          game.sprites.draw(ctx, f.sprite, -16, -24, { flip: f.flip })
          ctx.restore()
        } else {
          game.sprites.draw(ctx, f.sprite, x, y - f.bob, { flip: f.flip })
        }
        if (f.wet > 0) {
          // Dripping wet
          ctx.fillStyle = 'rgba(120,180,230,0.9)'
          for (let i = 0; i < 4; i++) {
            const dx = 8 + ((i * 7) % 18)
            const dy = (time * 40 + i * 9) % 26
            ctx.fillRect(x + dx, y + 2 + dy, 2, 3)
          }
          ctx.fillStyle = 'rgba(70,130,200,0.18)'
          ctx.fillRect(x + 6, y + 2, 20, 28)
        }
      }

      // Water from nowhere: a column crashes down, then splashes out
      for (const b of bursts) {
        const x = b.x - cam.x
        const y = b.y - cam.y
        if (b.t < 0.22) {
          const fall = b.t / 0.22
          ctx.fillStyle = 'rgba(140,195,240,0.75)'
          ctx.fillRect(x + 6, y - 70 + fall * 70, 20, 30)
          ctx.fillStyle = 'rgba(220,240,255,0.8)'
          ctx.fillRect(x + 10, y - 70 + fall * 70, 4, 30)
        } else {
          const k = (b.t - 0.22) / 0.58
          ctx.strokeStyle = `rgba(170,215,250,${1 - k})`
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.ellipse(x + 16, y + 28, 10 + k * 26, 3 + k * 8, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      for (const p of particles) {
        if (p.delay > 0) continue
        ctx.fillStyle = `rgba(160,210,245,${Math.min(1, p.life * 2)})`
        ctx.fillRect(p.x - cam.x, p.y - cam.y, 4, 4)
      }

      drawRoofs(ctx, game.tiles, map, cam, VW, VH, (g) => roofAlpha.get(g) ?? 1)
      ctx.restore()

      // Night and evening: darken everything except a pool of light round the
      // party, as if from a lantern
      if (st.tint) {
        const heroX = (px - cam.x + 16) * zoom
        const heroY = (py - cam.y + 16) * zoom
        drawTint(ctx, st.tint, heroX, heroY)
      }
      if (splashFlash > 0) {
        ctx.fillStyle = `rgba(180,220,255,${splashFlash * 0.35})`
        ctx.fillRect(0, 0, W, H)
      }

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

      if (caption) {
        // Fades in, holds, fades out
        const t = caption.t
        ctx.globalAlpha = Math.min(1, t * 3, (3.2 - t) * 2)
        const w = 300
        ctx.fillStyle = 'rgba(10,7,4,0.6)'
        ctx.fillRect(W / 2 - w / 2, 28, w, caption.sub ? 40 : 30)
        text(ctx, caption.title, W / 2, 33, {
          size: 15,
          align: 'center',
          color: GOLD,
          font: 'Georgia, serif',
          weight: 'bold',
        })
        if (caption.sub)
          text(ctx, caption.sub, W / 2, 52, {
            size: 9,
            align: 'center',
            color: DIM,
          })
        ctx.globalAlpha = 1
      }

      if (toast && !bag) {
        ctx.globalAlpha = Math.min(1, toast.t * 2)
        const ty = caption ? 76 : 34 // below a caption if one is showing
        panel(ctx, W / 2 - 160, ty, 320, 26)
        text(ctx, toast.text, W / 2, ty + 8, {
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

      if (bag) drawBag(ctx)
      if (atlas) drawWorldMap(ctx, game, map, hero, time)
      dialog.draw(ctx)
      if (incoming) drawIncoming(ctx)

      if (fade.t > 0) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(1, fade.t)})`
        ctx.fillRect(0, 0, W, H)
      }
    },
  }
}
