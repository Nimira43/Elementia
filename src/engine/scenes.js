// A scene is a function (game, params) that returns { update(dt), draw(ctx) }
export function createScenes(game) {
  let current = null

  return {
    set(scene, params = {}) {
      current = scene(game, params)
    },
    update(dt) {
      current?.update(dt)
    },
    draw(ctx) {
      current?.draw(ctx)
    },
  }
}
