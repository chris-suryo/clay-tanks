// Timings are diagnostic. Only correctness is asserted, so a slower machine
// can also run this check. Leave the browser alone while measuring.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5550 } })
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const b = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
try {
  await p.goto(server.resolvedUrls.local[0] + '?qa=1')
  await p.waitForFunction(() => qa.state().ready)
  if (await p.evaluate(() => qa.state().save.quality !== 'fast')) {
    for (const name of ['settings', 'tab-display', 'quality', 'back'])
      await p.locator('[data-action="' + name + '"]').click()
  }
  const timings = []
  for (const i of [0, 5, 7, 10, 11, 0, 5, 7, 10, 11, 0, 5, 7, 10, 11]) {
    const ms = await p.evaluate((i) => {
      const start = performance.now()
      qa.stage(i)
      return performance.now() - start
    }, i)
    await p.waitForFunction(() => qa.state().ready)
    assert.equal(await p.evaluate(() => qa.state().stage), i)
    timings.push(ms)
  }
  console.log(
    'Stage setup, Fast, synchronous ms for [01,06,08,11,12] × 3',
    timings.map((x) => +x.toFixed(1)).join(' '),
    'median',
    timings.sort((a, b) => a - b)[7].toFixed(1),
  )
  await p.locator('[data-action="next"]').click()
  await p.locator('[data-action=skip]').click()
  await p.mouse.move(900, 330)
  await p.mouse.down()
  await p.keyboard.down('d')
  const report = await p.evaluate(async () => {
    const intervals = []
    const start = performance.now(),
      first = qa.state().frames
    let last = start
    do {
      await new Promise(requestAnimationFrame)
      const now = performance.now()
      intervals.push(now - last)
      last = now
    } while (last - start < 2150 && qa.state().phase === 'play')
    const frames = qa.state().frames - first
    intervals.sort((a, b) => a - b)
    return {
      frames,
      seconds: (last - start) / 1000,
      fps: +((frames * 1000) / (last - start)).toFixed(1),
      p95ms: +intervals[Math.floor(0.95 * intervals.length)].toFixed(1),
    }
  })
  await p.keyboard.up('d')
  await p.mouse.up()
  assert.ok(report.frames > 0)
  console.log('Live stage 12, drive and hold fire, Fast', JSON.stringify(report))
} finally {
  await b.close()
  server.httpServer.close()
}
