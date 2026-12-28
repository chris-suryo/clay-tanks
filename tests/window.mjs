// Browser layout and audio checks. Never inspect the game instance.
// Real mouse input plus a 125% device-scale viewport and a visual zoom cycle.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5552 } })
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const b = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
const p = await b.newPage({
  viewport: { width: 1024, height: 576 },
  deviceScaleFactor: 1.25,
  reducedMotion: 'reduce',
})
const c = await p.context().newCDPSession(p)
const issues = []
p.on('pageerror', (e) => issues.push(e.message))
p.on('response', (r) => {
  if (r.status() >= 400) issues.push(r.url())
})
p.setDefaultTimeout(10000)
const click = (name) => p.locator('[data-action="' + name + '"]').click()
const gain = () => p.evaluate(() => window.outputGain?.gain.value)
const layout = async (name) => {
  await p.waitForTimeout(140)
  const invalid = await p.evaluate(() => {
    const field = document.querySelector('#field').getBoundingClientRect()
    const within = (rect) =>
      rect.left >= field.left - 1 &&
      rect.right <= field.right + 1 &&
      rect.top >= field.top - 1 &&
      rect.bottom <= field.bottom + 1
    const elements = [...document.querySelectorAll('button,.card,.clay,.controls,.ammo i')].filter(
      (e) => e.offsetWidth,
    )
    return elements
      .filter((e) => !within(e.getBoundingClientRect()))
      .map((e) => e.dataset.action || e.className)
  })
  assert.deepEqual(invalid, [], name)
  await p.screenshot({ path: 'captures/window-' + name + '.png' })
}
try {
  await mkdir('captures', { recursive: true })
  // Observe the actual gain feeding the audio destination without replacing
  // the sounds, microphone access, or reading any captured audio.
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (dest, ...args) {
      if (this instanceof GainNode && dest === this.context.destination) window.outputGain = this
      return connect.call(this, dest, ...args)
    }
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.evaluate(() => document.fonts.ready)
  await click('settings')
  assert.ok((await gain()) > 0)
  await click('mute')
  assert.equal(await gain(), 0)
  await p.reload()
  await click('settings')
  assert.equal(await gain(), 0)
  await click('mute')
  assert.ok((await gain()) > 0)
  await layout('settings')
  await click('back')
  await click('classic')
  await click('next')
  await click('skip')
  await layout('scale-125')
  await c.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.25 })
  const zoom = await p.evaluate(() => visualViewport.scale)
  assert.ok(zoom > 1.24 && zoom < 1.26)
  await c.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 })
  assert.equal(await p.evaluate(() => visualViewport.scale), 1)
  await p.keyboard.press('Escape')
  await p.setViewportSize({ width: 800, height: 690 })
  await layout('paused-tall')
  await p.setViewportSize({ width: 1350, height: 540 })
  await layout('paused-wide')
  await click('pause')
  await p.mouse.wheel(120, 600)
  await layout('wide')
  assert.deepEqual(await p.evaluate(() => [scrollX, scrollY]), [0, 0])
  const rect = await p.locator('#field').boundingBox()
  assert.ok(rect.x > 160)
  // The sentry may fire during a slow capture. Hold long enough for a second pellet.
  await p.mouse.move(rect.x + (rect.width * 1027) / 1280, rect.y + (rect.height * 209) / 720)
  await p.mouse.down()
  await p.waitForTimeout(660)
  await p.mouse.up()
  await p.getByText('Mission clear!', { exact: true }).waitFor()
  assert.deepEqual(issues, [])
  console.log(
    'Master gain, mute + reload + unmute, 1.25 DPR, 125% visual zoom and reset, tall/wide HUD, wheel, post-resize held fire clear.',
  )
} finally {
  await b.close()
  server.httpServer.close()
}
