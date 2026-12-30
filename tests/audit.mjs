// Local QA builds only. Scene setup and pickup placement use the QA state.
// Leave the host idle. Time and heap observations are diagnostic.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const baseline = process.argv.includes('--baseline')
const label = baseline ? 'before' : 'after'
mkdirSync('captures', { recursive: true })
const server = await preview({ preview: { port: 5625, host: '127.0.0.1' } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
const c = await p.context().newCDPSession(p)
await c.send('Performance.enable')
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const metrics = async () =>
  Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]))
async function mem() {
  await c.send('HeapProfiler.collectGarbage')
  const { result } = await c.send('Runtime.evaluate', {
    expression: 'HTMLImageElement.prototype',
    objectGroup: 'images',
  })
  const { objects } = await c.send('Runtime.queryObjects', {
    prototypeObjectId: result.objectId,
    objectGroup: 'images',
  })
  const n = await c.send('Runtime.callFunctionOn', {
    objectId: objects.objectId,
    functionDeclaration: 'function(){return this.filter(x=>x.src.includes("/plates/cover")).length}',
    returnByValue: true,
  })
  await c.send('Runtime.releaseObjectGroup', { objectGroup: 'images' })
  return { covers: n.result.value, heapMB: +((await metrics()).JSHeapUsedSize / 1e6).toFixed(2) }
}
const ready = () => p.waitForFunction(() => window.qa?.state().ready)
async function stage(i) {
  const t = await p.evaluate((i) => {
    const t = performance.now()
    qa.stage(i)
    return t
  }, i)
  await ready()
  return Math.round((await p.evaluate(() => performance.now())) - t)
}
const click = (a) => p.locator('[data-action=' + a + ']').click()
async function start() {
  await p.evaluate(() => {
    for (const a of ['next', 'skip']) document.querySelector('[data-action=' + a + ']').click()
  })
}
async function shot(name) {
  await p.screenshot({ path: 'captures/' + label + '-' + name + '.png' })
}
try {
  console.log(b.version())
  await p.goto(server.resolvedUrls.local[0] + '?qa=1')
  await ready()
  await p.evaluate(() =>
    localStorage.setItem(
      'clay-tanks.local.v1',
      JSON.stringify({ quality: 'fast', hat: 1, paint: 2, unlocked: 20 }),
    ),
  )
  await p.reload()
  await ready()
  const times = []
  for (let i = 0; i < 20; i++) {
    times.push(await stage(i))
    if (i === 0) console.log('after 1', await mem())
  }
  const memory = await mem()
  console.log('after 20', memory, 'load ms', times.join(','))
  for (const quality of ['fast', 'fine']) {
    if (quality === 'fine') {
      await click('menu')
      await click('settings')
      await click('tab-display'); await click('quality')
      await click('back')
    }
    await stage(1)
    assert.equal(await p.evaluate(() => qa.state().save.quality), quality)
    await start()
    const m = await metrics()
    const f = await p.evaluate(async () => {
      const start = performance.now(),
        frame = qa.state().frames,
        dt = []
      let last = start
      while (last - start < 2000 && qa.state().phase === 'play') {
        await new Promise(requestAnimationFrame)
        const now = performance.now()
        dt.push(now - last)
        last = now
      }
      dt.sort((a, b) => a - b)
      return {
        seconds: (last - start) / 1000,
        frames: qa.state().frames - frame,
        p95: Math.round(dt[Math.floor(dt.length * 0.95)]),
      }
    })
    console.log(
      quality,
      f,
      'main-thread task ms',
      Math.round(((await metrics()).TaskDuration - m.TaskDuration) * 1000),
    )
    for (const [name, id, x, y, dir] of [
      ['rim', 0, 4, 11.23, 1.3],
      ['rear', 4, 2, 4.23, 1.571],
      ['corner', 4, 1, 4.23, 0.73],
      ['front', 14, 8, 8.97, -1.57],
    ]) {
      await stage(id)
      await start()
      await p.evaluate(
        ([x, y, d]) => {
          Object.assign(qa.state().tanks[0], { x, y, body: d, aim: d })
        },
        [x, y, dir],
      )
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
      await shot(quality + '-' + name)
    }
  }
  await stage(7)
  await start()
  await p.evaluate(() => Object.assign(qa.state().tanks[0], { x: 2, y: 6 }))
  await p.waitForFunction(() => qa.state().lives === 4)
  const hearts = await p.locator('#hud .heart').count()
  console.log('post pickup: actual 4, displayed', hearts)
  await shot('pickup')
  assert.deepEqual(errors, [])
  if (!baseline) {
    assert.equal(hearts, 4)
    assert.equal(memory.covers, 1)
  }
} finally {
  await b.close()
  server.httpServer.close()
}
