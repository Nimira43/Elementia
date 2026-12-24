// Fixed-step game loop: logic runs at 60 updates a second, drawing once per frame
const STEP = 1000 / 60

export function startLoop(game) {
  let last = performance.now()
  let acc = 0

  function frame(now) {
    acc += Math.min(250, now - last)
    last = now
    while (acc >= STEP) {
      game.scenes.update(STEP / 1000)
      game.input.endFrame()
      acc -= STEP
    }
    game.scenes.draw(game.ctx)
    requestAnimationFrame(frame)
  }

  requestAnimationFrame(frame)
}
