import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('captures', { recursive: true })
const id = randomUUID()
const host = spawn(process.execPath, ['lab.mjs'], {
  env: { ...process.env, PORT: '5596', CLAY_DATA: 'captures/' + id + '.json', CLAY_ADMIN: id },
})
const url = 'http://127.0.0.1:5596'
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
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
  const r = await p.waitForResponse((r) => r.url().endsWith('/api/attempt'))
  assert.equal(r.status(), 204)
  assert.equal(posts.length, 1)
  assert.equal(posts[0].result, 'hit')
  assert.equal((await p.request.get(url + '/dashboard')).status(), 401)
  const admin = await b.newPage({ httpCredentials: { username: 'tester', password: id } })
  await admin.goto(url + '/dashboard')
  assert.equal(await admin.locator('tbody tr').first().locator('td').first().innerText(), '1')
  await admin.screenshot({ path: 'captures/dashboard.png' })
  await p.reload()
  await click('settings')
  await click('lab')
  assert.equal(await p.locator('[data-action=share]').textContent(), 'Share results')
  await click('erase')
  assert.equal(await p.locator('tbody tr').first().locator('td').first().innerText(), '0')
  const m = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  await m.goto(url)
  const tap = (a) => m.locator('[data-action=' + a + ']').tap()
  await tap('settings')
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
    'PASS held arrow through countdown, automatic local history, export, no POST before consent, one shared hit, dashboard auth & counts, reload clears consent, erase, touch settings, shot gesture and pause.',
  )
} finally {
  await b.close()
  host.kill()
}
