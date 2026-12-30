// Runs a story scene: a list of steps, one after another. A step is a small
// object such as { say: [...] }, { walk: 'tves', to: [4, 13] } or { wait: 1 }.
// An array inside { together: [...] } runs several things at once, and an
// array on its own is a sequence (handy inside together).
//
// The world object (the overworld scene) does the actual work: showing
// dialogue, moving people, fading, tinting and so on. Each step either
// happens straight away, or returns a function the runner checks every frame
// until it says the step is finished.
export function createScript(world) {
  let queue = null // steps still to run; null when nothing is running
  let current = null // the step being waited on
  let finished = null

  function begin(step) {
    if (Array.isArray(step)) return sequence(step)
    if (step.together) {
      const parts = step.together.map((s) => ({ poll: begin(s), done: false }))
      return (dt) => {
        for (const p of parts) if (!p.done) p.done = !p.poll || p.poll(dt)
        return parts.every((p) => p.done)
      }
    }
    if (step.say) {
      let done = false
      world.dialog.show(step.say, () => (done = true))
      return () => done
    }
    if (step.wait != null) {
      let t = 0
      return (dt) => (t += dt) >= step.wait
    }
    if (step.walk) return world.walk(step.walk, step.to, step.speed)
    if (step.fade) return world.fadeTo(step.fade)
    if (step.splash) return world.splash(step.splash)
    if (step.spawn) world.spawn(step.spawn, step)
    else if (step.remove) world.remove(step.remove)
    else if (step.place) world.place(step.place, step.at, step.flip)
    else if (step.face) world.face(step.face, step.left)
    else if (step.fall) world.setFallen(step.fall, true)
    else if (step.rise) world.setFallen(step.rise, false)
    else if (step.follow) world.setFollow(step.follow, true)
    else if (step.unfollow) world.setFollow(step.unfollow, false)
    else if (step.tint !== undefined) world.setTint(step.tint)
    else if (step.flag) world.setFlag(step.flag)
    else if (step.join) world.join(step.join)
    else if (step.toast) world.toast(step.toast)
    else if (step.caption) world.caption(step.caption, step.sub)
    else if (step.save) world.save()
    else if (step.travel) world.travel(step.travel, step.at)
    else throw new Error(`Unknown scene step: ${JSON.stringify(step)}`)
    return null
  }

  // A list of steps run in order, as one step
  function sequence(steps) {
    const inner = createScript(world)
    let done = false
    inner.start(steps, () => (done = true))
    return (dt) => {
      inner.update(dt)
      return done
    }
  }

  function next() {
    current = null
    while (queue && queue.length) {
      const poll = begin(queue.shift())
      if (poll && !poll(0)) {
        current = poll
        return
      }
    }
    if (queue) {
      queue = null
      const f = finished
      finished = null
      f?.()
    }
  }

  return {
    get running() {
      return queue !== null
    },
    start(steps, onDone) {
      queue = [...steps]
      finished = onDone
      next()
    },
    update(dt) {
      if (current && current(dt)) next()
    },
  }
}
