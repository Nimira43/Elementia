import { PARTY, STARTING_PARTY } from './data/party.js'
import { MAPS } from './data/maps.js'

// The save holds only what changes (who is in the party, their HP and MP, where
// they are, what has happened). Stats come from the data files, so balancing
// changes still apply to old saves.
export function newGame() {
  const map = MAPS['halcyon-road']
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
  }
}

// Full party members: data-file stats merged with the saved HP and MP
export function partyMembers(state) {
  return state.party.map((p) => ({ ...PARTY[p.id], ...p }))
}
