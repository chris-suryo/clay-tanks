import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('captures', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 5688 } })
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
  const slots = await p.evaluate(async () => {
    const img = new Image()
    img.src = './plates/extras.webp'
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    return Array.from({ length: 16 }, (_, i) => ctx.getImageData(i * 192 + 96, 288, 1, 1).data[3])
  })
  assert.ok(
    slots.slice(0, 8).every((v) => v > 240),
    JSON.stringify(slots),
  )
  await tap('settings')
  await p.waitForFunction(() => starts.some((x) => x[1]))
  await check('march')
  for (const [width, height] of [
    [1194, 834],
    [667, 320],
    [874, 402],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(350)
    await p.screenshot({ path: 'captures/mix-' + width + '.png' })
    const card = await p.locator('.card').boundingBox()
    console.log(width, card)
    assert.ok(card.y >= 0 && card.y + card.height <= height - 21)
  }
  await tap('track')
  await p.waitForFunction(() => starts.filter((x) => x[1]).length === 2)
  await check('pulse')
  await tap('mute')
  await check('music only')
  await tap('band')
  await p.waitForTimeout(650)
  assert.ok(await p.evaluate(() => sample() < 0.0001))
  await tap('mute')
  await tap('back')
  await tap('classic')
  await tap('next')
  await tap('skip')
  await p.keyboard.down('ArrowRight')
  await p.waitForFunction(() => qa.state().elapsed > 0.22)
  await p.keyboard.up('ArrowRight')
  await p.touchscreen.tap(650, 105)
  await p.waitForFunction(() => qa.state().shots.length > 0)
  await p.evaluate(() => qa.end(true))
  await p.waitForFunction(() => starts.some(([d, loop]) => d > 1 && !loop))
  await check('win cue only')
  await p.reload()
  await tap('settings')
  assert.equal(await p.locator('[data-action=band]').innerText(), 'Off')
  assert.match(await p.locator('[data-action=track]').innerText(), /Night Shift/)
  await tap('band')
  await p.waitForFunction(() => starts.some((x) => x[1]))
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await p.waitForFunction(() => probe.context.state === 'suspended')
  await tap('back')
  await check('resume')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server.close()
}
