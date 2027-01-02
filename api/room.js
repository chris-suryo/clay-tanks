// Introduces two browsers to each other. A room is a four-letter code with a
// short life. It carries connection offers only, never game traffic.
import { getCache } from '@vercel/functions'
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
// No vowels, so a code never spells a word, and nothing that looks alike.
const letters = 'BCDFGHJKMNPQRTVWXZ',
  life = 15 * 60,
  most = 8
const code = (v) => typeof v === 'string' && /^[BCDFGHJKMNPQRTVWXZ]{4}$/.test(v)
const token = (v) => typeof v === 'string' && /^[a-f0-9]{32}$/.test(v)
const sdp = (v) => typeof v === 'string' && v.startsWith('v=0') && v.length <= 12000
const digest = (v) => createHash('sha256').update(v).digest('hex')
export function makeRoom(store) {
  const put = (key, value) => store.set(key, value, { ttl: life })
  const owned = async (id, key) => {
    if (!code(id) || !token(key)) return
    const room = await store.get('room' + id)
    return room && timingSafeEqual(Buffer.from(room.key), Buffer.from(digest(key))) ? room : undefined
  }
  return async function room(req, res) {
    res.setHeader('Cache-Control', 'private, no-store')
    const end = (n) => res.status(n).end(),
      q = req.query ?? {},
      b = req.body
    try {
      if (req.method === 'GET') {
        if (q.check === '1') {
          // Proves that codes can be stored here, without opening a room.
          const key = 'check' + randomBytes(8).toString('hex')
          await store.set(key, 1, { ttl: 30 })
          return res.json({ store: (await store.get(key)) === 1, region: process.env.VERCEL_REGION ?? 'local' })
        }
        if (q.key !== undefined) {
          // The host asks who is waiting. Asking also keeps the room open.
          if (!(await owned(q.code, q.key))) return end(404)
          const knocks = (await store.get('knocks' + q.code)) ?? []
          if (q.keep === '1') await put('room' + q.code, { key: digest(q.key) })
          return res.json({ knocks })
        }
        if (!code(q.code) || !token(q.id)) return end(400)
        const answer = await store.get('answer' + q.code + q.id)
        return answer ? res.json(answer) : end(204)
      }
      if (req.method !== 'POST') return end(405)
      const origin = req.headers.origin
      if (!origin || new URL(origin).host !== req.headers.host) return end(403)
      if (!b || typeof b !== 'object') return end(400)
      if (b.op === 'open') {
        for (let i = 0; i < 6; i++) {
          const id = Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')
          if (await store.get('room' + id)) continue
          const key = randomBytes(16).toString('hex')
          await put('room' + id, { key: digest(key) })
          await store.delete('knocks' + id)
          return res.json({ code: id, key })
        }
        return end(503)
      }
      if (b.op === 'knock') {
        if (!code(b.code) || !token(b.id) || !sdp(b.offer)) return end(400)
        if (!(await store.get('room' + b.code))) return end(404)
        const all = (await store.get('knocks' + b.code)) ?? [],
          old = all.filter((k) => k.id !== b.id)
        // The same knock again keeps its answer.
        if (!all.some((k) => k.id === b.id && k.offer === b.offer)) await store.delete('answer' + b.code + b.id)
        await put('knocks' + b.code, [...old.slice(1 - most), { id: b.id, offer: b.offer }])
        return end(204)
      }
      if (b.op === 'answer') {
        if (!(await owned(b.code, b.key))) return end(404)
        if (!token(b.id) || (b.full !== true && !sdp(b.answer))) return end(400)
        await put('answer' + b.code + b.id, b.full === true ? { full: true } : { answer: b.answer })
        return end(204)
      }
      if (b.op === 'close') {
        if (!(await owned(b.code, b.key))) return end(404)
        await store.delete('room' + b.code)
        await store.delete('knocks' + b.code)
        return end(204)
      }
      return end(400)
    } catch {
      return end(503)
    }
  }
}
export default (req, res) => makeRoom(getCache({ namespace: 'clay-tanks' }))(req, res)
