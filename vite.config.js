import { defineConfig } from 'vite'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const MAPS_DIR = resolve(__dirname, 'src/data/maps')
const SAFE_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/

// While `npm run dev` is running, the map editor saves straight into
// src/data/maps (no separate save server). The game picks the file up at once.
function mapEditorSaving() {
  const send = (res, code, body) => {
    res.statusCode = code
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(body))
  }
  return {
    name: 'elementia-map-editor',
    configureServer(server) {
      server.middlewares.use('/__maps', async (req, res) => {
        try {
          if (req.method === 'GET') {
            const files = (await readdir(MAPS_DIR)).filter((f) =>
              f.endsWith('.json'),
            )
            const maps = []
            for (const f of files) {
              const json = JSON.parse(
                await readFile(resolve(MAPS_DIR, f), 'utf8'),
              )
              maps.push({
                file: f,
                id: json.id,
                name: json.name,
                kind: json.kind,
              })
            }
            return send(res, 200, { maps })
          }
          if (req.method === 'POST') {
            let body = ''
            for await (const chunk of req) body += chunk
            const { id, map } = JSON.parse(body)
            if (!SAFE_NAME.test(id) || map?.id !== id)
              return send(res, 400, {
                error: 'Map id must be lower-case letters, numbers and dashes.',
              })
            const text = JSON.stringify(map, null, 2) + '\n'
            await writeFile(resolve(MAPS_DIR, `${id}.json`), text, 'utf8')
            return send(res, 200, {
              ok: true,
              file: `src/data/maps/${id}.json`,
            })
          }
          send(res, 405, { error: 'GET or POST only' })
        } catch (err) {
          send(res, 500, { error: String(err.message || err) })
        }
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [mapEditorSaving()],
  build: {
    chunkSizeWarningLimit: 1500, // the world map is about 1 MB (80 KB zipped)
    rollupOptions: {
      input: {
        game: resolve(__dirname, 'index.html'),
        editor: resolve(__dirname, 'editor.html'),
      },
    },
  },
})
