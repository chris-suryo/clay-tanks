import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const srv = await preview({ preview: { host: '127.0.0.1', port: 5894 } })
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--disable-gpu', '--disable-accelerated-2d-canvas', '--enable-unsafe-swiftshader'],
})
try {
  const size = { width: 874, height: 402 }
  const p = await b.newPage({ viewport: size, isMobile: true, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const c = await p.context().newCDPSession(p)
  await c.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { left: 62, right: 62, top: 0, bottom: 21 },
  })
  await p.addInitScript(() => {
    let time = 0,
      q = []
    window.requestAnimationFrame = (f) => q.push(f)
    window.step = (n) => {
      time ||= performance.now()
      while (n > 0) {
        const delta = Math.min(n, 10)
        time += (delta * 1000) / 120 + 0.00001
        const callbacks = q
        q = []
        for (const f of callbacks) f(time)
        n -= delta
      }
    }
    window.samples = []
    addEventListener(
      'pointerdown',
      (e) => {
        if (!window.qa || qa.state().phase !== 'play') return
        const s = qa.state()
        samples.push([
          e.pointerId,
          e.clientX,
          s.fired,
          s.tanks[0].cool.toFixed(3),
          s.shots.filter((x) => !x.owner).length,
        ])
      },
      true,
    )
  })
  const go = () => p.goto(srv.resolvedUrls.local[0] + '?qa=1')
  const step = (n) => p.evaluate((n) => window.step(n), n)
  const tap = (a) => p.locator('[data-action=' + a + ']').tap()
  const start = async () => {
    await tap('classic')
    await p.locator('#field:not(.awaiting)').waitFor()
    await tap('next')
    await tap('skip')
    await step(2)
  }
  const touch = (type, ...touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints })
  const fired = () => p.evaluate(() => qa.state().fired)
  await go()
  await start()
  const left = { x: 100, y: 309, id: 1 }
  await touch('touchStart', left)
  const moving = { ...left, x: 138 }
  await touch('touchMove', moving)
  await step(5)
  const shot = async (x, y) => {
    const r = { id: 2, x, y }
    await touch('touchStart', r)
    await step(2)
    await touch('touchEnd', r)
    return fired()
  }
  const first = await shot(169, 309)
  await step(28)
  const other = await shot(712, 90)
  const quick = await shot(676, 90)
  await step(28)
  const again = await shot(667, 95)
  console.log(
    { first, other, quick, again },
    await p.evaluate(() => [
      samples,
      qa.state().tanks[0].x,
      document.querySelectorAll('.thumb.drag').length,
    ]),
  )
  // Steering stays held while every separate tap fires, with no cooldown between them.
  assert.deepEqual([first, other, quick, again], [1, 2, 3, 4])
  await touch('touchEnd')
  // A standalone-sized viewport and persisted page events, not a real OS installation.
  const manifest = await p.evaluate(async () => await (await fetch('./app.webmanifest')).json())
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.orientation, 'any')
  const portrait = { width: 402, height: 874 }
  const rotate = async (size) => {
    await p.setViewportSize(size)
    await p.waitForTimeout(400)
    await step(3)
    assert.deepEqual(await p.evaluate(() => [scrollX, scrollY, visualViewport.scale]), [0, 0, 1])
    if (size === portrait) {
      assert.ok(await p.locator('#rotate').isVisible())
      assert.ok(!(await p.locator('#field').isVisible()))
    } else {
      const r = await p.locator('#field').boundingBox()
      assert.ok(
        r.x >= 61 &&
          r.x + r.width <= 813 &&
          r.y >= -1 &&
          r.y + r.height <= 382 &&
          Math.abs(r.width / r.height - 16 / 9) < 0.005,
      )
    }
  }
  await p.setViewportSize(portrait)
  await p.reload()
  await rotate(portrait)

  await p.screenshot({ path: 'captures/141-rotate.png' })
  await rotate(size)
  await tap('settings')
  await tap('tab-controls')
  await tap('touch-mode')
  await p.screenshot({ path: 'captures/141-controls.png' })
  await p.reload()
  assert.equal(await p.evaluate(() => qa.state().save.twin), true)
  await tap('continue')
  await p.locator('#field:not(.awaiting)').waitFor()
  await tap('next')
  await tap('skip')
  await step(3)
  const right = { x: 658, y: 298, id: 2 }
  await touch('touchStart', left)
  await touch('touchMove', moving)
  await touch('touchStart', right)
  await step(7)
  assert.equal(await fired(), 0)
  // Chromium may coalesce a move until the next compositor frame.
  const moveAim = async (point) => {
    await touch('touchMove', point)
    await p.waitForFunction(
      (sign) => {
        const style = document.querySelector('#sight span').style.transform
        return style && Math.sign(new DOMMatrix(style).m41) === sign
      },
      Math.sign(point.x - right.x),
      { polling: 20, timeout: 3000 },
    )
  }
  await moveAim({ ...right, x: 603, y: 268 })
  await step(4)
  assert.equal(await fired(), 1)
  assert.ok(await p.evaluate(() => qa.state().shots[0].vx < 0 && qa.state().shots[0].vy < 0))
  await moveAim({ ...right, x: 706 })
  await step(55)
  assert.equal(await fired(), 3)
  await p.screenshot({ path: 'captures/141-twin.png' })
  await moveAim(right)
  await step(33)
  assert.equal(await fired(), 3)
  for (let i = 0; i < 2; i++) {
    await rotate(portrait)
    assert.equal(await p.locator('.thumb.drag').count(), 0)
    assert.equal(await p.evaluate(() => qa.state().paused), true)
    await touch('touchCancel').catch(() => {})
    await rotate(size)
    await tap('pause')
    await step(4)
  }
  await p.evaluate(() => {
    dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await step(4)
  assert.equal(await p.evaluate(() => qa.state().paused), true)
  assert.equal(await fired(), 3)
  console.log('PASS twin mode, neutral, left aim, rotation, reopen, page lifecycle')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await srv.close()
}
