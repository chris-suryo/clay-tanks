// Optional single-process playtest host. Keep the data directory outside dist.
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, renameSync, existsSync, readdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
const counters = process.env.CLAY_DATA || '.clay-stats-private15.json'
const token = process.env.CLAY_ADMIN || randomBytes(20).toString('hex')
const rooms = [
  'Split Rail',
  'Salt Flats',
  'Cut Through',
  'Cold Storage',
  'The Citadel',
  'Crosswind',
  'Salt Quarry',
  'Switchback',
  'Pinwheel',
  'Black Guard',
  'Slide Rule',
  'Sight Lines',
  'Offset',
  'Crosshatch',
  'Master Plan',
]
const fields = {
  ticks: 1e7,
  shots: 1e5,
  kills: 9,
  self: 9,
  friendly: 9,
  mines: 1e5,
  stationary: 1e7,
  bankHits: 9,
  enemyShots: 1e5,
}
const modes = ['classic', 'practice']
const labels = modes.flatMap((mode) => rooms.map((room) => mode + ' · ' + room))
const { totals, ids } = existsSync(counters)
  ? JSON.parse(readFileSync(counters, 'utf8'))
  : {
      totals: labels.map(() => ({
        tries: 0,
        wins: 0,
        ...Object.fromEntries(Object.keys(fields).map((k) => [k, 0])),
      })),
      ids: [],
    }
const types = {
  png: 'image/png',
  webmanifest: 'application/manifest+json',
  html: 'text/html',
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
    if (
      req.headers.authorization !==
      'Basic ' + Buffer.from('tester:' + token).toString('base64')
    ) {
      res.setHeader('WWW-Authenticate', 'Basic realm="Clay playtest"')
      return end(401)
    }
    if (req.headers.host !== '127.0.0.1:' + http.address().port) return end(403)
    if (path === '/dashboard') {
      const rows = totals
        .map(
          (r, i) =>
            '<tr><th>' +
            labels[i] +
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
              r.mines,
              r.bankHits,
              r.enemyShots,
              r.ticks ? Math.round((100 * r.stationary) / r.ticks) + '%' : '—',
            ]
              .map((x) => '<td>' + x + '</td>')
              .join('') +
            '</tr>',
        )
        .join('')
      return end(
        200,
        `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Clay Tanks · Playtest</title><style>body{margin:6vw;font:17px system-ui;background:#f4eddd;color:#37281e}table{border-collapse:collapse;width:100%}td,th{padding:14px;text-align:right;border-bottom:1px solid #dbbea8}th:first-child{text-align:left}thead{background:#883d22;color:white}small{color:#8a5131}</style><small>CLAY TANKS / ALPHA 3.2</small><h1>Playtest results</h1><p>Shared attempts across Classic and Practice. Refresh to update.</p><table><thead><tr><th>Mission<th>Attempts<th>Wins<th>Clear rate<th>Mean time<th>Shots<th>Player kills<th>Enemy self-hits<th>Friendly fire<th>Mines<th>Bank kills<th>Enemy shots<th>Still</tr></thead>${rows}</table>`,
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
        Object.keys(r).sort().join(',') !==
          [...Object.keys(fields), 'id', 'mode', 'stage', 'result'].sort().join(',') ||
        typeof r.id !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(r.id) ||
        !modes.includes(r.mode) ||
        r.ticks < 1 ||
        r.stationary > r.ticks ||
        r.bankHits > r.kills ||
        !['hit', 'clear', 'over', 'victory'].includes(r.result) ||
        !Number.isInteger(r.stage) ||
        r.stage < 1 ||
        r.stage > rooms.length
      )
        return end(400)
      const n = modes.indexOf(r.mode) * rooms.length + r.stage - 1,
        v = { ...totals[n] }
      for (const k of Object.keys(fields)) {
        if (!Number.isSafeInteger(r[k]) || r[k] < 0 || r[k] > fields[k]) return end(400)
        v[k] += r[k]
      }
      if (ids.includes(r.id)) return end(204)
      v.tries++
      if (['clear', 'victory'].includes(r.result)) v.wins++
      const next = totals.slice()
      next[n] = v
      writeFileSync(
        counters + '.tmp',
        JSON.stringify({ totals: next, ids: [...ids.slice(-4095), r.id] }),
        { mode: 0o600 },
      )
      renameSync(counters + '.tmp', counters)
      ids.push(r.id)
      if (ids.length > 4096) ids.shift()
      totals[n] = v
      return end(204)
    }
    const file = path === '/' ? 'index.html' : path.slice(1)
    if (file === 'index.html')
      return end(
        200,
        readFileSync('dist/index.html', 'utf8').replace(
          '<head>',
          '<head><meta name="private-lab">',
        ),
        types.html,
      )
    if (!files.has(file)) return end(404)
    return end(200, readFileSync('dist/' + file), types[file.split('.').pop()])
  } catch (e) {
    end(e instanceof SyntaxError ? 400 : 500)
  }
})
http.listen(Number(process.env.PORT || 4194), '127.0.0.1', () => {
  console.log('Game http://127.0.0.1:' + http.address().port + '/')
  if (!process.env.CLAY_ADMIN && process.stdout.isTTY)
    console.log('Local lab user tester • temporary password ' + token)
})
