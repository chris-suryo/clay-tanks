import test from 'node:test'
import assert from 'node:assert/strict'
// @ts-expect-error plain JavaScript, as Vercel runs it
import { makeRoom } from '../api/room.js'
const id = (n: number) => n.toString(16).padStart(32, '0')
function api() {
  const data = new Map<string, string>()
  const store = {
    get: async (k: string) => (data.has(k) ? JSON.parse(data.get(k)!) : null),
    set: async (k: string, v: unknown, { ttl }: { ttl: number }) => void (assert.ok(ttl > 0), data.set(k, JSON.stringify(v))),
    delete: async (k: string) => void data.delete(k),
  }
  const room = makeRoom(store)
  const call = async (req: object) => {
    const out: { status: number; body?: any } = { status: 200 }
    const res = { setHeader() {}, status: (n: number) => ((out.status = n), res), end: () => {}, json: (v: any) => void (out.body = v) }
    await room({ query: {}, headers: {}, ...req }, res)
    return out
  }
  return {
    data,
    get: (query: object) => call({ method: 'GET', query }),
    post: (body: unknown, origin = 'https://game.test') => call({ method: 'POST', body, headers: { origin, host: 'game.test' } }),
  }
}
test('a room introduces a guest to its host', async () => {
  const a = api(),
    { code, key } = (await a.post({ op: 'open' })).body
  assert.match(code, /^[BCDFGHJKMNPQRTVWXZ]{4}$/)
  assert.ok(![...a.data.values()].some((v) => v.includes(key)), 'the key is not stored as it is')
  assert.equal((await a.get({ code, id: id(1) })).status, 204)
  assert.equal((await a.post({ op: 'knock', code, id: id(1), offer: 'v=0 one' })).status, 204)
  await a.post({ op: 'knock', code, id: id(2), offer: 'v=0 two' })
  await a.post({ op: 'knock', code, id: id(1), offer: 'v=0 again' })
  assert.deepEqual((await a.get({ code, key })).body.knocks, [{ id: id(2), offer: 'v=0 two' }, { id: id(1), offer: 'v=0 again' }])
  await a.post({ op: 'answer', code, key, id: id(1), answer: 'v=0 yes' })
  await a.post({ op: 'answer', code, key, id: id(2), full: true })
  assert.deepEqual((await a.get({ code, id: id(1) })).body, { answer: 'v=0 yes' })
  assert.deepEqual((await a.get({ code, id: id(2) })).body, { full: true })
  // The same knock again must not lose the answer. A new one starts over.
  await a.post({ op: 'knock', code, id: id(1), offer: 'v=0 again' })
  assert.equal((await a.get({ code, id: id(1) })).status, 200)
  await a.post({ op: 'knock', code, id: id(1), offer: 'v=0 new' })
  assert.equal((await a.get({ code, id: id(1) })).status, 204)
  assert.equal((await a.post({ op: 'close', code, key })).status, 204)
  assert.equal((await a.post({ op: 'knock', code, id: id(1), offer: 'v=0' })).status, 404)
})
test('only the host can read, answer or close a room', async () => {
  const a = api(),
    { code } = (await a.post({ op: 'open' })).body
  await a.post({ op: 'knock', code, id: id(1), offer: 'v=0 one' })
  for (const key of [id(9), '', 'x', ['a'], undefined]) {
    assert.ok((await a.get({ code, key })).status >= 400)
    assert.equal((await a.post({ op: 'answer', code, key, id: id(1), answer: 'v=0' })).status, 404)
    assert.equal((await a.post({ op: 'close', code, key })).status, 404)
  }
})
test('a room refuses other sites and bad requests', async () => {
  const a = api()
  assert.equal((await a.post({ op: 'open' }, 'https://elsewhere.test')).status, 403)
  const { code } = (await a.post({ op: 'open' })).body
  for (const body of [null, 'x', {}, { op: 'knock', code }, { op: 'knock', code, id: id(1), offer: 'no' }, { op: 'knock', code, id: id(1), offer: 'v=0' + 'x'.repeat(20000) }, { op: 'knock', code: '../x', id: id(1), offer: 'v=0' }])
    assert.equal((await a.post(body)).status, 400)
  for (let n = 1; n < 30; n++) await a.post({ op: 'knock', code, id: id(n), offer: 'v=0' })
  assert.equal(JSON.parse(a.data.get('knocks' + code)!).length, 8)
  assert.deepEqual((await a.get({ check: '1' })).body, { store: true, region: 'local' })
})
