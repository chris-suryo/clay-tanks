import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5524 } })
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const b = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
const landscape = { width: 844, height: 390 }
const p = await b.newPage({ viewport: landscape, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
const session = await p.context().newCDPSession(p)
const state = () => p.evaluate(() => qa.state())
const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
const tap = async (action) => p.locator('[data-action="' + action + '"]').tap()
const screen = async (name) =>
  p.screenshot({ path: 'captures/' + name + '.png', animations: 'disabled' })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
p.setDefaultTimeout(8500)
try {
  await mkdir('captures', { recursive: true })
  await p.goto(server.resolvedUrls.local[0] + '?qa=1')
  await tap('classic')
  await p.waitForFunction(() => qa.state().ready)
  await screen('Touch-brief')
  await tap('next')
  if (await p.locator('[data-action=skip]').count()) await tap('skip')
  await p.waitForFunction(() => qa.state().ready && qa.state().elapsed > 0.1)
  assert.equal((await state()).shots.length, 0)
  assert.equal(await p.locator('#hud .hint').count(), 0)
  const pt = await p.evaluate(() => qa.project(21, 4))
  await p.touchscreen.tap(pt.x, pt.y)
  await p.waitForFunction(() => qa.state().fired === 1)
  await screen('Touch-play')
  assert.ok((await state()).save.learned & 1)
  // Full campaign wins use the separate browser replay. Exercise the transition here.
  await p.evaluate(() => qa.end(true))
  await p.waitForFunction(() => qa.state().phase === 'clear' && !qa.state().delay)
  await tap('next')
  await tap('next')
  await tap('skip')
  const rect = await p.locator('#stick').boundingBox()
  const l = { id: 1, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
    r = { id: 2, x: 638, y: 190 }
  await touch('touchStart', l)
  await touch('touchStart', l, r)
  await p.waitForFunction(() => qa.state().fired === 1)
  const moved = { ...l, x: l.x + 51 },
    angle = { ...r, x: r.x + 42, y: r.y - 130 }
  await touch('touchMove', moved, angle)
  await p.waitForFunction(() => qa.state().tanks[0].aim < -0.24 && qa.state().tanks[0].cool <= 0)
  await touch('touchEnd')
  assert.equal((await state()).fired, 1)
  for (const n of [2, 3]) {
    await p.touchscreen.tap(r.x, r.y)
    await p.waitForFunction((n) => qa.state().fired === n && qa.state().tanks[0].cool <= 0, n)
  }
  console.log('Two thumbs, single shot on press, no repeat on drag or release, rapid tap passed')
  await tap('pause')
  assert.ok((await state()).paused)
  await tap('restart')
  await tap('again')
  await p.evaluate(() => qa.stage(1))
  await tap('next')
  if (await p.locator('[data-action=skip]').count()) await tap('skip')
  await p.waitForFunction(() => qa.state().ready && qa.state().elapsed > 0.05)
  await touch('touchStart', r)
  await p.waitForFunction(() => qa.state().fired === 1)
  await touch('touchMove', angle)
  await touch('touchCancel')
  await p.waitForFunction(() => qa.state().paused)
  assert.equal((await state()).fired, 1)
  await tap('pause')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.locator('#rotate').waitFor()
  await p.waitForFunction(() => qa.state().paused)
  await p.setViewportSize(landscape)
  await p.locator('#rotate').waitFor({ state: 'hidden' })
  await tap('pause')
  // Move vertically through the outer margin while aiming. Losing focus
  // must cancel both touches, without queuing another shot.
  await touch('touchStart', { ...l, x: 36 })
  await touch('touchStart', { ...l, x: 36 }, r)
  await touch('touchMove', { ...l, x: 36, y: 135 }, angle)
  await touch('touchMove', { ...l, x: 36, y: 70 }, angle)
  await p.waitForFunction(() => document.querySelectorAll('.thumb.drag').length === 2)
  const beforeBlur = (await state()).fired
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await p.waitForFunction(() => qa.state().paused)
  await touch('touchEnd')
  assert.equal(await p.locator('.thumb.drag').count(), 0)
  assert.deepEqual(await p.evaluate(() => [scrollX, scrollY, visualViewport.scale]), [0, 0, 1])
  await tap('pause')
  await p.waitForTimeout(120)
  assert.equal((await state()).fired, beforeBlur)
  await tap('mine')
  await p.waitForFunction(() => qa.state().mines.length === 1)
  const m = await state()
  assert.equal(m.fired, beforeBlur)
  assert.equal(await p.evaluate(() => window.scrollY), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Touch at 844×390 CSS pixels and 2x DPR. pause, restart, cancel, portrait guard, landscape return, simulated blur with two fingers down, no scrolling or stray shot, and mine passed.',
  )
} catch (e) {
  console.log(errors, await state().catch(() => null))
  await screen('Touch-failure')
  throw e
} finally {
  await b.close()
  server.httpServer.close()
}
