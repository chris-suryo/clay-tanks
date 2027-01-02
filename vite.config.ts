import { readFileSync } from 'node:fs'
import { defineConfig, type Connect } from 'vite'
// Room codes work on this computer too, kept in memory. Vercel runs the same file.
const rooms: Connect.NextHandleFunction = async (req, res, next) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  if (url.pathname !== '/api/room') return next()
  // @ts-expect-error plain JavaScript, as Vercel runs it
  const { default: room } = await import('./api/room.js')
  let text = ''
  for await (const part of req) text += part
  let body
  try {
    body = text && JSON.parse(text)
  } catch {
    body = undefined
  }
  const reply = Object.assign(res, {
    status: (code: number) => Object.assign(res, { statusCode: code }),
    json: (value: object) => {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(value))
    },
  })
  await room(Object.assign(req, { query: Object.fromEntries(url.searchParams), body }), reply)
}
export default defineConfig({
  plugins: [
    {
      name: 'rooms',
      configureServer: (s) => void s.middlewares.use(rooms),
      configurePreviewServer: (s) => void s.middlewares.use(rooms),
    },
  ],
  define: {
    __VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version),
    __BUILD_ID__: JSON.stringify(
      process.env.VERCEL_GIT_COMMIT_SHA?.match(/^[a-f0-9]{8}/)?.[0] ?? 'local',
    ),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
})
