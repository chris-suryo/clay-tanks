// Chromium touch emulation. Replace CSS env() values in test responses only.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.argv[2] || 'dist'
const server = await preview({ build: { outDir: dir }, preview: { host: '127.0.0.1', port: 5572 } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--disable-gpu', '--disable-accelerated-2d-canvas'],
})
mkdirSync('captures', { recursive: true })
const errors = []
try {
  for (const [label, width, height, pad, bottom] of [
    ['pro', 874, 402, 62, 21],
    ['small', 568, 320, 0, 0],
    ['android', 800, 360, 24, 12],
    ['phone', 844, 390, 47, 21],
    ['tablet', 1180, 820, 0, 20],
    ['split', 694, 552, 0, 20],
  ]) {
    if (process.env.DEVICE && label !== process.env.DEVICE) continue
    const p = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: Number(process.env.DPR || 1),
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(17000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/*.css', async (r) => {
      const res = await r.fetch()
      const body = (await res.text()).replaceAll(
        /env\(safe-area-inset-(\w+)\)/g,
        (_, s) => (s === 'top' ? 0 : s === 'bottom' ? bottom : pad) + 'px',
      )
      await r.fulfill({ response: res, body })
    })
    const c = await p.context().newCDPSession(p)
    const touch = (type, ...touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints })
    const tap = (a) => p.locator('[data-action=' + a + ']').tap()
    const snap = async (name) => {
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(150)
      await p.screenshot({ path: 'captures/' + label + '-' + name + '.png' })
      const check = await p.evaluate(
        ([pad, bottom]) => {
          const controls = Array.from(document.querySelectorAll('button,input')).filter(
            (x) => x.getClientRects().length,
          )
          const rects = controls.map((x) => x.getBoundingClientRect())
          const clipped = controls.filter((e, i) => {
            const r = rects[i]
            return (
              r.left < pad - 1 ||
              r.right > innerWidth - pad + 1 ||
              r.top < 0 ||
              r.bottom > innerHeight - bottom + 1 ||
              !e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
            )
          })
          return {
            clipped: clipped.map((e) => e.dataset.action || e.id),
            scroll: [scrollX, scrollY],
            min: Math.round(Math.min(...rects.map((r) => Math.min(r.width, r.height)))),
          }
        },
        [pad, bottom],
      )
      console.log(label, name, JSON.stringify(check))
      if (check.clipped.length || check.scroll.some(Boolean)) errors.push(label + ' ' + name)
    }
    // Limit simulation drift while software-rendered screenshots are encoded.
    await p.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window)
      let sim = performance.now(),
        prev = sim
      window.requestAnimationFrame = (fn) =>
        raf((now) => {
          sim += Math.min(32, Math.max(0, now - prev))
          prev = now
          fn(sim)
        })
    })
    await p.goto(server.resolvedUrls.local[0] + '?qa=1')
    await p.waitForFunction(() => window.qa?.state().ready)
    await snap('menu')
    await tap('choose')
    await snap('practice')
    await tap('back')
    await tap('settings')
    await snap('settings')
    await tap('back')
    await tap('classic')
    await p.waitForFunction(() => qa.state().ready)
    await snap('brief')
    await tap('next')
    const center = async (sel) =>
      p.locator(sel).evaluate((e) => {
        const r = e.getBoundingClientRect()
        return [r.left + r.width / 2, r.top + r.height / 2]
      })
    const arena = await center('#field')
    console.log(arena, await center('.count strong'))
    assert.ok((await center('.count strong')).every((v, i) => Math.abs(v - arena[i]) < 1))
    await snap('countdown')
    await tap('skip')
    await snap('play')
    await p.setViewportSize({ width, height: height - 54 })
    await snap('toolbar')
    const box = await p.locator('#stick').boundingBox()
    const l = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 },
      r = { x: width * 0.69, y: (height - 54) * 0.45, id: 2 }
    await touch('touchStart', l)
    await touch('touchStart', l, r)
    await p.waitForFunction(() => qa.state().fired === 1)
    await touch('touchMove', { ...l, x: l.x + 33 }, r)
    await p.waitForFunction(() => document.querySelectorAll('.thumb.drag').length === 2)
    await p.setViewportSize({ width: height, height: width })
    await p.waitForFunction(() => qa.state().paused)
    await p.locator('#rotate').waitFor()
    await p.screenshot({ path: 'captures/' + label + '-portrait.png' })
    await touch('touchCancel').catch(() => {})
    await p.setViewportSize({ width, height })
    await p.locator('#rotate').waitFor({ state: 'hidden' })
    assert.equal(await p.locator('.thumb.drag').count(), 0)
    await snap('paused')
    await p.evaluate(() => {
      window.ptr = []
      for (const n of [
        'pointerdown',
        'pointerup',
        'click',
        'pointercancel',
        'lostpointercapture',
        'gotpointercapture',
      ])
        document.addEventListener(
          n,
          (e) => ptr.push([n, e.target.tagName, e.target.dataset?.action, qa.state().paused]),
          true,
        )
    })
    const before = await p.evaluate(() => qa.state().fired)
    assert.equal(before, 1)
    await tap('pause')
    await p.evaluate(() => {
      const field = document.querySelector('#field')
      field.addEventListener('gotpointercapture', (e) => field.releasePointerCapture(e.pointerId), {
        once: true,
      })
    })
    await touch('touchStart', r)
    await touch('touchMove', { ...r, x: r.x - 40 })
    await touch('touchMove', { ...r, x: r.x - 60 })
    await p.waitForFunction(() => qa.state().paused)
    await touch('touchEnd')
    const after = await p.evaluate(() => qa.state().fired)
    assert.ok(after === before || after === before + 1)
    await tap('pause')
    await p.waitForFunction(() => !qa.state().paused)
    // Mine button edge should consume the press without firing.
    await p.evaluate(() => {
      window.trace = []
      for (const name of ['pointerdown', 'pointerup', 'click', 'pointercancel'])
        document.addEventListener(
          name,
          (e) => trace.push([name, e.target.id, e.clientX, e.clientY]),
          true,
        )
    })
    console.log(
      'resumed',
      await p.evaluate(() => ptr),
      await p.evaluate(() => [qa.state().phase, qa.state().paused, qa.state().elapsed]),
    )
    const mine = await p.locator('#drop').boundingBox()
    await p.touchscreen.tap(mine.x + mine.width / 2, mine.y + 2)
    const result = await p.evaluate(() => ({
      phase: qa.state().phase,
      elapsed: qa.state().elapsed,
      trace,
    }))
    console.log(label, JSON.stringify({ mine, result }))
    await p.waitForFunction(() => qa.state().mines.length === 1)
    assert.equal(await p.evaluate(() => qa.state().fired), after)
    console.log(label, 'PASS rotation, lost capture, mine edge')
    await p.close()
  }
  console.log('layout issues', errors)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  server.httpServer.close()
}
