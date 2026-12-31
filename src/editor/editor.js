// Elementia map editor. Paints with the game's own tiles, so what you see here
// is what you get in the game. Maps are saved straight into src/data/maps
// while `npm run dev` is running; otherwise they download as .json files.
import {
  TILE,
  TERRAIN,
  PALETTE_GROUPS,
  buildTileset,
  displayTile,
} from '../engine/tiles.js'
import { buildSprites, PEOPLE_SPRITES } from '../engine/sprites.js'
import { buildIcons, ICON_TILES } from '../engine/icons.js'
import { buildProps, PROPS, propCovers } from '../engine/props.js'
import { MAPS as BUNDLED_MAPS } from '../data/maps.js'

const $ = (id) => document.getElementById(id)
const tiles = buildTileset()
const sprites = buildSprites()
const icons = buildIcons()
const props = buildProps()
const canvas = $('map')
const ctx = canvas.getContext('2d')
const CAN_SAVE = import.meta.env.DEV // the dev server can write files
const MAX_UNDO = 80

let MAPS = BUNDLED_MAPS
// Saving a map changes the game's map list. Take the new list without
// reloading the editor (which would lose your view and undo history).
if (import.meta.hot) {
  import.meta.hot.accept('../data/maps.js', (mod) => {
    if (mod) MAPS = mod.MAPS
    fillMapList()
  })
}

// ---- The map being edited ---------------------------------------------------
// Grids hold tile names; roof cells are null where there is no roof.
let doc = null
let loadedId = null // the id the map had when opened (renaming saves a new file)
let dirty = false
const undoStack = []
const redoStack = []

const GROUND = Object.entries(TERRAIN).filter(([, t]) => t.layer !== 'roof')
const ROOFS = Object.entries(TERRAIN).filter(([, t]) => t.layer === 'roof')
const CHAR_TO_NAME = Object.fromEntries(
  Object.entries(TERRAIN).map(([n, t]) => [t.ch, n]),
)

const clone = (v) => structuredClone(v)
const grid = (w, h, v) =>
  Array.from({ length: h }, () => Array.from({ length: w }, () => v))

function fromJson(json) {
  const legend = { ...CHAR_TO_NAME, ...(json.legend || {}) }
  const w = json.width
  const h = json.height
  const ground = grid(w, h, 'grass')
  const roof = grid(w, h, null)
  json.rows.forEach((row, y) => {
    for (let x = 0; x < w && x < row.length; x++)
      ground[y][x] = legend[row[x]] || 'grass'
  })
  json.roofRows?.forEach((row, y) => {
    for (let x = 0; x < w && x < row.length; x++)
      roof[y][x] = row[x] === ' ' ? null : legend[row[x]] || null
  })
  const {
    id,
    name,
    kind,
    width,
    height,
    rows,
    roofRows,
    legend: _l,
    spawn,
    entrances,
    exits,
    npcs,
    pickups,
    towns,
    areas,
    props: propList,
    ...extra
  } = json
  return {
    id: id || 'new-map',
    name: name || 'New map',
    kind: kind || 'town',
    width: w,
    height: h,
    ground,
    roof,
    spawn: spawn ? { ...spawn } : null,
    entrances: clone(entrances || []),
    exits: clone(exits || []),
    npcs: clone(npcs || []),
    pickups: clone(pickups || []),
    towns: clone(towns || []),
    areas: clone(areas || []),
    props: clone(propList || []),
    extra: clone(extra), // anything else (encounters, random battles…) is kept as it was
  }
}

function toJson(d) {
  const rows = d.ground.map((r) => r.map((n) => TERRAIN[n]?.ch ?? '.').join(''))
  const hasRoof = d.roof.some((r) => r.some(Boolean))
  const json = {
    id: d.id,
    name: d.name,
    kind: d.kind,
    width: d.width,
    height: d.height,
    rows,
  }
  if (hasRoof)
    json.roofRows = d.roof.map((r) =>
      r.map((n) => (n ? TERRAIN[n].ch : ' ')).join(''),
    )
  json.spawn = d.spawn || { x: 0, y: 0 }
  if (d.entrances.length) json.entrances = d.entrances
  if (d.exits.length) json.exits = d.exits
  if (d.towns.length) json.towns = d.towns
  if (d.npcs.length) json.npcs = d.npcs
  if (d.areas.length) json.areas = d.areas
  if (d.props.length) json.props = d.props
  json.pickups = d.pickups
  return { ...json, ...d.extra }
}

function blankDoc({ id, name, kind, width, height, fill }) {
  return {
    id,
    name,
    kind,
    width,
    height,
    ground: grid(width, height, fill),
    roof: grid(width, height, null),
    spawn: { x: Math.floor(width / 2), y: Math.floor(height / 2) },
    entrances: [],
    exits: [],
    npcs: [],
    pickups: [],
    towns: [],
    areas: [],
    props: [],
    extra: { encounters: [] },
  }
}

// Undo snapshots keep the two tile layers as rows of characters (as in the
// map file), so even the huge world map only costs a couple of MB a step
function snapshot() {
  const { ground, roof, ...rest } = doc
  return {
    ...clone(rest),
    groundRows: ground.map((r) => r.map((n) => TERRAIN[n]?.ch ?? '.').join('')),
    roofRows: roof.map((r) => r.map((n) => (n ? TERRAIN[n].ch : ' ')).join('')),
  }
}
function restore(snap) {
  const { groundRows, roofRows, ...rest } = snap
  overviewDirty = true
  return {
    ...rest,
    ground: groundRows.map((r) =>
      [...r].map((c) => CHAR_TO_NAME[c] || 'grass'),
    ),
    roof: roofRows.map((r) =>
      [...r].map((c) => (c === ' ' ? null : CHAR_TO_NAME[c] || null)),
    ),
  }
}
function pushUndo() {
  undoStack.push(snapshot())
  if (undoStack.length > MAX_UNDO) undoStack.shift()
  redoStack.length = 0
  markDirty()
}
function undo() {
  if (!undoStack.length) return
  redoStack.push(snapshot())
  doc = restore(undoStack.pop())
  afterHistory()
}
function redo() {
  if (!redoStack.length) return
  undoStack.push(snapshot())
  doc = restore(redoStack.pop())
  afterHistory()
}
function afterHistory() {
  selected = null // the old selection points into the replaced map
  markDirty()
  renderProps()
}
function markDirty() {
  dirty = true
  overviewDirty = true
  updateButtons()
  requestDraw()
}

// ---- Editor state -----------------------------------------------------------
let layer = 'ground' // ground | roof | markers
let tool = 'brush' // brush | fill | rect | pick
let brush = { ground: 'grass', roof: 'roof' } // roof: a roof name, or null for "no roof"
let markerTool = 'select'
let brushSize = 1
let showGrid = true
let roofView = 'auto'
let selected = null // { type, ref } — a marker
let hover = null // { x, y } tile under the mouse
let rectStart = null
let painting = false
let dragging = null // moving a marker: { start, orig }
let panning = null
let spaceDown = false
const view = { scale: 1, ox: 20, oy: 20 }

const MARKERS = [
  {
    id: 'select',
    name: 'Select / move',
    hint: 'Click a marker to edit it, drag to move it.',
  },
  {
    id: 'spawn',
    name: 'Start point',
    hint: 'Where a new game or the map starts. One per map.',
  },
  {
    id: 'entrance',
    name: 'Entrance',
    hint: 'A named arrival point other maps can send you to.',
  },
  { id: 'exit', name: 'Exit', hint: 'Walk onto it to go to another map.' },
  {
    id: 'person',
    name: 'Person',
    hint: 'Someone to talk to. Walk into them in the game.',
  },
  { id: 'herb', name: 'Healing herb', hint: 'A herb to pick up.' },
  {
    id: 'town',
    name: 'Town icon',
    hint: 'For world maps: a town you can walk into. 2 × 2 tiles.',
  },
  ...Object.entries(PROPS).map(([kind, def]) => ({
    id: `prop:${kind}`,
    name: def.name,
    hint: `${def.w} × ${def.h} tiles. ${def.floats ? 'Put it in the water beside a jetty.' : 'Put it on a jetty or the quay.'} Flip it in the panel to face the other way. You can’t walk through it.`,
  })),
  {
    id: 'area',
    name: 'Area name',
    hint: 'Drag a rectangle over a district or a building. Its name appears when the party walks in.',
  },
]

// ---- Markers -------------------------------------------------------------------
function markerList(type) {
  return {
    entrance: doc.entrances,
    exit: doc.exits,
    person: doc.npcs,
    herb: doc.pickups,
    town: doc.towns,
    area: doc.areas,
    prop: doc.props,
  }[type]
}

// Areas are big, so they only count when selecting or drawing areas;
// otherwise clicking inside a district would never place anything
function markerAt(x, y, withAreas = false) {
  const within = (m, w = 1, h = 1) =>
    x >= m.x && y >= m.y && x < m.x + w && y < m.y + h
  for (const m of doc.npcs) if (within(m)) return { type: 'person', ref: m }
  for (const m of doc.pickups) if (within(m)) return { type: 'herb', ref: m }
  for (const m of doc.entrances)
    if (within(m)) return { type: 'entrance', ref: m }
  for (const m of doc.towns)
    if (within(m, ICON_TILES, ICON_TILES)) return { type: 'town', ref: m }
  for (const m of doc.exits)
    if (within(m, m.w || 1, m.h || 1)) return { type: 'exit', ref: m }
  if (doc.spawn && within(doc.spawn)) return { type: 'spawn', ref: doc.spawn }
  for (const m of doc.props)
    if (propCovers(m, x, y)) return { type: 'prop', ref: m }
  if (withAreas) {
    // The smallest area under the mouse, so a building wins over its district
    const hits = doc.areas.filter((a) => within(a, a.w, a.h))
    hits.sort((a, b) => a.w * a.h - b.w * b.h)
    if (hits[0]) return { type: 'area', ref: hits[0] }
  }
  return null
}

const uniqueId = (list, base) => {
  let n = list.length + 1
  while (list.some((m) => m.id === `${base}-${n}`)) n++
  return `${base}-${n}`
}

function worldMaps() {
  return Object.values(MAPS).filter((m) => (m.kind || 'world') === 'world')
}

function placeMarker(type, x, y) {
  pushUndo()
  let ref
  if (type === 'spawn') {
    doc.spawn = { x, y }
    ref = doc.spawn
  } else if (type === 'entrance') {
    ref = { id: uniqueId(doc.entrances, 'entrance'), x, y }
    doc.entrances.push(ref)
  } else if (type === 'exit') {
    // From a town, exits usually lead back out beside the town's icon
    const world = worldMaps().find((m) =>
      m.towns?.some((t) => t.map === doc.id),
    )
    const town = world?.towns.find((t) => t.map === doc.id)
    ref = {
      x,
      y,
      w: 1,
      h: 1,
      to: town ? { map: world.id, town: town.id } : { map: '' },
    }
    doc.exits.push(ref)
  } else if (type === 'person') {
    ref = {
      id: uniqueId(doc.npcs, 'person'),
      name: 'Townsperson',
      sprite: 'townsman',
      x,
      y,
      lines: [{ speaker: 'Townsperson', text: 'Good day to you.' }],
    }
    doc.npcs.push(ref)
  } else if (type === 'herb') {
    ref = { id: uniqueId(doc.pickups, `${doc.id}-herb`), kind: 'herb', x, y }
    doc.pickups.push(ref)
  } else if (type.startsWith('prop:')) {
    ref = { kind: type.slice(5), x, y, flip: false }
    doc.props.push(ref)
    type = 'prop'
  } else if (type === 'town') {
    ref = {
      id: uniqueId(doc.towns, 'town'),
      name: 'New town',
      icon: 'town',
      x,
      y,
      map: '',
      exitAt: { x: x - 1, y: y + 1 },
    }
    doc.towns.push(ref)
  }
  select({ type, ref })
}

function addArea(a, b) {
  pushUndo()
  const ref = {
    name: 'New area',
    kind: 'district',
    x: Math.max(0, Math.min(a.x, b.x)),
    y: Math.max(0, Math.min(a.y, b.y)),
    w: Math.abs(a.x - b.x) + 1,
    h: Math.abs(a.y - b.y) + 1,
  }
  doc.areas.push(ref)
  select({ type: 'area', ref })
}

function deleteMarker(m) {
  if (!m) return
  pushUndo()
  if (m.type === 'spawn') {
    toast('Every map needs a start point, so it stays. Drag it to move it.')
    undoStack.pop()
    return
  }
  const list = markerList(m.type)
  const i = list.indexOf(m.ref)
  if (i >= 0) list.splice(i, 1)
  if (selected?.ref === m.ref) select(null)
  requestDraw()
}

function select(m) {
  selected = m
  renderProps()
  requestDraw()
}

// ---- Painting ------------------------------------------------------------------
const layerGrid = () => (layer === 'roof' ? doc.roof : doc.ground)
const inside = (x, y) => x >= 0 && y >= 0 && x < doc.width && y < doc.height

function brushCells(x, y) {
  const off = Math.floor((brushSize - 1) / 2)
  const cells = []
  for (let dy = 0; dy < brushSize; dy++)
    for (let dx = 0; dx < brushSize; dx++) {
      const cx = x - off + dx
      const cy = y - off + dy
      if (inside(cx, cy)) cells.push([cx, cy])
    }
  return cells
}

function paintAt(x, y) {
  const g = layerGrid()
  const value = brush[layer]
  for (const [cx, cy] of brushCells(x, y)) g[cy][cx] = value
  overviewDirty = true
  requestDraw()
}

function floodFill(x, y) {
  const g = layerGrid()
  const from = g[y][x]
  const to = brush[layer]
  if (from === to) return
  const stack = [[x, y]]
  while (stack.length) {
    const [cx, cy] = stack.pop()
    if (!inside(cx, cy) || g[cy][cx] !== from) continue
    g[cy][cx] = to
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1])
  }
  overviewDirty = true
  requestDraw()
}

function fillRect(a, b) {
  const g = layerGrid()
  const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)]
  const [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)]
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) if (inside(x, y)) g[y][x] = brush[layer]
  overviewDirty = true
  requestDraw()
}

function pickAt(x, y) {
  brush[layer] = layerGrid()[y][x]
  setTool('brush')
  renderPalette()
}

// ---- Drawing the map -----------------------------------------------------------
let drawQueued = false
function requestDraw() {
  if (drawQueued) return
  drawQueued = true
  requestAnimationFrame(() => {
    drawQueued = false
    draw()
  })
}

function resizeCanvas() {
  const r = canvas.getBoundingClientRect()
  const dpr = devicePixelRatio || 1
  const w = Math.max(1, Math.round(r.width * dpr))
  const h = Math.max(1, Math.round(r.height * dpr))
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  return { w: r.width, h: r.height, dpr }
}

function roofAlpha() {
  if (roofView === 'show') return 1
  if (roofView === 'faded') return 0.35
  if (roofView === 'hide') return 0
  return layer === 'roof' ? 0.9 : layer === 'markers' ? 0.55 : 0.35
}

// ---- The zoomed-out overview -----------------------------------------------
let overviewDirty = true
let overviewCanvas = null
const tileColours = {}
function tileColour(name) {
  if (!tileColours[name]) {
    const c = tiles.canvas(name)
    const d = c.getContext('2d').getImageData(0, 0, TILE, TILE).data
    let r = 0,
      g = 0,
      b = 0
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]
      g += d[i + 1]
      b += d[i + 2]
    }
    const n = d.length / 4
    tileColours[name] = [r / n, g / n, b / n]
  }
  return tileColours[name]
}
function overview() {
  if (!overviewDirty && overviewCanvas) return overviewCanvas
  overviewCanvas ||= document.createElement('canvas')
  overviewCanvas.width = doc.width
  overviewCanvas.height = doc.height
  const g = overviewCanvas.getContext('2d')
  const img = g.createImageData(doc.width, doc.height)
  let i = 0
  for (let y = 0; y < doc.height; y++)
    for (let x = 0; x < doc.width; x++, i += 4) {
      const [r, gg, b] = tileColour(doc.ground[y][x])
      img.data[i] = r
      img.data[i + 1] = gg
      img.data[i + 2] = b
      img.data[i + 3] = 255
    }
  g.putImageData(img, 0, 0)
  overviewDirty = false
  return overviewCanvas
}

function draw() {
  if (!doc) return
  const { w, h, dpr } = resizeCanvas()
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.save()
  ctx.translate(view.ox, view.oy)
  ctx.scale(view.scale, view.scale)
  ctx.imageSmoothingEnabled = false

  // Only the tiles on screen
  const x0 = Math.max(0, Math.floor(-view.ox / view.scale / TILE))
  const y0 = Math.max(0, Math.floor(-view.oy / view.scale / TILE))
  const x1 = Math.min(
    doc.width - 1,
    Math.floor((w - view.ox) / view.scale / TILE),
  )
  const y1 = Math.min(
    doc.height - 1,
    Math.floor((h - view.oy) / view.scale / TILE),
  )

  // Zoomed far out (the big world map), one coloured pixel per tile is
  // much quicker than drawing every tile and looks the same at that size
  const far = view.scale * TILE < 6
  if (far) ctx.drawImage(overview(), 0, 0, doc.width * TILE, doc.height * TILE)
  else
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        tiles.draw(
          ctx,
          displayTile(doc.ground[y][x], doc.ground[y + 1]?.[x]),
          x,
          y,
          x * TILE,
          y * TILE,
        )

  // Markers that sit on the ground: ships and cranes, town icons, herbs, people
  for (const p of doc.props) props.draw(ctx, p, p.x * TILE, p.y * TILE)
  for (const t of doc.towns)
    icons.draw(ctx, t.icon || 'town', t.x * TILE, t.y * TILE)
  for (const p of doc.pickups) drawHerbMarker(p.x * TILE, p.y * TILE)
  for (const p of doc.npcs) sprites.draw(ctx, p.sprite, p.x * TILE, p.y * TILE)

  const ra = far ? 0 : roofAlpha()
  if (ra > 0) {
    ctx.globalAlpha = ra
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const r = doc.roof[y][x]
        if (r) tiles.draw(ctx, r, x, y, x * TILE, y * TILE)
      }
    ctx.globalAlpha = 1
  }

  // The markers you can't see in the game
  const lw = 2 / view.scale
  if (layer === 'markers') {
    // Named areas: purple for districts, teal for single buildings
    for (const a of doc.areas) {
      const colour = a.kind === 'place' ? '#7fd1c7' : '#b48ee8'
      ctx.strokeStyle = colour
      ctx.lineWidth = lw
      ctx.setLineDash([6 / view.scale, 4 / view.scale])
      ctx.strokeRect(
        a.x * TILE + 1,
        a.y * TILE + 1,
        a.w * TILE - 2,
        a.h * TILE - 2,
      )
      ctx.setLineDash([])
      label(a.x * TILE + 2, a.y * TILE + 17 / view.scale, a.name, colour)
    }
  }
  if (doc.spawn) flag(doc.spawn.x, doc.spawn.y, '#5fd17a', 'S')
  for (const e of doc.entrances) flag(e.x, e.y, '#5aa9e6', 'E', e.id)
  for (const e of doc.exits) {
    ctx.fillStyle = 'rgba(226,87,76,0.28)'
    ctx.fillRect(e.x * TILE, e.y * TILE, (e.w || 1) * TILE, (e.h || 1) * TILE)
    ctx.strokeStyle = '#e2574c'
    ctx.lineWidth = lw
    ctx.strokeRect(e.x * TILE, e.y * TILE, (e.w || 1) * TILE, (e.h || 1) * TILE)
    label(e.x * TILE, e.y * TILE, `→ ${e.to?.map || '?'}`, '#e2574c')
  }
  if (layer === 'markers') {
    for (const t of doc.towns) {
      if (t.exitAt) {
        ctx.strokeStyle = '#e8c062'
        ctx.setLineDash([4 / view.scale, 3 / view.scale])
        ctx.lineWidth = lw
        ctx.strokeRect(
          t.exitAt.x * TILE + 3,
          t.exitAt.y * TILE + 3,
          TILE - 6,
          TILE - 6,
        )
        ctx.setLineDash([])
      }
      label(t.x * TILE, t.y * TILE, t.name, '#e8c062')
    }
    for (const p of doc.npcs) label(p.x * TILE, p.y * TILE, p.name, '#f1e6c8')
  }

  // Grid
  if (showGrid && view.scale * TILE >= 10) {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'
    ctx.lineWidth = 1 / view.scale
    ctx.beginPath()
    for (let x = x0; x <= x1 + 1; x++) {
      ctx.moveTo(x * TILE, y0 * TILE)
      ctx.lineTo(x * TILE, (y1 + 1) * TILE)
    }
    for (let y = y0; y <= y1 + 1; y++) {
      ctx.moveTo(x0 * TILE, y * TILE)
      ctx.lineTo((x1 + 1) * TILE, y * TILE)
    }
    ctx.stroke()
  }
  ctx.strokeStyle = '#e8c062'
  ctx.lineWidth = lw
  ctx.strokeRect(0, 0, doc.width * TILE, doc.height * TILE)

  // The selected marker
  if (selected) {
    const r = selected.ref
    const size = selected.type === 'town' ? ICON_TILES : 1
    const sized = ['exit', 'area'].includes(selected.type)
    const def = selected.type === 'prop' ? PROPS[r.kind] : null
    const ww = def ? def.w : sized ? r.w || 1 : size
    const hh = def ? def.h : sized ? r.h || 1 : size
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3 / view.scale
    ctx.strokeRect(r.x * TILE - 2, r.y * TILE - 2, ww * TILE + 4, hh * TILE + 4)
  }

  // What the mouse would do
  if (hover && !panning) {
    ctx.strokeStyle = '#ff7a3d'
    ctx.lineWidth = lw
    if (rectStart) {
      const xa = Math.min(rectStart.x, hover.x)
      const ya = Math.min(rectStart.y, hover.y)
      const wa = Math.abs(rectStart.x - hover.x) + 1
      const ha = Math.abs(rectStart.y - hover.y) + 1
      ctx.fillStyle = 'rgba(255,122,61,0.2)'
      ctx.fillRect(xa * TILE, ya * TILE, wa * TILE, ha * TILE)
      ctx.strokeRect(xa * TILE, ya * TILE, wa * TILE, ha * TILE)
    } else if (layer !== 'markers' && tool === 'brush') {
      for (const [cx, cy] of brushCells(hover.x, hover.y))
        ctx.strokeRect(cx * TILE + 1, cy * TILE + 1, TILE - 2, TILE - 2)
    } else if (inside(hover.x, hover.y)) {
      const s = layer === 'markers' && markerTool === 'town' ? ICON_TILES : 1
      const def =
        layer === 'markers' && markerTool.startsWith('prop:')
          ? PROPS[markerTool.slice(5)]
          : null
      ctx.strokeRect(
        hover.x * TILE + 1,
        hover.y * TILE + 1,
        (def ? def.w : s) * TILE - 2,
        (def ? def.h : s) * TILE - 2,
      )
    }
  }
  ctx.restore()
}

function flag(tx, ty, colour, letter, name) {
  const x = tx * TILE
  const y = ty * TILE
  ctx.fillStyle = colour
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.arc(x + TILE / 2, y + TILE / 2, 11, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = '#0d0b09'
  ctx.font = 'bold 14px ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(letter, x + TILE / 2, y + TILE / 2 + 1)
  if (name) label(x, y, name, colour)
}

// A small name tag just above a marker, the same size on screen at any zoom
function label(x, top, words, colour) {
  if (view.scale < 0.3) return
  const k = 1 / view.scale
  const y = top - 15 * k
  ctx.font = `${11 * k}px ui-monospace, monospace`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const w = ctx.measureText(words).width + 6 * k
  ctx.fillStyle = 'rgba(13,11,9,0.8)'
  ctx.fillRect(x, y, w, 14 * k)
  ctx.fillStyle = colour
  ctx.fillText(words, x + 3 * k, y + 1.5 * k)
}

function drawHerbMarker(x, y) {
  const b = (bx, by, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x + bx, y + by, w, h)
  }
  b(12, 18, 8, 8, '#2f7a3a')
  b(6, 16, 8, 6, '#3f9a4a')
  b(18, 16, 8, 6, '#3f9a4a')
  b(16, 8, 6, 10, '#62c76a')
  b(8, 6, 6, 6, '#f2a7d8')
  b(18, 2, 6, 6, '#ffffff')
  b(22, 10, 6, 6, '#f2a7d8')
}

// ---- Mouse and keys -------------------------------------------------------------
function tileAt(e) {
  const r = canvas.getBoundingClientRect()
  const mx = (e.clientX - r.left - view.ox) / view.scale
  const my = (e.clientY - r.top - view.oy) / view.scale
  return { x: Math.floor(mx / TILE), y: Math.floor(my / TILE) }
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault())

canvas.addEventListener('pointerdown', (e) => {
  if (!doc) return
  canvas.setPointerCapture(e.pointerId)
  const t = tileAt(e)
  if (e.button === 1 || (e.button === 0 && spaceDown)) {
    panning = { x: e.clientX, y: e.clientY, ox: view.ox, oy: view.oy }
    canvas.style.cursor = 'grabbing'
    return
  }
  if (!inside(t.x, t.y)) return

  if (layer === 'markers') {
    const m = markerAt(t.x, t.y, ['select', 'area'].includes(markerTool))
    if (e.button === 2) return deleteMarker(m)
    if (e.button !== 0) return
    // Area names are drawn as a rectangle, like the Rectangle tool
    if (markerTool === 'area' && (!m || m.type === 'area') && !e.shiftKey) {
      if (m && m.type === 'area' && selected?.ref === m.ref) {
        dragging = { start: t, orig: { x: m.ref.x, y: m.ref.y }, moved: false }
        return
      }
      rectStart = t
      return
    }
    if (m) {
      select(m)
      // Only counts as an edit once it actually moves
      dragging = { start: t, orig: { x: m.ref.x, y: m.ref.y }, moved: false }
      return
    }
    if (markerTool === 'select') return select(null)
    placeMarker(markerTool, t.x, t.y)
    return
  }

  // Ground and roof layers. Right click picks up the tile under the mouse.
  if (e.button === 2) return pickAt(t.x, t.y)
  if (e.button !== 0) return
  if (tool === 'pick') return pickAt(t.x, t.y)
  pushUndo()
  if (tool === 'fill') return floodFill(t.x, t.y)
  if (tool === 'rect') {
    rectStart = t
    return
  }
  painting = true
  paintAt(t.x, t.y)
})

canvas.addEventListener('pointermove', (e) => {
  if (!doc) return
  if (panning) {
    view.ox = panning.ox + e.clientX - panning.x
    view.oy = panning.oy + e.clientY - panning.y
    requestDraw()
    return
  }
  const t = tileAt(e)
  const changed = !hover || hover.x !== t.x || hover.y !== t.y
  hover = t
  if (!changed) return
  updateHoverStatus()
  if (painting && inside(t.x, t.y)) paintAt(t.x, t.y)
  if (dragging && selected) {
    const dx = t.x - dragging.start.x
    const dy = t.y - dragging.start.y
    const r = selected.ref
    const nx = Math.max(0, Math.min(doc.width - 1, dragging.orig.x + dx))
    const ny = Math.max(0, Math.min(doc.height - 1, dragging.orig.y + dy))
    if (nx !== r.x || ny !== r.y) {
      if (!dragging.moved) pushUndo()
      dragging.moved = true
    }
    if (selected.type === 'town' && r.exitAt) {
      r.exitAt.x += nx - r.x
      r.exitAt.y += ny - r.y
    }
    r.x = nx
    r.y = ny
    renderProps()
  }
  requestDraw()
})

function endPointer() {
  if (panning) canvas.style.cursor = ''
  panning = null
  if (rectStart && hover) {
    if (layer === 'markers') addArea(rectStart, hover)
    else fillRect(rectStart, hover)
  }
  rectStart = null
  painting = false
  dragging = null
  requestDraw()
}
canvas.addEventListener('pointerup', endPointer)
canvas.addEventListener('pointercancel', endPointer)
canvas.addEventListener('pointerleave', () => {
  hover = null
  updateHoverStatus()
  requestDraw()
})

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    const r = canvas.getBoundingClientRect()
    const mx = e.clientX - r.left
    const my = e.clientY - r.top
    const factor = Math.exp(-e.deltaY * 0.0015)
    zoomAt(mx, my, view.scale * factor)
  },
  { passive: false },
)

function zoomAt(mx, my, scale) {
  const s = Math.max(0.02, Math.min(4, scale))
  view.ox = mx - ((mx - view.ox) * s) / view.scale
  view.oy = my - ((my - view.oy) * s) / view.scale
  view.scale = s
  $('status-zoom').textContent = `${Math.round(s * 100)}%`
  requestDraw()
}

function fitView() {
  const r = canvas.getBoundingClientRect()
  const s = Math.min(
    1,
    (r.width - 40) / (doc.width * TILE),
    (r.height - 40) / (doc.height * TILE),
  )
  view.scale = Math.max(0.02, s)
  view.ox = Math.round((r.width - doc.width * TILE * view.scale) / 2)
  view.oy = Math.round((r.height - doc.height * TILE * view.scale) / 2)
  $('status-zoom').textContent = `${Math.round(view.scale * 100)}%`
  requestDraw()
}

const typing = () =>
  ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)

addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey
  if (mod && e.key.toLowerCase() === 's') {
    e.preventDefault()
    return save()
  }
  if (typing()) return
  if (mod && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    return e.shiftKey ? redo() : undo()
  }
  if (mod && e.key.toLowerCase() === 'y') {
    e.preventDefault()
    return redo()
  }
  if (mod) return
  const k = e.key.toLowerCase()
  if (k === ' ') {
    spaceDown = true
    canvas.style.cursor = 'grab'
    e.preventDefault()
  } else if (k === 'b') setTool('brush')
  else if (k === 'f') setTool('fill')
  else if (k === 'r') setTool('rect')
  else if (k === 'i') setTool('pick')
  else if (k === 'g') {
    showGrid = !showGrid
    $('show-grid').checked = showGrid
    requestDraw()
  } else if (k === '1') setLayer('ground')
  else if (k === '2') setLayer('roof')
  else if (k === '3') setLayer('markers')
  else if (k === '[') setBrushSize(brushSize - 1)
  else if (k === ']') setBrushSize(brushSize + 1)
  else if (k === '0') fitView()
  else if ((k === 'delete' || k === 'backspace') && selected)
    deleteMarker(selected)
  else if (k === 'escape') select(null)
})
addEventListener('keyup', (e) => {
  if (e.key === ' ') {
    spaceDown = false
    canvas.style.cursor = ''
  }
})

// ---- Sidebar -------------------------------------------------------------------
function setLayer(l) {
  layer = l
  for (const b of $('layers').children)
    b.classList.toggle('on', b.dataset.layer === l)
  $('tools-section').hidden = l === 'markers'
  if (l !== 'markers') select(null)
  renderPalette()
  updateHoverStatus()
  requestDraw()
}

function setTool(t) {
  tool = t
  for (const b of $('tools').children)
    b.classList.toggle('on', b.dataset.tool === t)
  updateHoverStatus()
}

function setBrushSize(n) {
  brushSize = Math.max(1, Math.min(7, n))
  $('brush-size').value = brushSize
  $('brush-size-label').textContent = brushSize
  requestDraw()
}

function swatch(label, picture, on, onClick, title) {
  const b = document.createElement('button')
  b.className = 'swatch' + (on ? ' on' : '')
  if (title) b.title = title
  const c = document.createElement('canvas')
  c.width = c.height = 32
  if (picture) picture(c.getContext('2d'))
  b.append(c, document.createTextNode(label))
  b.addEventListener('click', onClick)
  return b
}

function renderPalette() {
  const el = $('palette')
  el.replaceChildren()
  const group = (title, buttons) => {
    const h = document.createElement('h3')
    h.textContent = title
    const g = document.createElement('div')
    g.className = 'swatches'
    g.append(...buttons)
    el.append(h, g)
  }
  const pick = (name) => () => {
    brush[layer] = name
    if (tool === 'pick') setTool('brush')
    renderPalette()
  }
  if (layer === 'ground') {
    for (const g of PALETTE_GROUPS) {
      const items = GROUND.filter(([, t]) => t.group === g)
      group(
        g,
        items.map(([name, t]) =>
          swatch(
            t.name,
            (c) => c.drawImage(tiles.canvas(name), 0, 0),
            brush.ground === name,
            pick(name),
            t.solid ? `${t.name} (can’t walk through)` : t.name,
          ),
        ),
      )
    }
  } else if (layer === 'roof') {
    group('Roofs', [
      ...ROOFS.map(([name, t]) =>
        swatch(
          t.name,
          (c) => c.drawImage(tiles.canvas(name), 0, 0),
          brush.roof === name,
          pick(name),
        ),
      ),
      swatch(
        'No roof',
        (c) => {
          c.strokeStyle = '#e2574c'
          c.lineWidth = 3
          c.beginPath()
          c.moveTo(4, 4)
          c.lineTo(28, 28)
          c.moveTo(28, 4)
          c.lineTo(4, 28)
          c.stroke()
        },
        brush.roof === null,
        pick(null),
      ),
    ])
    const p = document.createElement('p')
    p.className = 'hint'
    p.textContent =
      'Cover a building but leave its front wall showing. In the game a roof lifts off while someone is underneath it.'
    el.append(p)
  } else {
    group(
      'Markers',
      MARKERS.map((m) =>
        swatch(
          m.name,
          (c) => markerIcon(c, m.id),
          markerTool === m.id,
          () => {
            markerTool = m.id
            renderPalette()
            updateHoverStatus()
          },
          m.hint,
        ),
      ),
    )
    const p = document.createElement('p')
    p.className = 'hint'
    p.textContent =
      (MARKERS.find((m) => m.id === markerTool)?.hint || '') +
      ' Right-click a marker to delete it.'
    el.append(p)
  }
}

function markerIcon(c, id) {
  const dot = (colour, letter) => {
    c.fillStyle = colour
    c.beginPath()
    c.arc(16, 16, 11, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#0d0b09'
    c.font = 'bold 14px monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(letter, 16, 17)
  }
  if (id === 'select') {
    c.fillStyle = '#f1e6c8'
    c.beginPath()
    c.moveTo(9, 5)
    c.lineTo(9, 26)
    c.lineTo(14, 21)
    c.lineTo(18, 29)
    c.lineTo(21, 27)
    c.lineTo(17, 20)
    c.lineTo(24, 20)
    c.closePath()
    c.fill()
  } else if (id === 'spawn') dot('#5fd17a', 'S')
  else if (id === 'entrance') dot('#5aa9e6', 'E')
  else if (id === 'exit') {
    c.fillStyle = 'rgba(226,87,76,0.35)'
    c.fillRect(3, 3, 26, 26)
    c.strokeStyle = '#e2574c'
    c.lineWidth = 2
    c.strokeRect(3, 3, 26, 26)
  } else if (id === 'person')
    c.drawImage(sprites.canvas('townsman'), 0, 0, 32, 32)
  else if (id === 'herb') {
    c.fillStyle = '#3f9a4a'
    c.fillRect(8, 14, 16, 12)
    c.fillStyle = '#f2a7d8'
    c.fillRect(8, 6, 6, 6)
    c.fillStyle = '#fff'
    c.fillRect(18, 4, 6, 6)
  } else if (id === 'town') {
    c.save()
    c.scale(0.5, 0.5)
    icons.draw(c, 'town', 0, 0)
    c.restore()
  } else if (id.startsWith('prop:')) {
    const pic = props.canvas(id.slice(5))
    const k = Math.min(32 / pic.width, 32 / pic.height)
    c.drawImage(
      pic,
      (32 - pic.width * k) / 2,
      (32 - pic.height * k) / 2,
      pic.width * k,
      pic.height * k,
    )
  } else if (id === 'area') {
    c.strokeStyle = '#b48ee8'
    c.lineWidth = 2
    c.setLineDash([4, 3])
    c.strokeRect(3, 3, 26, 26)
    c.fillStyle = '#b48ee8'
    c.font = 'bold 12px monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('Aa', 16, 17)
  }
}

// ---- Properties panel ------------------------------------------------------------
function field(labelText, input) {
  const frag = document.createDocumentFragment()
  const l = document.createElement('label')
  l.textContent = labelText
  frag.append(l, input)
  return frag
}

function textInput(value, onChange, opts = {}) {
  const i = document.createElement('input')
  i.type = opts.type || 'text'
  i.value = value ?? ''
  if (opts.list) i.setAttribute('list', opts.list)
  if (opts.min != null) i.min = opts.min
  i.addEventListener('change', () =>
    onChange(opts.type === 'number' ? Number(i.value) : i.value.trim()),
  )
  return i
}

function selectInput(value, options, onChange) {
  const s = document.createElement('select')
  s.className = 'wide'
  for (const [v, label] of options) {
    const o = document.createElement('option')
    o.value = v
    o.textContent = label
    s.append(o)
  }
  s.value = value ?? ''
  s.addEventListener('change', () => onChange(s.value))
  return s
}

function button(label, onClick, cls = 'ghost') {
  const b = document.createElement('button')
  b.textContent = label
  b.className = cls
  b.addEventListener('click', onClick)
  return b
}

const edit = (fn) => (v) => {
  pushUndo()
  fn(v)
  renderProps()
  requestDraw()
}

const mapOptions = (extra = []) => [
  ['', '— choose a map —'],
  ...Object.values(MAPS)
    .filter((m) => m.id !== doc.id)
    .map((m) => [m.id, `${m.name} (${m.id})`]),
  ...extra,
]

function arrivalOptions(mapId) {
  const m = MAPS[mapId]
  if (!m) return [['', 'Its start point']]
  return [
    ['', 'Its start point'],
    ...(m.towns || []).map((t) => [`town:${t.id}`, `Beside ${t.name}`]),
    ...(m.entrances || []).map((e) => [`at:${e.id}`, `Entrance “${e.id}”`]),
  ]
}

function renderProps() {
  const el = $('props')
  el.replaceChildren()
  if (!doc) return
  const h = document.createElement('h3')
  el.append(h)

  if (!selected) {
    h.textContent = 'This map'
    el.append(
      field(
        'Name',
        textInput(
          doc.name,
          edit((v) => (doc.name = v || doc.name)),
        ),
      ),
      field(
        'Id (the file name)',
        textInput(
          doc.id,
          edit((v) => (doc.id = slug(v) || doc.id)),
        ),
      ),
      field(
        'Kind',
        selectInput(
          doc.kind,
          [
            ['town', 'Town (full size)'],
            ['world', 'World (half size)'],
          ],
          edit((v) => (doc.kind = v)),
        ),
      ),
    )
    const w = textInput(doc.width, () => {}, { type: 'number', min: 4 })
    const hh = textInput(doc.height, () => {}, { type: 'number', min: 4 })
    const pair = document.createElement('div')
    pair.className = 'pair'
    pair.append(w, hh)
    el.append(field('Size (width × height)', pair))
    const act = document.createElement('div')
    act.className = 'actions'
    act.append(
      button('Resize', () => resize(Number(w.value), Number(hh.value))),
    )
    el.append(act)
    if (loadedId && doc.id !== loadedId) {
      const p = document.createElement('p')
      p.className = 'hint'
      p.textContent = `Saving will make a new file, ${doc.id}.json. ${loadedId}.json stays as it was.`
      el.append(p)
    }
    const p = document.createElement('p')
    p.className = 'hint'
    p.innerHTML =
      `${doc.npcs.length} people · ${doc.exits.length} exits · ${doc.entrances.length} entrances · ${doc.towns.length} towns · ${doc.pickups.length} herbs · ${doc.areas.length} named areas<br><br>` +
      '<strong>Mouse:</strong> left paints, right picks a tile up, wheel zooms, middle-drag or Space-drag pans.<br>' +
      '<strong>Keys:</strong> B brush, F fill, R rectangle, I pick, [ ] brush size, 1 2 3 layers, G grid, 0 fit, Ctrl+Z undo, Ctrl+S save.'
    el.append(p)
    return
  }

  const r = selected.ref
  const type = selected.type
  h.textContent =
    type === 'prop'
      ? PROPS[r.kind]?.name || 'Prop'
      : MARKERS.find((m) => m.id === type)?.name || type
  const pos = document.createElement('p')
  pos.className = 'hint'
  pos.textContent = `At ${r.x}, ${r.y}. Drag it to move it.`
  el.append(pos)

  if (type === 'entrance') {
    el.append(
      field(
        'Id',
        textInput(
          r.id,
          edit((v) => (r.id = slug(v) || r.id)),
        ),
      ),
    )
  } else if (type === 'person') {
    el.append(
      field(
        'Name',
        textInput(
          r.name,
          edit((v) => {
            for (const line of r.lines || [])
              if (line.speaker === r.name) line.speaker = v
            r.name = v
          }),
        ),
      ),
      field(
        'Id',
        textInput(
          r.id,
          edit((v) => (r.id = slug(v) || r.id)),
        ),
      ),
      field(
        'Looks like',
        selectInput(
          r.sprite,
          PEOPLE_SPRITES.map((s) => [s, s]),
          edit((v) => (r.sprite = v)),
        ),
      ),
    )
    const ta = document.createElement('textarea')
    ta.value = (r.lines || [])
      .map((l) =>
        l.speaker && l.speaker !== r.name ? `${l.speaker}: ${l.text}` : l.text,
      )
      .join('\n')
    ta.addEventListener('change', () => {
      pushUndo()
      r.lines = ta.value
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => {
          const m = s.match(/^([A-Z][\w’' -]{0,23}):\s+(.+)$/)
          return m
            ? { speaker: m[1], text: m[2] }
            : { speaker: r.name, text: s }
        })
    })
    el.append(field('What they say (one line per speech)', ta))
    const p = document.createElement('p')
    p.className = 'hint'
    p.textContent = 'Start a line with “Kelvin: ” to have someone else answer.'
    el.append(p)
  } else if (type === 'exit') {
    const arrival = r.to?.town
      ? `town:${r.to.town}`
      : r.to?.at
        ? `at:${r.to.at}`
        : ''
    el.append(
      field(
        'Goes to',
        selectInput(
          r.to?.map || '',
          mapOptions(),
          edit((v) => (r.to = { map: v })),
        ),
      ),
      field(
        'Arriving at',
        selectInput(
          arrival,
          arrivalOptions(r.to?.map),
          edit((v) => {
            r.to = { map: r.to?.map || '' }
            if (v.startsWith('town:')) r.to.town = v.slice(5)
            if (v.startsWith('at:')) r.to.at = v.slice(3)
          }),
        ),
      ),
    )
    const pair = document.createElement('div')
    pair.className = 'pair'
    pair.append(
      textInput(
        r.w || 1,
        edit((v) => (r.w = Math.max(1, v | 0))),
        { type: 'number', min: 1 },
      ),
      textInput(
        r.h || 1,
        edit((v) => (r.h = Math.max(1, v | 0))),
        { type: 'number', min: 1 },
      ),
    )
    el.append(field('Size in tiles (width × height)', pair))
  } else if (type === 'town') {
    const target = MAPS[r.map]
    el.append(
      field(
        'Name',
        textInput(
          r.name,
          edit((v) => (r.name = v)),
        ),
      ),
      field(
        'Id',
        textInput(
          r.id,
          edit((v) => (r.id = slug(v) || r.id)),
        ),
      ),
      field(
        'Icon',
        selectInput(
          r.icon || 'town',
          [
            ['town', 'Walled town'],
            ['port', 'Port'],
            ['village', 'Village'],
            ['castle', 'Castle (capital)'],
            ['keep', 'Keep or fort'],
            ['elven', 'Elven spires'],
            ['gate', 'Mountain gate'],
            ['darkgate', 'Dark gate'],
            ['darktown', 'Dark city'],
            ['spire', 'Dark spire'],
          ],
          edit((v) => (r.icon = v)),
        ),
      ),
      field(
        'Town map',
        selectInput(
          r.map,
          mapOptions(
            r.map && !MAPS[r.map] ? [[r.map, `${r.map} (not built yet)`]] : [],
          ),
          edit((v) => (r.map = v)),
        ),
      ),
      field(
        'Walk in at',
        selectInput(
          r.entry || '',
          [
            ['', 'Its start point'],
            ...(target?.entrances || []).map((e) => [
              e.id,
              `Entrance “${e.id}”`,
            ]),
          ],
          edit((v) => (r.entry = v || undefined)),
        ),
      ),
    )
    const pair = document.createElement('div')
    pair.className = 'pair'
    pair.append(
      textInput(
        r.exitAt?.x,
        edit((v) => (r.exitAt = { ...r.exitAt, x: v })),
        { type: 'number' },
      ),
      textInput(
        r.exitAt?.y,
        edit((v) => (r.exitAt = { ...r.exitAt, y: v })),
        { type: 'number' },
      ),
    )
    el.append(field('Party comes out at (x, y)', pair))
    const p = document.createElement('p')
    p.className = 'hint'
    p.textContent =
      'The dashed gold square on the map shows where the party comes out.'
    el.append(p)
  } else if (type === 'prop') {
    el.append(
      field(
        'What it is',
        selectInput(
          r.kind,
          Object.entries(PROPS).map(([k, d]) => [k, d.name]),
          edit((v) => (r.kind = v)),
        ),
      ),
      field(
        'Facing',
        selectInput(
          r.flip ? 'left' : 'right',
          [
            ['right', 'Right (as drawn)'],
            ['left', 'Left (mirrored)'],
          ],
          edit((v) => (r.flip = v === 'left')),
        ),
      ),
    )
    const p = document.createElement('p')
    p.className = 'hint'
    p.textContent = 'You can’t walk through the tiles it covers.'
    el.append(p)
  } else if (type === 'area') {
    el.append(
      field(
        'Name',
        textInput(
          r.name,
          edit((v) => (r.name = v || r.name)),
        ),
      ),
      field(
        'Kind',
        selectInput(
          r.kind || 'district',
          [
            ['district', 'District (a part of town)'],
            ['place', 'Building or place'],
          ],
          edit((v) => (r.kind = v)),
        ),
      ),
    )
    const pair = document.createElement('div')
    pair.className = 'pair'
    pair.append(
      textInput(
        r.w,
        edit((v) => (r.w = Math.max(1, v | 0))),
        { type: 'number', min: 1 },
      ),
      textInput(
        r.h,
        edit((v) => (r.h = Math.max(1, v | 0))),
        { type: 'number', min: 1 },
      ),
    )
    el.append(field('Size in tiles (width × height)', pair))
    const p = document.createElement('p')
    p.className = 'hint'
    p.textContent =
      'The name appears when the party walks in. Where areas overlap, the smallest wins, so a building inside a district shows its own name.'
    el.append(p)
  } else if (type === 'herb') {
    const p = document.createElement('p')
    p.className = 'hint'
    p.textContent = 'Picked herbs stay picked in a save, by this id: ' + r.id
    el.append(p)
  }

  if (type !== 'spawn') {
    const act = document.createElement('div')
    act.className = 'actions'
    act.append(
      button('Delete', () => deleteMarker(selected), 'danger'),
      button('Done', () => select(null)),
    )
    el.append(act)
  }
}

function slug(v) {
  return String(v || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
}

function resize(w, h) {
  w = Math.max(4, Math.min(1200, w | 0))
  h = Math.max(4, Math.min(1200, h | 0))
  if (w === doc.width && h === doc.height) return
  pushUndo()
  const ground = grid(w, h, 'grass')
  const roof = grid(w, h, null)
  for (let y = 0; y < Math.min(h, doc.height); y++)
    for (let x = 0; x < Math.min(w, doc.width); x++) {
      ground[y][x] = doc.ground[y][x]
      roof[y][x] = doc.roof[y][x]
    }
  doc.ground = ground
  doc.roof = roof
  doc.width = w
  doc.height = h
  const keep = (m) => m.x < w && m.y < h
  for (const k of [
    'entrances',
    'exits',
    'npcs',
    'pickups',
    'towns',
    'areas',
    'props',
  ])
    doc[k] = doc[k].filter(keep)
  if (doc.spawn && !keep(doc.spawn)) doc.spawn = { x: 0, y: 0 }
  renderProps()
  fitView()
}

// ---- Status bar -------------------------------------------------------------------
function updateHoverStatus() {
  const what =
    layer === 'markers'
      ? `Markers · ${MARKERS.find((m) => m.id === markerTool)?.name}`
      : `${layer === 'roof' ? 'Roofs' : 'Ground'} · ${tool[0].toUpperCase() + tool.slice(1)} · ${
          brush[layer] ? TERRAIN[brush[layer]].name : 'No roof'
        }`
  $('status-tool').innerHTML = `<strong>${what}</strong>`
  if (!doc || !hover || !inside(hover.x, hover.y)) {
    $('status-hover').textContent = ''
    return
  }
  const g = TERRAIN[doc.ground[hover.y][hover.x]]
  const r = doc.roof[hover.y][hover.x]
  $('status-hover').textContent =
    `${hover.x}, ${hover.y} · ${g.name}${r ? ' · under ' + TERRAIN[r].name.toLowerCase() : ''}`
}

// ---- Files ------------------------------------------------------------------------
function fillMapList() {
  const s = $('open-map')
  s.replaceChildren()
  const first = document.createElement('option')
  first.value = ''
  first.textContent = 'Open a map…'
  s.append(first)
  for (const m of Object.values(MAPS).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    const o = document.createElement('option')
    o.value = m.id
    o.textContent = `${m.name} (${m.id})`
    s.append(o)
  }
  s.value = ''
}

function open(json) {
  doc = fromJson(json)
  overviewDirty = true
  loadedId = doc.id
  undoStack.length = 0
  redoStack.length = 0
  selected = null
  dirty = false
  updateButtons()
  renderProps()
  fitView()
  document.title = `${doc.name} · Elementia map editor`
  try {
    localStorage.setItem('elementia-editor-last', doc.id)
  } catch {}
}

function okToLeave() {
  return (
    !dirty ||
    confirm('This map has changes that aren’t saved. Carry on anyway?')
  )
}

async function save() {
  if (!doc) return
  if (!doc.spawn)
    toast('No start point yet: add one on the Markers layer.', true)
  const json = toJson(doc)
  if (!CAN_SAVE)
    return download(
      json,
      'Saving needs `npm run dev`, so the map was downloaded instead.',
    )
  try {
    const res = await fetch('/__maps', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: json.id, map: json }),
    })
    const out = await res.json()
    if (!res.ok) throw new Error(out.error || res.statusText)
    loadedId = doc.id
    dirty = false
    updateButtons()
    renderProps()
    toast(`Saved to ${out.file}. It’s in the game now.`)
  } catch (err) {
    toast(`Couldn’t save: ${err.message}`, true)
  }
}

function download(json, message) {
  const blob = new Blob([JSON.stringify(json, null, 2) + '\n'], {
    type: 'application/json',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${json.id}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  toast(message || `Downloaded ${json.id}.json`)
}

function newMapDialog() {
  const box = $('modal-box')
  box.replaceChildren()
  const h = document.createElement('h2')
  h.textContent = 'New map'
  const name = textInput('Saltcombe', () => {})
  const id = textInput('saltcombe', () => {})
  name.addEventListener('input', () => (id.value = slug(name.value)))
  const kind = selectInput(
    'town',
    [
      ['town', 'Town (full size)'],
      ['world', 'World (half size)'],
    ],
    () => {},
  )
  const w = textInput(40, () => {}, { type: 'number', min: 4 })
  const hh = textInput(30, () => {}, { type: 'number', min: 4 })
  const pair = document.createElement('div')
  pair.className = 'pair'
  pair.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px'
  pair.append(w, hh)
  const fill = selectInput(
    'grass',
    GROUND.map(([n, t]) => [n, t.name]),
    () => {},
  )
  const act = document.createElement('div')
  act.className = 'actions'
  act.append(
    button('Cancel', closeModal),
    button(
      'Create',
      () => {
        const newId = slug(id.value)
        if (!newId) return toast('Give the map an id.', true)
        if (
          MAPS[newId] &&
          !confirm(
            `${newId} already exists. Start a new map with the same id anyway? Saving would replace it.`,
          )
        )
          return
        closeModal()
        open(
          toJson(
            blankDoc({
              id: newId,
              name: name.value.trim() || newId,
              kind: kind.value,
              width: Math.max(4, Math.min(1200, Number(w.value) | 0)),
              height: Math.max(4, Math.min(1200, Number(hh.value) | 0)),
              fill: fill.value,
            }),
          ),
        )
        loadedId = null
        dirty = true
        updateButtons()
      },
      'primary',
    ),
  )
  box.append(
    h,
    field('Name', name),
    field('Id (the file name)', id),
    field('Kind', kind),
    field('Size (width × height)', pair),
    field('Fill with', fill),
    act,
  )
  $('modal').hidden = false
  name.focus()
}
function closeModal() {
  $('modal').hidden = true
}

let toastTimer = null
function toast(message, isError = false) {
  const t = $('toast')
  t.textContent = message
  t.className = 'toast' + (isError ? ' error' : '')
  t.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (t.hidden = true), 3200)
}

function updateButtons() {
  $('undo').disabled = !undoStack.length
  $('redo').disabled = !redoStack.length
  $('save').textContent = dirty ? 'Save •' : 'Save'
  if (doc)
    document.title = `${dirty ? '• ' : ''}${doc.name} · Elementia map editor`
}

// ---- Wiring ---------------------------------------------------------------------------
for (const b of $('layers').children)
  b.addEventListener('click', () => setLayer(b.dataset.layer))
for (const b of $('tools').children)
  b.addEventListener('click', () => setTool(b.dataset.tool))
$('brush-size').addEventListener('input', (e) =>
  setBrushSize(Number(e.target.value)),
)
$('show-grid').addEventListener('change', (e) => {
  showGrid = e.target.checked
  requestDraw()
})
$('roof-view').addEventListener('change', (e) => {
  roofView = e.target.value
  requestDraw()
})
$('undo').addEventListener('click', undo)
$('redo').addEventListener('click', redo)
$('save').addEventListener('click', save)
$('download').addEventListener('click', () => doc && download(toJson(doc)))
$('new-map').addEventListener('click', () => okToLeave() && newMapDialog())
$('open-map').addEventListener('change', (e) => {
  const id = e.target.value
  e.target.value = ''
  if (id && MAPS[id] && okToLeave()) open(MAPS[id])
})
$('open-file').addEventListener(
  'click',
  () => okToLeave() && $('file-input').click(),
)
$('file-input').addEventListener('change', async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    const json = JSON.parse(await file.text())
    if (!Array.isArray(json.rows) || !json.width || !json.height)
      throw new Error('not a map')
    open(json)
    toast(`Opened ${file.name}`)
  } catch {
    toast('That file isn’t an Elementia map.', true)
  }
})
$('modal').addEventListener(
  'click',
  (e) => e.target === $('modal') && closeModal(),
)
addEventListener('resize', requestDraw)
addEventListener('beforeunload', (e) => {
  if (dirty) e.preventDefault()
})

fillMapList()
renderPalette()
setTool('brush')
let startId = 'port-halcyon'
try {
  startId = localStorage.getItem('elementia-editor-last') || startId
} catch {}
const start = MAPS[startId] || MAPS['port-halcyon'] || Object.values(MAPS)[0]
if (start) open(start)
if (!CAN_SAVE)
  toast('Running without `npm run dev`: Save will download the map instead.')

// Handy in the browser console (and for automated tests)
window.elementiaEditor = {
  get doc() {
    return doc
  },
  view,
  toJson: () => toJson(doc),
}
