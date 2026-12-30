// Local renderer check. Place the player on the near shoulder, next to the passing engine.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const server = await preview({ preview: { host: '127.0.0.1', port: 5878 } })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  mkdirSync('captures', { recursive: true })
  for (const quality of ['fast', 'fine']) {
    const page = await browser.newPage({ viewport: { width: 1120, height: 630 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(
      (q) => localStorage.setItem('clay-tanks.five.v1', JSON.stringify({ quality: q })),
      quality,
    )
    await page.goto(server.resolvedUrls.local[0] + '?qa=1')
    await page.waitForSelector('#home')
    await page.evaluate(() => qa.stage(15))
    await page.locator('[data-action=next]').click()
    await page.evaluate(() => Object.assign(qa.state().tanks[0], { x: 3.8, y: 6.44, body: 0, aim: 0 }))
    await page.locator('[data-action=skip]').click()
    await page.waitForFunction(() => qa.state().elapsed > 0.1)
    const state = await page.evaluate(() => ({
      quality: qa.state().save.quality,
      player: qa.state().tanks[0],
      layers: [...document.querySelectorAll('#world canvas')]
        .filter((c) => !c.hidden && c.width > 1)
        .map((c) => c.width),
    }))
    assert.equal(state.quality, quality)
    assert.ok(state.player.alive && state.player.y >= 6.43)
    assert.equal(state.layers.length, quality === 'fine' ? 4 : 2)
    await page.screenshot({ path: 'captures/rail-contact-' + quality + '.png' })
    assert.deepEqual(errors, [])
    console.log(quality, state.layers)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
