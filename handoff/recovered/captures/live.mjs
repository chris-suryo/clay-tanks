import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const server = process.env.PHONE_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 5619 } })
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await mkdir('captures', { recursive: true })
  const p = await b.newPage({
    viewport: { width: 874, height: 402 },
    isMobile: true,
    hasTouch: true,ignoreHTTPSErrors:true,
    deviceScaleFactor: 1,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', r => {
    const url = new URL(r.url())
    if (url.origin === new URL(p.url()).origin && r.status() >= 400) errors.push(url.pathname)
  })
  const tap = (a) => p.locator('[data-action=' + a + ']').tap()
  await p.goto(process.env.PHONE_URL || server.resolvedUrls.local[0])
  await p.waitForSelector('#home')
  p.setDefaultTimeout(22000)
  assert.equal(
    await p.evaluate(async () => {
      const manifest = await (await fetch(document.querySelector('[rel=manifest]').href)).json()
      const apple = document.querySelector('[rel=apple-touch-icon]')
      for (const { src, sizes } of [...manifest.icons, { src: apple.href, sizes: '180x180' }]) {
        const img = new Image()
        img.src = src
        await img.decode()
        if (img.width + 'x' + img.height !== sizes) throw Error(src)
      }
      return manifest.display
    }),
    'standalone',
  )
  const cdp = await p.context().newCDPSession(p)
  for (const [width, height, side, bottom] of [
    [1280, 498, 0, 20],
    [667, 320, 0, 0],
    [1194, 834, 0, 20],
    [874, 402, 62, 21],
  ]) {
    await p.setViewportSize({ width, height })
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { left: side, right: side, bottom, top: 0 },
    })
    await p.waitForTimeout(500)
    for (const btn of await p.locator('#home button').all()) {
      const r = await btn.boundingBox()
      assert.ok(
        r.y >= 0 &&
          r.y + r.height <= height - bottom &&
          r.x >= side &&
          r.x + r.width <= width - side,
      )
    }
    await p.screenshot({ path: 'captures/home-' + width + '.png' })
    console.log(width, height, 'menu OK')
  }
  await tap('classic')
  await tap('next')
  await p.locator('[data-action=pause]').waitFor({ timeout: 22000 })
  await p.screenshot({ path: 'captures/phone-play.png' })
  await p.setViewportSize({ width: 402, height: 874 })
  await p.waitForSelector('#rotate')
  await p.setViewportSize({ width: 874, height: 402 })
  await p.waitForSelector('[data-action=resume],.card')
  await p.reload()
  await p.waitForSelector('[data-action=continue]')
  await p.waitForTimeout(1750)
  await p.screenshot({ path: 'captures/phone-resume.png' })
  assert.deepEqual(errors, [])
  console.log('touch launch, rotation, reload, Continue OK')
} finally {
  await b.close()
  await server?.close()
}
