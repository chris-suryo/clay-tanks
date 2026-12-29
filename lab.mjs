// Optional single-process playtest host. Keep the data directory outside dist.
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, renameSync, existsSync, readdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const counters = process.env.CLAY_DATA || '.clay-stats-ten.json'
const token = process.env.CLAY_ADMIN || randomBytes(20).toString('hex')
const rooms = ['Split Rail', 'Salt Flats', 'Cut Through', 'Cold Storage', 'The Citadel','Crosswind','Salt Quarry','Switchback','Pinwheel','Black Guard']
const totals = existsSync(counters)
  ? JSON.parse(readFileSync(counters, 'utf8'))
  : rooms.map(() => ({ tries: 0, wins: 0, ticks: 0, shots: 0, kills: 0, self: 0, friendly: 0 }))
const types = {
  html: 'text/html',
  png:'image/png', webmanifest:'application/manifest+json',
  css: 'text/css',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  woff: 'font/woff',
  woff2: 'font/woff2',
  txt: 'text/plain',
}
const files = new Set(
  readdirSync('dist', { recursive: true }).filter((f) => Object.hasOwn(types, f.split('.').pop())),
)
let remaining = 180
setInterval(() => (remaining = 180), 60000).unref()
const http = createServer(async (req, res) => {
  function end(code, body = '', type = 'text/plain') {
    res.writeHead(code, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(body)
  }
  const path = req.url.split('?')[0]
  try {
    if (path === '/dashboard') {
      if (req.headers.authorization !== 'Basic ' + Buffer.from('tester:' + token).toString('base64')) {
        res.setHeader('WWW-Authenticate', 'Basic realm="Clay playtest"')
        return end(401)
      }
      const rows = totals
        .map(
          (r, i) =>
            '<tr><th>' +
            rooms[i] +
            '</th>' +
            [
              r.tries,
              r.wins,
              r.tries ? Math.round((100 * r.wins) / r.tries) + '%' : '—',
              r.tries ? (r.ticks / 120 / r.tries).toFixed(1) + 's' : '—',
              r.shots,
              r.kills,
              r.self,
              r.friendly,
            ]
              .map((x) => '<td>' + x + '</td>')
              .join('') +
            '</tr>',
        )
        .join('')
      return end(
        200,
        `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Clay Tanks · Playtest</title><style>body{margin:6vw;font:17px system-ui;background:#f4eddd;color:#37281e}table{border-collapse:collapse;width:100%}td,th{padding:14px;text-align:right;border-bottom:1px solid #dbbea8}th:first-child{text-align:left}thead{background:#883d22;color:white}small{color:#8a5131}</style><small>CLAY TANKS / ALPHA 2</small><h1>Playtest results</h1><p>Shared attempts across Classic and Practice. Refresh to update.</p><table><thead><tr><th>Mission<th>Attempts<th>Wins<th>Clear rate<th>Mean time<th>Shots<th>Player kills<th>Enemy self-hits<th>Friendly fire</tr></thead>${rows}</table>`,
        'text/html',
      )
    }
    if (path === '/api/attempt') {
      if (
        req.method !== 'POST' ||
        req.headers['content-type'] !== 'application/json' ||
        !['http://', 'https://'].some((s) => req.headers.origin === s + req.headers.host)
      )
        return end(403)
      if (--remaining < 0) return end(429)
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (body.length > 512) return end(413)
      }
      const r = JSON.parse(body)
      if (
        !r ||
        Object.keys(r).sort().join(',') !== 'friendly,kills,result,self,shots,stage,ticks' ||
        !['hit', 'clear', 'over', 'victory'].includes(r.result) ||
        !Number.isInteger(r.stage) ||
        r.stage < 1 ||
        r.stage > rooms.length
      )
        return end(400)
      const n = r.stage - 1,
        v = { ...totals[n] }
      for (const k of ['ticks', 'shots', 'kills', 'self', 'friendly']) {
        if (
          !Number.isSafeInteger(r[k]) ||
          r[k] < 0 ||
          r[k] > (k === 'ticks' ? 1e7 : k === 'shots' ? 1e5 : 8)
        )
          return end(400)
        v[k] += r[k]
      }
      v.tries++
      if (['clear', 'victory'].includes(r.result)) v.wins++
      const next = totals.slice()
      next[n] = v
      writeFileSync(counters + '.tmp', JSON.stringify(next), { mode: 0o600 })
      renameSync(counters + '.tmp', counters)
      totals[n] = v
      return end(204)
    }
    const file = path === '/' ? 'index.html' : path.slice(1)
    if (!files.has(file)) return end(404)
    return end(200, readFileSync('dist/' + file), types[file.split('.').pop()])
  } catch (e) {
    end(e instanceof SyntaxError ? 400 : 500)
  }
})
http.listen(Number(process.env.PORT || 4194), '127.0.0.1', () => {
  console.log('Game http://127.0.0.1:' + http.address().port + '/')
  console.log('Dashboard /dashboard • user tester • password ' + token)
})
