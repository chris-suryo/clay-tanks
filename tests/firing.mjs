// Distinct presses through the real event handlers in Chromium. This simulates
// input devices. It is not a physical Safari, phone or Xbox controller test.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5911 } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--disable-gpu', '--disable-accelerated-2d-canvas'],
})
mkdirSync('captures', { recursive: true })
try {
  for (const touch of [false, true]) {
    const p = await b.newPage({
      viewport: touch ? { width: 874, height: 402 } : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.addInitScript(() => {
      // Advance the simulation only on request so press spacing is exact.
      let q = [],
        time
      window.requestAnimationFrame = (f) => q.push(f)
      window.step = (n) => {
        time ??= performance.now()
        for (; n > 0; n -= 10) {
          time += (Math.min(n, 10) * 1000) / 120 + 0.00001
          const now = q
          q = []
          for (const f of now) f(time)
        }
      }
      window.pad = {
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
    })
    const step = (n) => p.evaluate((n) => window.step(n), n)
    const hit = (a) => p.locator('[data-action=' + a + ']').click()
    const fired = () => p.evaluate(() => qa.state().fired)
    // Fresh Split Rail attempt with idle opponents parked out of the firing lane.
    const fresh = async () => {
      await p.evaluate(() => qa.stage(0))
      await p.locator('#field:not(.awaiting)').waitFor()
      await hit('next')
      await hit('skip')
      await p.evaluate(() => {
        for (const t of qa.state().tanks.slice(1)) Object.assign(t, { x: 28, y: 15, cool: 99 })
      })
      await step(2)
      assert.equal(await fired(), 0)
    }
    await p.goto(server.resolvedUrls.local[0] + '?qa=1')
    await p.waitForSelector('#home')
    const at = async (x, y) => p.evaluate(([x, y]) => qa.project(x, y), [x, y])
    const trigger = (value) => p.evaluate((v) => (window.pad.buttons[7].value = v), value)
    const devices = touch
      ? { tap: async (pt) => p.touchscreen.tap(pt.x, pt.y) }
      : {
          mouse: async (pt) => p.mouse.click(pt.x, pt.y),
          key: async () => p.keyboard.press('f'),
          trigger: async () => {
            await trigger(1)
            await step(1)
            await trigger(0)
          },
        }
    for (const [name, press] of Object.entries(devices)) {
      await fresh()
      const pt = await at(20, 2)
      if (!touch) await p.mouse.move(pt.x, pt.y)
      const counts = []
      for (let i = 0; i < 7; i++) {
        await press(pt)
        await step(6) // 50 ms, well inside the former 205 ms cooldown
        counts.push(await fired())
      }
      assert.deepEqual(counts, [1, 2, 3, 4, 5, 5, 5], name)
      assert.ok(await p.locator('#hud.slots-full').count(), name + ' cap feedback')
      // Presses at the cap are dropped. They must not fire later by themselves.
      for (let n = 0; n < 60 && (await p.evaluate(() => qa.state().shots.length)); n++) await step(10)
      assert.equal(await p.evaluate(() => qa.state().phase), 'play', name)
      assert.equal(await fired(), 5, name + ' queued a capped press')
      await press(pt)
      await step(2)
      assert.equal(await fired(), 6, name + ' after a slot opened')
      console.log('PASS', name, 'five quick presses, cap, no queue, refire')
    }
    if (!touch) {
      // Holding any input never repeats.
      await fresh()
      const pt = await at(20, 2)
      await p.mouse.move(pt.x, pt.y)
      for (const [down, up] of [
        [() => p.mouse.down(), () => p.mouse.up()],
        [() => p.keyboard.down('f').then(() => p.keyboard.down('f')), () => p.keyboard.up('f')],
        [() => trigger(1), () => trigger(0)],
      ]) {
        const before = await fired()
        await down()
        await step(40)
        assert.equal(await fired(), before + 1)
        await up()
        await step(2)
        assert.equal(await fired(), before + 1)
      }
      // Two devices pressed inside one frame are two presses.
      await fresh()
      await p.mouse.move(pt.x, pt.y)
      await p.mouse.down()
      await p.keyboard.press('f')
      await p.mouse.up()
      await step(4)
      assert.equal(await fired(), 2)
      // Focus loss discards a press that has not reached the simulation.
      await p.keyboard.press('f')
      await p.evaluate(() => window.dispatchEvent(new Event('blur')))
      await hit('pause')
      await step(4)
      assert.equal(await fired(), 2)
      console.log('PASS hold does not repeat, same-frame presses, focus loss')
    }
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await b.close()
  server.httpServer.close()
}
