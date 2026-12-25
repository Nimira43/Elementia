// Development switches. Flip these while building and testing.
const params = new URLSearchParams(location.search)

export const CONFIG = {
  // Random battles on the overworld. The mechanism is in place but switched
  // off during development; add ?random to the address to try it.
  randomEncounters: params.has('random'),
}
