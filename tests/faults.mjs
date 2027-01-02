import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync } from 'node:fs'
const dir = process.argv[2] || 'dist'
const server = await preview({ build: { outDir: dir }, preview: { host: '127.0.0.1', port: 5571 } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
let pass = 0,
  skip = 0,
  fail = 0
mkdirSync('captures', { recursive: true })
try {
  for (const test of [
    'audio-denied',
    'audio-resume',
    'blocked',
    'quota',
    'malformed',
    'old',
    'gl-init',
    'gl-loss',
    'stale',
    'reduced',
    'keyboard',
    'background',
    'freeze',
    'pagehide',
  ]) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(test)) continue
    const ctx = await b.newContext({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    p.setDefaultTimeout(12500)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const click = (a) => p.locator('[data-action=' + a + ']').click()
    try {
      await p.addInitScript((test) => {
        const key = 'clay-tanks.five.v1'
        if (test === 'blocked')
          Object.defineProperty(window, 'localStorage', {
            get() {
              throw new DOMException('blocked', 'SecurityError')
            },
          })
        if (test === 'quota')
          Storage.prototype.setItem = () => {
            throw new DOMException('full', 'QuotaExceededError')
          }
        if (test === 'malformed') localStorage.setItem(key, '{')
        if (test === 'old' && !localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify({ unlocked: 7, muted: true, paint: 2 }))
        if (test === 'audio-denied')
          window.AudioContext = class {
            constructor() {
              throw new DOMException('disabled', 'NotAllowedError')
            }
          }
        if (test === 'audio-resume') {
          const A = AudioContext
          window.AudioContext = class extends A {
            constructor() {
              super()
              window.audio = this
            }
          }
        }
        if (test === 'gl-init') {
          const old = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
            const gl = old.call(this, kind, ...args)
            if (kind === 'webgl2' && gl) gl.getExtension('WEBGL_lose_context')?.loseContext()
            return gl
          }
        }
        if (test === 'gl-loss') localStorage.setItem(key, JSON.stringify({ quality: 'fine' }))
      }, test)
      if (test === 'stale')
        await p.route('**/assets/index-*.js', (r) => r.fulfill({ status: 404, body: 'retired' }), {
          times: 1,
        })
      await p.goto(server.resolvedUrls.local[0] + (test === 'stale' ? '' : '?qa=1'))
      if (test === 'stale') {
        const link = p.getByRole('link', { name: 'Reload game' })
        await link.waitFor({ timeout: 3500 })
        await link.click()
        await p.locator('#home').waitFor()
        assert.ok(new URL(p.url()).searchParams.has('reload'))
        assert.equal(await p.evaluate(() => window.qa), undefined)
        await click('classic')
        await p.getByRole('button', { name: 'Start', exact: true }).click()
        await click('skip')
        await p.locator('#field.playing').waitFor()
        await p.mouse.click(770, 157)
        await p.locator('.ammo i.empty').first().waitFor()
        assert.deepEqual(errors, [])
        pass++
        console.log('PASS', test)
        continue
      }
      await p.waitForFunction(() => !!window.qa?.state().ready)
      if (test === 'old') {
        const s = await p.evaluate(() => qa.state().save)
        assert.equal(s.unlocked, 7)
        assert.equal(s.muted, true)
        assert.equal(s.paint, 2)
      }
      if (test === 'reduced') assert.equal(await p.evaluate(() => qa.state().save.shake), 0)
      if (test === 'keyboard') {
        await p.keyboard.press('Tab')
        assert.equal(await p.evaluate(() => document.activeElement.dataset.action), 'classic')
        await p.keyboard.press('Enter')
      } else await click('classic')
      await p.waitForFunction(() => qa.state().phase === 'brief' && qa.state().ready)
      if (test === 'blocked' || test === 'quota')
        assert.match(await p.locator('#notice').textContent(), /Can’t save in this browser/)
      if (test === 'malformed') assert.equal(await p.evaluate(() => qa.state().save.quality), 'fast')
      if (test === 'audio-resume') {
        await p.evaluate(() => audio.suspend())
        assert.equal(await p.evaluate(() => audio.state), 'suspended')
      }
      await click('next')
      await click('skip')
      if (test === 'audio-resume') await p.waitForFunction(() => audio.state === 'running')
      if (test === 'gl-loss') {
        await p.evaluate(() => {
          window.loss = document
            .querySelector('#world canvas:nth-of-type(3)')
            .getContext('webgl2')
            .getExtension('WEBGL_lose_context')
          loss.loseContext()
        })
        await p.waitForFunction(
          () => qa.state().paused && qa.state().save.quality === 'fast',
          undefined,
          {
            timeout: 4200,
          },
        )
        await p.evaluate(() => loss.restoreContext())
        await p.waitForFunction(
          () =>
            !document
              .querySelector('#world canvas:nth-of-type(3)')
              .getContext('webgl2')
              .isContextLost(),
        )
        await click('pause')
      }
      if (test === 'gl-init') assert.equal(await p.evaluate(() => qa.state().save.quality), 'fast')
      if (['background', 'freeze', 'pagehide'].includes(test)) {
        await p.keyboard.down('d')
        if (test === 'background') {
          const c = await p.context().newCDPSession(p)
          await p.evaluate(() => {
            window.signals = []
            for (const e of ['blur', 'freeze', 'pagehide', 'visibilitychange'])
              window.addEventListener(e, () => window.signals.push(e), true)
          })
          const other = await p.context().newPage()
          await other.bringToFront()
          await c.send('Page.setWebLifecycleState', { state: 'frozen' })
          await p.waitForTimeout(300)
          await c.send('Page.setWebLifecycleState', { state: 'active' })
          await p.bringToFront()
          await other.close()
          const signals = await p.evaluate(() => window.signals)
          console.log('browser signals', signals)
          if (!signals.length) {
            assert.deepEqual(errors, [])
            skip++
            console.log('SKIP headless CDP did not deliver a lifecycle change')
            continue
          }
        } else {
          await p.evaluate((t) => {
            ;(t === 'freeze' ? document : window).dispatchEvent(new Event(t))
          }, test)
        }
        await p.waitForFunction(() => qa.state().paused)
        await p.keyboard.up('d')
        await click('pause')
        const x = await p.evaluate(() => qa.state().tanks[0].x)
        await p.waitForTimeout(200)
        assert.equal(await p.evaluate(() => qa.state().tanks[0].x), x)
      }
      if (test === 'keyboard') {
        await p.keyboard.press('Escape')
        assert.ok(await p.evaluate(() => qa.state().paused))
        await p.keyboard.press('Escape')
      }
      if (test === 'old') {
        await p.reload()
        await click('continue')
        await p.waitForFunction(() => qa.state().ready)
        assert.equal(await p.evaluate(() => qa.state().lives), 3)
        await click('next')
        await click('skip')
      }
      await p.waitForFunction(() => qa.state().phase === 'play' && !qa.state().paused)
      await p.evaluate(() => qa.end(true))
      await p.getByText('Mission clear!', { exact: true }).waitFor()
      assert.deepEqual(errors, [])
      pass++
      console.log('PASS', test)
    } catch (e) {
      fail++
      console.log('FAIL', test, e.message.slice(0, 220), errors.slice(0, 2))
      await p.screenshot({ path: 'captures/fault-' + test + '.png', timeout: 2500 }).catch(() => {})
    } finally {
      await ctx.close()
    }
  }
} finally {
  await b.close()
  server.httpServer.close()
}
console.log({ pass, fail, skip })
assert.equal(fail, 0)
