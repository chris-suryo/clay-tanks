import { chromium } from 'playwright'
import { preview } from 'vite'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const srv = await preview({ preview: { host: '127.0.0.1', port: 5674 } })
const b = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const quality of ['fast', 'fine'])
    for (const [stage, x, y, name] of [
      [20, 15, 9.5, 'ride'],
      [23, 12, 3.2, 'edge1'],
      [23, 13.1, 4.3, 'edge2'],
      [23, 13.1, 7.6, 'edge3'],
    ]) {
      const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
      p.setDefaultTimeout(60000)
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      await p.addInitScript((q) => {
        localStorage.setItem('clay-tanks.five.v1', JSON.stringify({ quality: q }))
        let callbacks = [],
          time
        window.requestAnimationFrame = (fn) => callbacks.push(fn)
        window.advance = (n) => {
          time ??= performance.now()
          while (n > 0) {
            const step = Math.min(12, n)
            time += (step * 1000) / 120 + 0.00001
            const q = callbacks
            callbacks = []
            q.forEach((fn) => fn(time))
            n -= step
          }
        }
      }, quality)
      await p.goto(srv.resolvedUrls.local[0] + '?qa=1')
      await p.waitForSelector('#home')
      await p.evaluate((stage) => qa.stage(stage), stage)
      await p.locator('[data-action=next]').click()
      await p.locator('[data-action=skip]').click()
      await p.evaluate(
        ([x, y]) => {
          const ts = qa.state().tanks
          Object.assign(ts[0], { x, y })
          ;[
            [26, 2],
            [28, 5],
            [27, 12],
            [25, 15],
          ]
            .slice(0, ts.length - 1)
            .forEach(([x, y], i) => Object.assign(ts[i + 1], { x, y, kind: 'brown', cool: 999 }))
        },
        [x, y],
      )
      await p.mouse.move(1000, 350)
      await p.evaluate(() => advance(30))
      const start = await p.evaluate(() => ({ ...qa.state().tanks[0] }))
      await p.evaluate(() => advance(530))
      const end = await p.evaluate(() => ({ ...qa.state().tanks[0] }))
      assert.equal(await p.evaluate(() => qa.state().phase), 'play')
      assert.ok(Math.hypot(end.x - start.x, end.y - start.y) > 0.1)
      if (stage === 20) assert.ok(Math.hypot(end.x - start.x, end.y - start.y) > 0.5)
      const loc = await p.evaluate(() => qa.project(25, 8))
      await p.mouse.move(loc.x, loc.y)
      await p.evaluate(() => advance(2))
      const aimed = await p.evaluate(() => ({ ...qa.state().tanks[0] }))
      assert.ok(
        Math.abs(
          Math.atan2(
            Math.sin(aimed.aim - Math.atan2(8 - aimed.y, 25 - aimed.x)),
            Math.cos(aimed.aim - Math.atan2(8 - aimed.y, 25 - aimed.x)),
          ),
        ) < 0.05,
      )
      const cdp = await p.context().newCDPSession(p)
      const img = await cdp.send('Page.captureScreenshot', { format: 'png' })
      await writeFile(`captures/kiln-candidate-${quality}-${name}.png`, Buffer.from(img.data, 'base64'))
      const before = { x: aimed.x, y: aimed.y }
      await p.keyboard.down('KeyA')
      await p.evaluate(() => advance(90))
      await p.keyboard.up('KeyA')
      const after = await p.evaluate(() => ({ ...qa.state().tanks[0] }))
      assert.ok(Math.hypot(after.x - before.x, after.y - before.y) > 0.1)
      console.log(
        quality,
        name,
        'carried',
        Math.hypot(end.x - start.x, end.y - start.y).toFixed(3),
        'after-input movement',
        Math.hypot(after.x - before.x, after.y - before.y).toFixed(3),
      )
      assert.deepEqual(errors, [])
      await p.close()
    }
} finally {
  await b.close()
  await srv.close()
}
