// Frame pacing, overlapping taps, interrupted audio, blocked storage and paint,
// simulated in Chromium. This is not a Safari, phone or real-display test.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5931 } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--disable-gpu', '--disable-accelerated-2d-canvas'],
})
const url = server.resolvedUrls.local[0] + '?qa=1'
async function open(options = {}, init = () => {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, ...options })
  const p = await ctx.newPage()
  p.setDefaultTimeout(12000)
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  await p.addInitScript(() => {
    // step() stands in for the display and passes each frame's timestamp.
    let q = []
    const real = requestAnimationFrame.bind(window)
    window.manual = false
    window.requestAnimationFrame = (f) => (window.manual ? q.push(f) : real(f))
    window.draw = (t) => {
      const now = q
      q = []
      for (const f of now) f(t)
    }
  })
  await p.addInitScript(init)
  await p.goto(url)
  await p.waitForFunction(() => window.qa?.state().ready)
  return p
}
const hit = (p, a) => p.locator('[data-action=' + a + ']').click()
async function play(p, stage = 0) {
  await p.evaluate((s) => qa.stage(s), stage)
  await p.waitForFunction(() => qa.state().ready)
  await hit(p, 'next')
  await hit(p, 'skip')
  await p.waitForFunction(() => qa.state().phase === 'play')
  // Nobody shoots, so the run lasts as long as the check needs.
  await p.evaluate(() => {
    for (const t of qa.state().tanks.slice(1)) Object.assign(t, { x: 28, y: 15, cool: 1e6 })
  })
}
try {
  {
    const p = await open()
    // Rounded timestamps must still give the same number of steps every frame.
    for (const [hz, round, steps] of [
      [60, 1, 2],
      [60, 0.1, 2],
      [120, 1, 1],
      [120, 0.1, 1],
    ]) {
      await p.evaluate(() => qa.stage(0))
      await p.waitForFunction(() => qa.state().ready)
      const counts = await p.evaluate(
        async ([hz, round]) => {
          window.manual = true
          await new Promise((r) => setTimeout(r, 60))
          const start = performance.now() + 1000,
            seen = {}
          const at = (i) => Math.round((start + (i * 1000) / hz) / round) * round
          for (let i = 0; i < 20; i++) {
            draw(at(i))
            // Play begins on a frame, with no time left over.
            if (i === 5)
              for (const a of ['next', 'skip'])
                document.querySelector('[data-action=' + a + ']').click()
            if (i === 6)
              for (const t of qa.state().tanks.slice(1)) Object.assign(t, { x: 28, y: 15, cool: 1e6 })
          }
          let before = qa.state().elapsed
          for (let i = 20; i < 260; i++) {
            draw(at(i))
            const now = qa.state().elapsed,
              n = Math.round((now - before) * 120)
            seen[n] = (seen[n] || 0) + 1
            before = now
          }
          window.manual = false
          draw(at(260))
          return seen
        },
        [hz, round],
      )
      assert.deepEqual(counts, { [steps]: 240 }, hz + ' Hz rounded to ' + round + ' ms')
    }
    assert.deepEqual(p.errors, [])
    await p.context().close()
  }
  {
    const p = await open({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true })
    await play(p)
    const cdp = await p.context().newCDPSession(p)
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const a = { x: 560, y: 150, id: 1 },
      c = { x: 640, y: 170, id: 2 }
    // Each new finger lands before the last one lifts.
    await send('touchStart', [a])
    await send('touchStart', [a, c])
    await p.waitForFunction(() => qa.state().fired === 2)
    await send('touchEnd', [c])
    await send('touchStart', [a, c])
    await p.waitForFunction(() => qa.state().fired === 3)
    await send('touchEnd', [])
    assert.equal(await p.evaluate(() => document.querySelectorAll('.drag').length), 0)
    // Twin stick keeps one aiming finger, so a second touch changes nothing.
    await play(p)
    await p.evaluate(() => (qa.state().save.twin = true))
    await send('touchStart', [a])
    await send('touchStart', [a, c])
    await p.waitForTimeout(200)
    assert.equal(await p.evaluate(() => qa.state().fired), 0)
    await send('touchEnd', [])
    assert.deepEqual(p.errors, [])
    await p.context().close()
  }
  {
    const p = await open({}, () => {
      const A = AudioContext
      window.started = 0
      window.AudioContext = class extends A {
        constructor() {
          super()
          window.audio = this
        }
        createOscillator() {
          window.started++
          return super.createOscillator()
        }
      }
    })
    await play(p)
    await p.waitForFunction(() => audio.state === 'running' && audio.currentTime > 0.1)
    // The keyboard alone brings the sound back, without a backlog.
    await p.evaluate(async () => {
      const resume = audio.resume.bind(audio)
      audio.resume = () => (window.allowed ? resume() : Promise.reject(Error('interrupted')))
      await audio.suspend()
      window.started = 0
    })
    for (let i = 0; i < 4; i++) {
      await p.keyboard.press('f')
      await p.waitForTimeout(60)
    }
    assert.ok((await p.evaluate(() => qa.state().fired)) >= 4)
    assert.equal(await p.evaluate(() => started), 0)
    await p.evaluate(() => (window.allowed = true))
    await p.keyboard.press('f')
    await p.waitForFunction(() => audio.state === 'running')
    assert.deepEqual(p.errors, [])
    await p.context().close()
  }
  {
    // Blocked storage is reported once, not every second over the arena.
    const p = await open({}, () => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError')
      }
      window.notices = 0
      addEventListener('DOMContentLoaded', () =>
        new MutationObserver(() => {
          if (document.getElementById('notice').textContent) window.notices++
        }).observe(document.getElementById('notice'), { childList: true }),
      )
    })
    await play(p)
    await p.waitForTimeout(2600)
    assert.equal(await p.evaluate(() => notices), 1)
    await p.context().close()
  }
  {
    // Safari's canvas ignores filter, so paint must not depend on it.
    const p = await open({}, () => {
      Object.defineProperty(CanvasRenderingContext2D.prototype, 'filter', {
        get: () => 'none',
        set: () => {},
      })
    })
    const tone = () =>
      p.evaluate(() => {
        const t = qa.state().tanks[0],
          fx = document.getElementById('fx'),
          b = document.getElementById('field').getBoundingClientRect(),
          at = qa.project(t.x, t.y),
          k = fx.width / b.width
        const d = fx
          .getContext('2d')
          .getImageData(Math.round((at.x - b.left) * k) - 14, Math.round((at.y - b.top) * k) - 14, 28, 28).data
        const sum = [0, 0, 0]
        for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) sum[j] += d[i + j]
        return sum
      })
    await play(p)
    const blue = await tone()
    assert.ok(blue[2] > blue[0] * 1.5, 'Expected a blue tank ' + blue)
    await p.evaluate(() => (qa.state().save.paint = 1))
    await play(p)
    const pink = await tone()
    assert.ok(pink[0] > pink[2], 'Expected a repainted tank ' + pink)
    assert.deepEqual(p.errors, [])
    await p.context().close()
  }
  console.log('Even frame pacing, overlapping taps, audio recovery, storage notice and paint passed.')
} finally {
  await b.close()
  server.httpServer.close()
}
