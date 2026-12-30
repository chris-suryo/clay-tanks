// Compare two built trees with the same idle/held-fire clock and browser.
// Pass a directory relative to project root. No network outside loopback.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.argv[2] || 'dist'
const server = await preview({ build: { outDir: dir }, preview: { host: '127.0.0.1', port: 5601 } })
try {
  for (let rep = 1; rep <= 3; rep++) {
    const b = await chromium.launch({
      executablePath:
        process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--enable-unsafe-swiftshader'],
    })
    try {
      const bs = await b.newBrowserCDPSession()
      const cpu = async () =>
        (await bs.send('SystemInfo.getProcessInfo')).processInfo.reduce((n, x) => n + x.cpuTime, 0)
      const p = await b.newPage({
        viewport: { width: 960, height: 540 },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      })
      await p.addInitScript(() => {
        let seed = 24377
        Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
        const proto = WebGL2RenderingContext.prototype
        window.calls = [0, 0]
        for (const name of ['drawElements', 'drawArrays']) {
          const orig = proto[name]
          proto[name] = function (...a) {
            calls[0]++
            if (a[0] === 4) calls[1] += a[name === 'drawArrays' ? 2 : 1] / 3
            return orig.apply(this, a)
          }
        }
        // Fixed ticks inside native animation frames to keep game states aligned.
        const raf = requestAnimationFrame.bind(window)
        let stamp, prev
        window.requestAnimationFrame = (fn) =>
          raf((t) => {
            stamp ??= t
            if (window.measure && t !== prev) stamp += 1000 / 60
            prev = t
            fn(stamp)
          })
      })
      const metrics = await p.context().newCDPSession(p)
      const start = []
      for (let k = 0; k < 2; k++) {
        if (k) await p.reload()
        else await p.goto(server.resolvedUrls.local[0] + '?qa=1')
        await p.waitForFunction(() => window.qa?.state().ready)
        start.push(
          await p.evaluate(async () => {
            await document.fonts.ready
            return Math.round(performance.now())
          }),
        )
      }
      console.log(JSON.stringify({ dir, rep, start, version: b.version() }))
      // Keep the baseline shake amplitude after the reduced-motion default fix.
      await p.evaluate(() => {
        qa.state().save.shake = 70
      })
      for (const mode of ['fast', 'fine']) {
        if (mode === 'fine')
          for (const a of ['pause', 'leave', 'menu', 'settings', 'tab-display', 'quality', 'back'])
            await p.locator('[data-action=' + a + ']').click()
        const load = await p.evaluate(async () => {
          const t = performance.now()
          qa.stage(19)
          while (!qa.state().ready) await new Promise(requestAnimationFrame)
          return Math.round(performance.now() - t)
        })
        assert.equal(await p.evaluate(() => qa.state().save.quality), mode)
        await p.mouse.move(878, 252)
        await p.evaluate(() => {
          for (const a of ['next', 'skip']) document.querySelector('[data-action=' + a + ']').click()
        })
        await p.mouse.down()
        await p.evaluate(async () => {
          window.measure = true
          for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame)
          window.measure = false
        })
        const t0 = await cpu()
        const sample = await p.evaluate(async () => {
          const a = []
          let t = performance.now()
          calls.fill(0)
          window.measure = true
          for (let i = 0; i < 72; i++) {
            await new Promise(requestAnimationFrame)
            const n = performance.now()
            a.push(n - t)
            t = n
          }
          window.measure = false
          a.sort((a, b) => a - b)
          return {
            p50: +a[35].toFixed(1),
            p95: +a[68].toFixed(1),
            long: a.filter((x) => x > 50).length,
            ms: Math.round(a.reduce((n, x) => n + x, 0)),
            gl: calls.map((n) => Math.round(n / 72)),
            tick: Math.round(qa.state().elapsed * 120),
            phase: qa.state().phase,
          }
        })
        const work = +((await cpu()) - t0).toFixed(3)
        await p.mouse.up()
        await metrics.send('HeapProfiler.collectGarbage')
        console.log(
          JSON.stringify({
            dir,
            rep,
            mode,
            load,
            ...sample,
            work,
            heap: +((await metrics.send('Runtime.getHeapUsage')).usedSize / 1e6).toFixed(2),
          }),
        )
        assert.equal(sample.phase, 'play')
      }
    } finally {
      await b.close()
    }
  }
} finally {
  server.httpServer.close()
}
