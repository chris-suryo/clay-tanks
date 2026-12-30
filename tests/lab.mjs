import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('captures', { recursive: true })
const id = randomUUID()
const httpCredentials = { username: 'tester', password: id }
const host = spawn(process.execPath, ['lab.mjs'], {
  env: {
    ...process.env,
    PORT: '5596',
    CLAY_DATA: 'captures/' + randomUUID() + '.json',
    CLAY_ADMIN: id,
  },
})
const url = 'http://127.0.0.1:5596'
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ httpCredentials, viewport: { width: 1280, height: 720 } })
  const errors = [],
    posts = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (r.method() === 'POST') posts.push(r.postDataJSON())
  })
  const click = (a) => p.locator('[data-action=' + a + ']').click()
  await p.goto(url + '/?qa=1')
  await click('classic')
  await click('next')
  await p.keyboard.down('ArrowRight')
  await p.waitForFunction(() => qa.state().phase === 'play' && qa.state().tanks[0].x > 2.35)
  await p.keyboard.up('ArrowRight')
  await p.waitForFunction(() => qa.state().phase === 'hit')
  assert.equal(posts.length, 0)
  await p.reload()
  await click('settings')
  await click('tab-advanced')
  await click('lab')
  assert.equal(await p.locator('tbody tr').first().locator('td').first().innerText(), '1')
  await p.screenshot({ path: 'captures/playtest.png' })
  const download = p.waitForEvent('download')
  await click('export')
  await download
  await click('share')
  await click('settings')
  await click('back')
  await click('continue')
  await click('next')
  await p.context().setOffline(true)
  await p.waitForFunction(() => qa.state().phase === 'hit')
  const pending = () =>
    p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('clay.private.pending.')))
  assert.equal((await pending()).length, 1)
  const sent = p.waitForResponse((r) => r.url().endsWith('/api/attempt'))
  await p.context().setOffline(false)
  const r = await sent
  assert.equal(r.status(), 204)
  assert.equal(posts.length, 2)
  assert.deepEqual(posts[0], posts[1])
  assert.equal(posts[0].result, 'hit')
  assert.equal((await fetch(url + '/dashboard')).status, 401)
  assert.equal((await fetch(url + '/api/attempt', { method: 'POST' })).status, 401)
  const post = async (data, origin = url) =>
    (
      await fetch(url + '/api/attempt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: origin,
          Authorization: 'Basic ' + Buffer.from('tester:' + id).toString('base64'),
        },
        body: JSON.stringify(data),
      })
    ).status
  assert.equal(await post(posts[0]), 204)
  assert.equal(await post(posts[0], 'https://example.com'), 403)
  for (const patch of [
    { id: 'test' },
    { stage: 0 },
    { stage: 16 },
    { ticks: -1 },
    { stationary: 1e7 },
    { mode: 'other' },
    { name: 'unexpected' },
    { shots: 1.1 },
  ])
    assert.equal(await post({ ...posts[0], ...patch }), 400)
  assert.equal(await post({ text: 'x'.repeat(600) }), 413)
  assert.equal((await pending()).length, 0)
  const admin = await b.newPage({ httpCredentials: { username: 'tester', password: id } })
  await admin.goto(url + '/dashboard')
  assert.equal(await admin.locator('tbody tr').first().locator('td').first().innerText(), '1')
  await admin.screenshot({ path: 'captures/dashboard.png' })
  await p.reload()
  await click('settings')
  await click('tab-advanced')
  await click('lab')
  assert.equal(await p.locator('[data-action=share]').textContent(), 'Stop sync')
  await click('settings')
  await click('back')
  await click('continue')
  await click('next')
  await p.context().setOffline(true)
  await p.waitForFunction(() => qa.state().phase === 'over')
  assert.equal((await pending()).length, 1)
  await p.route('**/api/attempt', (route) => route.abort())
  await p.context().setOffline(false)
  await p.reload()
  await click('settings')
  await click('tab-advanced')
  await click('lab')
  assert.equal((await pending()).length, 1)
  await click('share')
  assert.equal((await pending()).length, 0)
  assert.equal(await p.locator('[data-action=share]').textContent(), 'Enable sync')
  await click('erase')
  assert.equal(await p.locator('tbody tr').first().locator('td').first().innerText(), '0')
  const m = await b.newPage({
    httpCredentials,
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  await m.goto(url)
  const tap = (a) => m.locator('[data-action=' + a + ']').tap()
  await tap('settings')
  await tap('tab-advanced')
  await tap('lab')
  await m.screenshot({ path: 'captures/mobile-lab.png' })
  await tap('settings')
  await tap('back')
  await tap('classic')
  await tap('next')
  await m.locator('#field.playing').waitFor()
  await m.touchscreen.tap(685, 130)
  await m.screenshot({ path: 'captures/mobile-play.png' })
  await m.locator('[data-action=pause]').tap()
  assert.equal(await m.evaluate(() => scrollY), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS held arrow through countdown, automatic local history, export, no POST before consent, one shared hit, dashboard auth & counts, persistent consent and revocation, erase, touch settings, shot gesture and pause.',
  )
} finally {
  await b.close()
  host.kill()
}
