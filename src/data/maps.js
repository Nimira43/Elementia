// Every map in src/data/maps is picked up automatically, so a map saved from
// the editor is in the game straight away.
const files = import.meta.glob('./maps/*.json', {
  eager: true,
  import: 'default',
})

export const MAPS = Object.fromEntries(
  Object.values(files).map((json) => [json.id, json]),
)
