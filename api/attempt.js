import { put, get, list, head, BlobNotFoundError } from '@vercel/blob'
import { createHash, timingSafeEqual } from 'node:crypto'

const fields = [
  'ticks',
  'shots',
  'kills',
  'self',
  'friendly',
  'stationary',
  'mines',
  'bankHits',
  'enemyShots',
]
const keys = [...fields, 'mode', 'id', 'result', 'stage'].sort().join(',')
function validDetail(r) {
  const v = r.detail
  if (!v || Object.keys(v).sort().join(',') !== 'boss,byType,dev,device,inCover,near,phases')
    return false
  const count = (n) => Number.isSafeInteger(n) && n >= 0 && n <= r.ticks
  return (
    typeof v.dev === 'boolean' &&
    ['pad', 'touch', 'keys'].includes(v.device) &&
    Array.isArray(v.phases) &&
    v.phases.length === 3 &&
    v.phases.every(count) &&
    v.phases.reduce((a, b) => a + b, 0) <= r.ticks &&
    count(v.boss) &&
    v.boss <= (r.stage === 25 ? 3 : 0) &&
    count(v.near) &&
    count(v.inCover) &&
    v.byType &&
    typeof v.byType === 'object' &&
    !Array.isArray(v.byType) &&
    Object.entries(v.byType).every(
      ([k, n]) =>
        [
          'brown',
          'amber',
          'plum',
          'mint',
          'red',
          'coal',
          'ivory',
          'gold',
          'guard',
          'oracle',
          'warden',
          'viper',
          'king',
        ].includes(k) && count(n),
    ) &&
    Object.values(v.byType).reduce((a, b) => a + b, 0) === r.enemyShots
  )
}
export function valid(r) {
  return (
    !!r &&
    Object.keys(r)
      .filter((k) => k !== 'detail' && k !== 'build')
      .sort()
      .join(',') === keys &&
    (!('build' in r) ||
      (typeof r.build === 'string' &&
        /^\d{1,3}\.\d{1,3}\.\d{1,3}-(?:[a-f0-9]{8}|local)$/.test(r.build))) &&
    (!('detail' in r) || validDetail(r)) &&
    typeof r.id === 'string' &&
    /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(r.id) &&
    Number.isInteger(r.stage) &&
    r.stage >= 1 &&
    r.stage <= 25 &&
    ['classic', 'practice'].includes(r.mode) &&
    ['hit', 'over', 'clear', 'victory'].includes(r.result) &&
    fields.every((k) => Number.isSafeInteger(r[k]) && r[k] >= 0 && r[k] <= 1e7) &&
    r.ticks > 0 &&
    r.stationary <= r.ticks &&
    r.bankHits <= r.kills &&
    r.kills + r.self + r.friendly <= (r.stage === 25 ? 7 : 9)
  )
}
const options = { access: 'private', addRandomSuffix: false, contentType: 'application/json' }
export default async function attempt(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const end = (n) => res.status(n).end()
  const key = process.env.CLAY_REVIEW
  if (!key || !process.env.BLOB_READ_WRITE_TOKEN) return end(503)
  const token = req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
  if (!token) return end(401)
  const digest = (x) => createHash('sha256').update(x).digest()
  try {
    if (timingSafeEqual(digest(token), digest(key))) {
      if (req.method === 'PUT' && /^[a-f0-9]{24}$/.test(req.body?.approve)) {
        await put('paired/' + req.body.approve + '.json', '{}', {
          ...options,
          allowOverwrite: true,
        })
        return end(204)
      }
      if (req.method !== 'GET') return end(405)
      const page = await list({ prefix: 'attempts/', limit: 50, cursor: req.query.cursor })
      const rows = await Promise.all(
        page.blobs.map(async (b) => {
          const data = await get(b.pathname, { access: 'private', useCache: false })
          return { at: b.uploadedAt, ...(await new Response(data.stream).json()) }
        }),
      )
      return res.json({ rows, cursor: page.cursor })
    }
    if (req.method !== 'POST' || req.headers.origin !== 'https://clay-tanks.vercel.app') return end(403)
    const accessOnly = req.query.access === 'practice' && !req.body
    if (!accessOnly && !valid(req.body)) return end(400)
    const device = digest(token).toString('hex').slice(0, 24)
    try {
      await head('paired/' + device + '.json')
    } catch (e) {
      if (e instanceof BlobNotFoundError) return end(403)
      throw e
    }
    if (accessOnly) return end(204)
    const path = 'attempts/' + req.body.id + '.json'
    try {
      await put(path, JSON.stringify(req.body), options)
    } catch (e) {
      const existing = await get(path, { access: 'private', useCache: false })
      if (!existing || (await new Response(existing.stream).text()) !== JSON.stringify(req.body))
        throw e
    }
    return end(204)
  } catch {
    return end(503)
  }
}
