import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const s = await preview({ preview: { port: 5589, host: '127.0.0.1' } })
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-gpu'],
})
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (r.url().includes('/api/attempt')) errors.push('unexpected attempt')
  })
  p.setDefaultTimeout(12000)
  const hit = (a) => p.locator('[data-action=' + a + ']').click()
  await p.addInitScript(() => {
    let time = performance.now()
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => raf(() => fn((time += 20)))
  })
  await p.goto(s.resolvedUrls.local[0] + '?qa=1')
  await hit('classic')
  await hit('next')
  await hit('skip')
  await p.mouse.move(835, 145)
  await p.mouse.down()
  await p.waitForFunction(() => qa.state().fired === 1 && qa.state().elapsed > 0.32)
  await p.mouse.up()
  await p.keyboard.down('f')
  await p.waitForFunction(() => qa.state().fired === 2 && qa.state().tanks[0].cool <= 0)
  await p.keyboard.down('f')
  await p.waitForTimeout(80)
  await p.keyboard.up('f')
  assert.equal(await p.evaluate(() => qa.state().fired), 2)
  await p.reload()
  const key = 'clay-tanks.five.v1'
  const read = () => p.evaluate((k) => localStorage.getItem(k), key)
  await hit('settings')
  assert.match(
    await p.locator('.prefs header small').innerText(),
    /^v\d+\.\d+\.\d+ \(Alpha\) · ([a-f0-9]{8}|local)$/,
  )
  await hit('tab-display')
  await hit('quality')
  const quality = await p.evaluate(() => qa.state().save.quality)
  await p.reload()
  await p.waitForSelector('#home')
  assert.equal(await p.evaluate(() => qa.state().save.quality), quality)
  const saved = await read()
  await hit('settings')
  await hit('tab-advanced')
  await hit('reset')
  await hit('settings')
  assert.equal(await read(), saved)
  await hit('developer')
  await p.waitForSelector('#missions')
  await hit('chapter-4')
  assert.equal(await p.locator('.tile:enabled').count(), 5)
  await hit('back')
  await hit('settings')
  await hit('mute')
  await hit('tab-advanced')
  await hit('developer')
  await p.waitForSelector('[data-action=continue]')
  assert.equal(await read(), saved)
  assert.deepEqual(errors, [])
  console.log(
    'PASS single mouse, keyboard, display reload, reset cancellation, Developer mode isolation',
  )
} finally {
  await b.close()
  await s.close()
}
