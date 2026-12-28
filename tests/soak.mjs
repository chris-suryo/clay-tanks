// 10 minutes by default, with real key and pointer events. No production calls.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5569 } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 844, height: 475 }, reducedMotion: 'reduce' })
const c = await p.context().newCDPSession(p)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
async function memory() {
  await c.send('HeapProfiler.collectGarbage')
  const { result } = await c.send('Runtime.evaluate', {
    expression: 'HTMLImageElement.prototype',
    objectGroup: 'images',
  })
  const { objects } = await c.send('Runtime.queryObjects', {
    prototypeObjectId: result.objectId,
    objectGroup: 'images',
  })
  const count = await c.send('Runtime.callFunctionOn', {
    objectId: objects.objectId,
    functionDeclaration:
      'function(){return [this.length,this.filter(x=>x.src.includes("/plates/cover")).length]}',
    returnByValue: true,
  })
  await c.send('Runtime.releaseObjectGroup', { objectGroup: 'images' })
  return {
    images: count.result.value,
    heap: +((await c.send('Runtime.getHeapUsage')).usedSize / 1e6).toFixed(2),
    nodes: (await c.send('Memory.getDOMCounters')).nodes,
  }
}
try {
  await p.goto(server.resolvedUrls.local[0] + '?qa=1')
  await p.waitForFunction(() => window.qa?.state().ready)
  const t = Date.now(),
    duration = Number(process.argv[2] || 600) * 1000
  const click = (a) => p.locator('[data-action=' + a + ']').click({ timeout: 12000 })
  let i = 0,
    restarts = 0,
    menus = 0,
    slow = 0,
    max = 0
  while (Date.now() - t < duration) {
    await p.evaluate((i) => qa.stage(i), [19, 14, 7, 16, 4, 11, 0, 9, 8, 5][i % 10])
    await p.waitForFunction(() => qa.state().ready)
    await click('next')
    await click('skip')
    const frames = await p.evaluate(() => qa.state().frames)
    const key = ['s', 'a', 'd', 'w'][i % 4]
    const start = Date.now()
    await p.keyboard.down(key)
    await p.mouse.move(620, 200 + (i % 4) * 20)
    await p.mouse.down()
    await p.waitForFunction((f) => qa.state().frames > f, frames, { timeout: 10000 })
    const lag = Date.now() - start
    if (lag > 500) slow++
    max = Math.max(max, lag)
    await p.waitForTimeout(850)
    await p.mouse.up()
    await p.keyboard.up(key)
    if (await p.evaluate(() => qa.state().phase === 'play')) {
      await p.keyboard.press('Escape')
      if (await p.evaluate(() => qa.state().paused)) {
        if (i % 2 === 0) {
          await click('restart')
          await click('again')
          restarts++
        } else {
          await click('leave')
          await click('menu')
          await click('garage')
          await click('paint')
          await click('back')
          menus++
        }
      }
    }
    i++
    if (i % 10 === 0) {
      const m = await memory()
      console.log(
        JSON.stringify({
          sec: Math.round((Date.now() - t) / 1000),
          i,
          restarts,
          menus,
          slow,
          max,
          ...m,
        }),
      )
      assert.ok(m.images[1] <= 1)
    }
    assert.deepEqual(errors, [])
  }
  console.log(
    'PASS',
    JSON.stringify({
      seconds: (Date.now() - t) / 1000,
      i,
      restarts,
      menus,
      slow,
      max,
      errors,
      ...(await memory()),
    }),
  )
} finally {
  await b.close()
  server.httpServer.close()
}
