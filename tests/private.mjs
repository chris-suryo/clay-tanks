class BlobNotFoundError extends Error {}
// node --experimental-test-module-mocks tests/private.mjs
import { mock } from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
const db = new Map()
mock.module('@vercel/blob', {
  namedExports: {
    BlobNotFoundError,
    put: async (p, v, o) => {
      assert.equal(o.access, 'private')
      if (db.has(p)) throw Error()
      db.set(p, v)
    },
    get: async (p) => ({ stream: db.get(p) }),
    head: async (p) => {
      if (!db.has(p)) throw new BlobNotFoundError()
    },
    list: async ({ prefix }) => ({
      blobs: [...db.keys()].filter((p) => p.startsWith(prefix)).map((pathname) => ({ pathname })),
    }),
  },
})
const { default: handler } = await import('../api/attempt.js')
const secret = () => randomBytes(32).toString('hex')
const admin = (process.env.CLAY_REVIEW = secret()),
  device = secret()
process.env.BLOB_READ_WRITE_TOKEN = 'stub'
const row = {
  stage: 25,
  id: randomUUID(),
  ticks: 100,
  mode: 'practice',
  result: 'hit',
  shots: 2,
  kills: 1,
  self: 0,
  friendly: 0,
  stationary: 1,
  mines: 0,
  bankHits: 0,
  enemyShots: 3,
}
const call = (token, method = 'POST', body = row) =>
  handler(
    {
      body,
      method,
      query: body === null ? { access: 'practice' } : {},
      headers: { origin: 'https://clay-tanks.vercel.app', authorization: 'Bearer ' + token },
    },
    { setHeader() {}, status: (n) => ({ end: () => n }), json: (x) => x },
  )
assert.equal(await call(''), 401)
assert.equal(await call(device), 403)
assert.equal(await call(device, 'POST', null), 403)
assert.equal(
  await call(admin, 'PUT', {
    approve: createHash('sha256').update(device).digest('hex').slice(0, 24),
  }),
  204,
)
assert.equal(await call(device, 'POST', { ...row, kills: 8 }), 400)
assert.equal(await call(device, 'POST', { ...row, stage: 26 }), 400)
assert.equal(await call(device, 'POST', { ...row, name: 'x' }), 400)
assert.equal(await call(device, 'POST', null), 204)
assert.equal(await call(device), 204)
assert.equal(await call(device, 'POST', null), 204)
assert.equal(await call(device), 204)
assert.equal(await call(device, 'GET'), 403)
assert.equal((await call(admin, 'GET')).rows.length, 1)
const detail = {
  dev: true,
  device: 'keys',
  phases: [20, 30, 40],
  inCover: 4,
  near: 1,
  boss: 3,
  byType: { king: 3 },
}
assert.equal(await call(device, 'POST', { ...row, detail, id: randomUUID() }), 204)
assert.equal(
  await call(device, 'POST', { ...row, detail, build: '1.4.3-abc12345', id: randomUUID() }),
  204,
)
assert.equal(await call(device, 'POST', { ...row, detail, build: 'invalid', id: randomUUID() }), 400)
for (const bad of [{ boss: 4 }, { user: 'abc' }, { byType: { other: 3 } }, { phases: [45, 35, 55] }])
  assert.equal(await call(device, 'POST', { ...row, detail: { ...detail, ...bad } }), 400)
console.log('PASS private API mock')
