// Keyboard and mouse input, in the game's own 640 × 360 coordinates
const BLOCKED = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']

const norm = (key) => (key.length === 1 ? key.toLowerCase() : key)

export function createInput(canvas, W, H) {
  const down = new Set()
  const pressed = new Set()
  const mouse = { x: -1, y: -1, clicked: false, moved: false }

  addEventListener('keydown', (e) => {
    if (BLOCKED.includes(e.key)) e.preventDefault()
    const k = norm(e.key)
    if (!down.has(k)) pressed.add(k)
    down.add(k)
  })
  addEventListener('keyup', (e) => down.delete(norm(e.key)))
  addEventListener('blur', () => down.clear())

  function place(e) {
    const r = canvas.getBoundingClientRect()
    mouse.x = ((e.clientX - r.left) * W) / r.width
    mouse.y = ((e.clientY - r.top) * H) / r.height
  }
  canvas.addEventListener('mousemove', (e) => {
    place(e)
    mouse.moved = true
  })
  canvas.addEventListener('mousedown', (e) => {
    place(e)
    mouse.clicked = true
    canvas.focus()
  })

  return {
    mouse,
    down: (...keys) => keys.some((k) => down.has(k)),
    pressed: (...keys) => keys.some((k) => pressed.has(k)),
    confirm: () => pressed.has('Enter') || pressed.has(' '),
    cancel: () => pressed.has('Escape') || pressed.has('Backspace'),
    endFrame() {
      pressed.clear()
      mouse.clicked = false
      mouse.moved = false
    },
  }
}

// Arrow keys (or WASD) with key repeat, for moving cursors around menus and grids
export function createRepeater(input) {
  let held = null
  let wait = 0
  const DIRS = {
    ArrowUp: [0, -1],
    w: [0, -1],
    ArrowDown: [0, 1],
    s: [0, 1],
    ArrowLeft: [-1, 0],
    a: [-1, 0],
    ArrowRight: [1, 0],
    d: [1, 0],
  }

  return function step(dt) {
    for (const key of Object.keys(DIRS)) {
      if (input.pressed(key)) {
        held = key
        wait = 0.3
        return DIRS[key]
      }
    }
    if (held && input.down(held)) {
      wait -= dt
      if (wait <= 0) {
        wait = 0.08
        return DIRS[held]
      }
    } else {
      held = null
    }
    return null
  }
}
