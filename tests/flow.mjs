import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = process.env.GAME_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 5560 } })
const b =
  process.env.ENGINE === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        executablePath:
          process.env.CHROME_PATH ||
          (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
        args: ['--enable-unsafe-swiftshader'],
      })
const p = await b.newPage({
  viewport: { width: 1280, height: 720 },
  ignoreHTTPSErrors: process.env.ALLOW_PROXY_CERT === '1',
})
const issues = []
p.on('pageerror', (e) => issues.push(e.message))
p.on('response', (r) => {
  if (r.status() >= 400) issues.push(r.url())
})
const click = (n) => p.locator('[data-action="' + n + '"]').click()
const snap = (n) => p.screenshot({ path: 'captures/' + (server ? 'local' : 'live') + n + '.png' })
p.setDefaultTimeout(17000)
try {
  await p.goto(process.env.GAME_URL || server.resolvedUrls.local[0])
  await p.locator('#home').waitFor()
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(500)
  await snap('Menu')
  await click('garage')
  await click('paint')
  await click('hat')
  await click('pilot')
  await p.waitForTimeout(450)
  await snap('Garage')
  await p.reload()
  await click('garage')
  assert.match(await p.locator('.card').innerText(), /Rose/)
  await click('back')
  await click('classic')
  await p.getByText('Start', { exact: true }).waitFor()
  await p.waitForTimeout(400)
  await snap('Brief')
  await click('next')
  await p.locator('.count').waitFor()
  await snap('Countdown')
  await p.locator('#field.playing').waitFor()
  await p.mouse.click(1027, 209)
  await p.getByText('Mission clear!', { exact: true }).waitFor()
  await p.waitForTimeout(350)
  await snap('Result')
  await p.getByText('Mission 02', { exact: true }).waitFor()
  await click('pause')
  await click('leave')
  await click('menu')
  await p.reload()
  await p.locator('[data-action=continue]').waitFor()
  await p.waitForTimeout(600)
  await snap('Continue')
  await click('garage')
  await click('hat')
  await p.getByText('Topper · Top hat').waitFor()
  await click('back')
  await click('classic')
  await click('back')
  await click('continue')
  await p.getByText('Split Pea', { exact: true }).waitFor()
  await click('menu')
  await click('choose')
  assert.equal(await p.locator('.tile').count(), 20)
  assert.equal(await p.locator('.tile:enabled').count(), 2)
  await p.waitForTimeout(600)
  await snap('Practice')
  assert.deepEqual(issues, [])
  console.log(
    'PASS Garage reload, countdown, aimed opening clear, automatic mission 2, pause, earned top hat, save reload and Continue, 2/20 unlocked',
  )
} finally {
  console.log(issues)
  await b.close()
  server?.httpServer.close()
}
