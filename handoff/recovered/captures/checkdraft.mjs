import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('captures', { recursive: true })
const server = process.env.PHONE_URL
  ? null
  : await preview({build:{outDir:'dist32'}, preview: { host: '127.0.0.1', port: 5631 } })
const url = new URL(process.env.PHONE_URL || server.resolvedUrls.local[0])
url.searchParams.set('chapter', '3')
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const touch of [false, true]) {
    const p = await b.newPage({
      viewport: touch ? { width: 874, height: 402 } : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
      ignoreHTTPSErrors: !!process.env.PHONE_URL,
    })
    const errors = []
    // Cap simulation time per frame so slow software screenshots do not consume a mine fuse.
    await p.addInitScript(() => {
      let sim = performance.now(),
        prev = sim
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (fn) =>
        raf((now) => {
          sim += Math.max(0, Math.min(24, now - prev))
          prev = now
          fn(sim)
        })
    })
    p.on('pageerror', (e) => errors.push(e.message))
    if (!touch)
      await p.addInitScript(() => {
        window.pad = {
          connected: true,
          mapping: 'standard',
          axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
        }
        Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
      })
    await p.goto(url.href)
    const tap = (a) => p.locator('[data-action="' + a + '"]').tap()
    const tick = () =>
      p.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
      )
    const button = async (i, v) => {
      await p.evaluate(([i, v]) => (window.pad.buttons[i].pressed = v), [i, v])
      await tick()
    }
    const press = async (i) => {
      await button(i, true)
      await button(i, false)
    }
    await p.waitForSelector('[data-action=next]:enabled')
    assert.equal(await p.locator('h1').textContent(), 'Slide Rule')
    if (touch) {
      await tap('next')
      await tap('skip')
    } else {
      await press(0)
      await p.waitForSelector('[data-action=skip]')
      await press(0)
    }
    await p.waitForSelector('#drop', { state: 'attached' })
    if (!touch) {
      await p.evaluate(() => (window.pad.axes = [0, 1, 0, -1]))
      await button(7, true)
      await p.waitForSelector('.ammo i.empty')
      await button(7, false)
      await press(4)
    } else await tap('mine')
    await p.waitForSelector('#remote:not([hidden])', { state: 'attached' })
    await p.screenshot({ path: 'captures/drafting-' + (touch ? 'touch' : 'pad') + '.png' })
    if (!touch) {
      await press(9)
      await p.waitForSelector('[data-action=pause]')
      assert.equal(await p.locator('h1').textContent(), 'Paused')
      await press(9)
      await p.evaluate(() => (window.pad = null))
      await p.waitForFunction(() => document.querySelector('h1')?.textContent === 'Paused')
    } else {
      await tap('detonate')
      await p.waitForSelector('#remote', { state: 'detached' })
    }
    await p.reload()
    await p.waitForSelector('[data-action=continue]')
    if (touch) await tap('continue')
    else await press(0)
    await p.waitForSelector('[data-action=next]')
    assert.equal(await p.locator('h1').textContent(), 'Slide Rule')
    if (!touch) {
      await press(1)
      await p.waitForSelector('#home')
      await press(13)
      await press(0)
      await p.waitForSelector('#missions')
      await press(0)
      await p.waitForSelector('[data-action=next]:enabled')
      assert.match(await p.locator('body').innerText(), /Practice/i)
      await press(0)
      await press(0)
      await press(4)
      await p.waitForSelector('#remote:not([hidden])', { state: 'attached' })
      await press(5)
      await p.waitForSelector('#remote', { state: 'detached' })
      await p.waitForSelector('h1')
      assert.match(await p.locator('h1').textContent(), /Squashed/)
      console.log('D-pad, Practice, LB and RB remote blast OK')
    }
    assert.deepEqual(errors, [])
    console.log(
      touch
        ? 'Touch mine + remote, chapter reload OK'
        : 'Standard pad start, fire, mine, pause, resume, disconnect and Continue OK',
    )
    await p.close()
  }
} finally {
  await b.close()
  server?.httpServer.close()
}
