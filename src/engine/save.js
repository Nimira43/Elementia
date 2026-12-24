// Saving to the browser's local storage. Built in from day one, as agreed.
const KEY = 'elementia-save-v2' // v2: the bigger overworld map

export function saveGame(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, savedAt: Date.now() }))
    return true
  } catch {
    return false
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function hasSave() {
  return loadGame() !== null
}
