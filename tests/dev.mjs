import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
const srv = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1', port: 5539 } })
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu'],
})
try {
  const page = await b.newPage({
    viewport: { width: 852, height: 393 },
    hasTouch: true,
    ignoreHTTPSErrors: !!process.env.CLOUD_PROXY,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const url = process.argv[2] || srv.resolvedUrls.local[0]
  await page.goto(url + '?dev=1')
  await page.waitForSelector('.tile')
  await page.evaluate(() => localStorage.setItem('clay-tanks.five.v1', JSON.stringify({ unlocked: 3 })))
  for (const n of [0, 1, 2, 3, 4]) {
    await page.locator('[data-action=chapter-' + n + ']').tap()
    assert.equal(await page.locator('.tile:enabled').count(), 5)
  }
  await page.locator('[data-action=pick-24]').tap()
  await page.locator('.print img').evaluate((i) => i.decode())
  await page.screenshot({ path: 'captures/dev25.png' })
  await page.locator('[data-action=stage-24]').tap()
  await page.getByRole('button', { name: 'Start', exact: true }).tap()
  await page.waitForTimeout(2800)
  await page.screenshot({ path: 'captures/play25.png' })
  assert.match(await page.innerText('#hud'), /25/)
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('clay-tanks.five.v1')).unlocked),
    3,
  )
  await page.goto(url)
  await page.getByRole('button', { name: 'Missions', exact: true }).tap()
  assert.equal(await page.locator('.tile:enabled').count(), 3)
  assert.deepEqual(errors, [])
  console.log('PASS: dev chapters, touch start 25, return to ordinary save')
} finally {
  await b.close()
  srv?.httpServer.close()
}
