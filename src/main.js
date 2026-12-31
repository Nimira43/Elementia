import { createInput } from './engine/input.js'
import { createScenes } from './engine/scenes.js'
import { startLoop } from './engine/loop.js'
import { buildTileset } from './engine/tiles.js'
import { buildSprites } from './engine/sprites.js'
import { buildIcons } from './engine/icons.js'
import { buildProps } from './engine/props.js'
import { titleScene } from './scenes/title.js'

// The game is laid out on a 640 × 360 grid and scaled to fill the window.
// The canvas itself is drawn at full screen resolution, so pixel art stays
// blocky while text stays sharp.
const W = 640
const H = 360

const canvas = document.getElementById('game')
const ctx = canvas.getContext('2d')

const game = {
  W,
  H,
  canvas,
  ctx,
  input: createInput(canvas, W, H),
  tiles: buildTileset(),
  sprites: buildSprites(),
  icons: buildIcons(),
  props: buildProps(),
  state: null,
  // ?auto in the address bar lets the party fight by itself (handy for testing)
  autoBattle: new URLSearchParams(location.search).has('auto'),
}
game.scenes = createScenes(game)

function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H)
  const dpr = devicePixelRatio || 1
  const cssW = Math.floor(W * s)
  const cssH = Math.floor(H * s)
  canvas.style.width = `${cssW}px`
  canvas.style.height = `${cssH}px`
  canvas.width = Math.round(cssW * dpr)
  canvas.height = Math.round(cssH * dpr)
  // Resizing resets the context, so restore the scale and crisp sprites
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  ctx.imageSmoothingEnabled = false
}
addEventListener('resize', fit)
fit()
canvas.focus()

game.scenes.set(titleScene)
startLoop(game)

// Handy in the browser console while developing
window.elementia = game
