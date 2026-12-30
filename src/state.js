import { PARTY, STARTING_PARTY } from './data/party.js'
import { ITEMS, CARRY_PER_MEMBER } from './data/items.js'
import { MAPS } from './data/maps.js'

// The save holds only what changes (who is in the party, their HP and MP, where
// they are, what has happened). Stats come from the data files, so balancing
// changes still apply to old saves.
// A new game starts inside Reuel's forge, after dinner (see src/data/story.js)
export function newGame() {
  const map = MAPS['reuels-forge']
  return {
    version: 1,
    map: map.id,
    x: map.spawn.x,
    y: map.spawn.y,
    party: STARTING_PARTY.map((id) => ({
      id,
      hp: PARTY[id].maxHp,
      mp: PARTY[id].maxMp,
    })),
    cleared: {},
    picked: {}, // herbs and other pickups already taken
    bag: {}, // item id → how many
    flags: {}, // story so far: which scenes have played
    tint: 'evening', // night, evening or null (day); set by story scenes
  }
}

// Full party members: data-file stats merged with the saved HP and MP
export function partyMembers(state) {
  return state.party.map((p) => ({ ...PARTY[p.id], ...p }))
}

// ---- The shared bag -------------------------------------------------------
export const carryLimit = (state) => state.party.length * CARRY_PER_MEMBER

export function bagWeight(state) {
  let w = 0
  for (const [id, n] of Object.entries(state.bag)) w += ITEMS[id].weight * n
  return Math.round(w * 100) / 100
}

// Returns false (and adds nothing) if it would be too heavy
export function addItem(state, id, n = 1) {
  if (bagWeight(state) + ITEMS[id].weight * n > carryLimit(state) + 1e-9)
    return false
  state.bag[id] = (state.bag[id] || 0) + n
  return true
}

export function removeItem(state, id, n = 1) {
  state.bag[id] = (state.bag[id] || 0) - n
  if (state.bag[id] <= 0) delete state.bag[id]
}

export const herbHeal = (maxHp) => Math.ceil(maxHp * ITEMS.herb.heal)
