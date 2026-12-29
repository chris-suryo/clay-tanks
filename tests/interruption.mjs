import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({
  build: { outDir: process.env.QA_DIST || 'dist' },
  preview: { host: '127.0.0.1', port: 5631 },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
try {
  for (const [width, height, side, bottom] of [
    [874, 402, 62, 21],
    [1194, 834, 0, 20],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(10000)
    p.on('pageerror', (e) => errors.push(e.message))
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { top: 0, left: side, right: side, bottom },
    })

    await p.addInitScript(() => {
      let queue = [],
        clock
      window.requestAnimationFrame = (fn) => queue.push(fn)
      window.step = (n) => {
        clock ??= performance.now()
        for (let i = 0; i < n; i++) {
          clock += 100
          for (const f of queue.splice(0)) f(clock)
        }
      }
    })
    const tap = async (a) => p.locator('[data-action=' + a + ']').tap()
    const step = (n) => p.evaluate((n) => step(n), n)
    const ready = () => p.waitForFunction(() => qa.state().ready, null, { polling: 40 })
    const url = server.resolvedUrls.local[0]
    await p.goto(url + '?qa=1')
    assert.equal(
      await p.locator('[name=apple-mobile-web-app-capable]').getAttribute('content'),
      'yes',
    )
    const manifest = await (await p.request.get(url + 'app.webmanifest')).json()
    assert.equal(manifest.display, 'standalone')
    assert.equal(manifest.start_url, './')
    await tap('classic')
    await ready()
    await tap('next')
    await tap('skip')
    await p.evaluate(() => {
      qa.end(true)
      step(1)
    })
    assert.equal(await p.evaluate(() => qa.state().phase), 'clear')
    if (side) {
      await p.setViewportSize({ width: height, height: width })
      await p.waitForSelector('#rotate')
    } else await p.evaluate(() => window.dispatchEvent(new Event('blur')))
    await p.waitForTimeout(200)
    await step(56)
    await ready()
    await step(50)
    const result = await p.evaluate(() => ({
      phase: qa.state().phase,
      stage: qa.state().stage + 1,
      elapsed: qa.state().elapsed,
      lives: qa.state().lives,
    }))
    console.log(width, result)
    if (result.phase !== 'clear') errors.push(width + ' advanced behind interruption')
    await p.setViewportSize({ width, height })
    if (result.phase === 'clear') {
      await tap('next')
      await ready()
      await step(46)
      assert.equal(await p.evaluate(() => qa.state().phase), 'play')
      await p.evaluate(() => {
        qa.end(true)
        step(1)
      })
      await step(56)
      await ready()
      await step(46)
      assert.equal(await p.evaluate(() => qa.state().phase), 'play')
      assert.equal(await p.evaluate(() => qa.state().stage), 2)
    }
    await p.goto(url)
    await tap('continue')
    assert.match(
      await p.locator('h1').innerText(),
      result.phase === 'clear' ? /Cut Through/i : /Salt Flats/i,
    )
    // Restore a final-room save via the normal Continue button, with one life left.
    await p.evaluate(() => {
      const k = 'clay-tanks.five.v1',
        s = JSON.parse(localStorage.getItem(k))
      s.run.stage = 4
      s.run.lives = 1
      s.unlocked = 5
      localStorage.setItem(k, JSON.stringify(s))
    })
    await p.reload()
    await tap('continue')
    await p.waitForSelector('#field:not(.awaiting)')
    await tap('next')
    await tap('skip')
    await step(4)
    const touch = (type, ...touchPoints) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const left = await p.locator('#stick').boundingBox()
    const a = { x: left.x + left.width / 2, y: left.y + left.height / 2, id: 1 },
      b = { id: 2, x: width * 0.7, y: height * 0.42 }
    await touch('touchStart', a)
    await touch('touchStart', a, b)
    await touch('touchMove', { ...a, x: a.x + 40 }, b)
    await step(2)
    await touch('touchCancel')
    await p.waitForSelector('.card')
    assert.equal(await p.locator('h1').innerText(), 'Paused')
    assert.equal(await p.locator('.drag').count(), 0)
    await p.reload()
    await tap('continue')
    assert.match(await p.locator('h1').innerText(), /Citadel/i)
    console.log(width, 'Continue, Citadel dual-touch cancel, reload OK')
    await p.goto(url + '?qa=1')
    await tap('continue')
    await ready()
    await tap('next')
    await tap('skip')
    await p.evaluate(() => {
      qa.end(false)
      step(12)
    })
    assert.equal(await p.evaluate(() => qa.state().phase), 'over')
    await p.goto(url)
    await tap('continue')
    assert.match(await p.locator('h1').innerText(), /Split Rail/i)
    assert.match(await p.locator('.card').innerText(), /3 lives/)
    console.log(width, 'Last life checkpoint OK')
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
