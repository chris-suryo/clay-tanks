import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('captures', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 5742 } })
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({
    viewport: { width: 874, height: 402 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    const start = AudioBufferSourceNode.prototype.start
    window.starts = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      starts.push([this.buffer.duration, this.loop])
      return start.apply(this, args)
    }
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        const probe = (window.probe = this.context.createAnalyser())
        probe.fftSize = 4096
        connect.call(this, probe)
      }
      return connect.call(this, dest, ...args)
    }
    window.sample = () => {
      const data = new Float32Array(4096)
      probe.getFloatTimeDomainData(data)
      return Math.max(...data.map(Math.abs))
    }
  })
  const tap = (a) => p.locator('[data-action=' + a + ']').tap()
  const check = async (name) => {
    await p.waitForTimeout(400)
    const peak = await p.evaluate(() => sample())
    console.log(name, peak)
    assert.ok(peak > 0.001 && peak < 1)
  }
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { left: 62, right: 62, top: 0, bottom: 21 },
  })
  await p.goto(server.resolvedUrls.local[0] + '?qa=1')

  await p.waitForSelector('#home')
  await p.evaluate(() => qa.stage(24))
  await tap('next')
  await tap('skip')
  await p.waitForFunction(() => starts.some(([d, l]) => l && Math.abs(d - 45) < 0.2))
  await check('Kiln loop')
  await p.evaluate(() => qa.end(true))
  await p.waitForFunction(() => qa.state().tanks[4].alive)
  await p.waitForTimeout(850)
  await p.screenshot({ path: 'captures/kiln-wave.png' })
  await p.waitForTimeout(1850)
  await p.evaluate(() => qa.end(true))
  await p.waitForFunction(() => starts.some(([d, l]) => l && Math.abs(d - 38.4) < 0.2))
  await check('Sovereign loop')
  await p.waitForTimeout(330)
  await p.screenshot({ path: 'captures/kiln-title.png' })
  await p.waitForTimeout(2050)
  await p.screenshot({ path: 'captures/kiln-fight.png' })
  const loopCount = await p.evaluate(() => starts.filter(([, loop]) => loop).length)
  await tap('pause')
  await tap('settings')
  await tap('track')
  await p.waitForFunction((n) => starts.filter(([, loop]) => loop).length > n, loopCount)
  await check('Selected track while in the kiln')

  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
