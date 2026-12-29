import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
try {
  const p = await b.newPage({ hasTouch: true, ignoreHTTPSErrors: !!process.env.LAB_URL })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(process.env.LAB_URL || 'http://127.0.0.1:5738')
  const c = await p.context().newCDPSession(p)
  const storage = () => p.evaluate(() => JSON.stringify(localStorage))
  const initial = await storage()
  const hit = async (k, root = 'main') =>
    p.locator(root + ' [data-act="' + k + '"]').tap({ timeout: 5000 })
  const tab = (k) => hit(k, 'header')
  for (const [width, height, side, bottom] of [
    [1600, 980, 0, 0],
    [874, 402, 62, 21],
    [1194, 834, 0, 20],
    [667, 375, 0, 0],
  ]) {
    await p.setViewportSize({ width, height })
    await c.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { left: side, right: side, top: 0, bottom },
    })
    for (const k of 'ABCD') {
      await tab(k)
      for (const t of ['Type', 'Home', 'HUD', 'Settings', 'Missions']) {
        await tab(t)
        const outside = await p.evaluate(
          async ([side, bottom]) => {
            await document.fonts.ready
            await Promise.all([...document.images].map((i) => i.decode()))
            const m = document.querySelector('main').getBoundingClientRect()
            return [...document.querySelectorAll('header button,main button,main input')]
              .filter((e) => {
                const r = e.getBoundingClientRect()
                return (
                  r.left < side - 1 ||
                  r.right > innerWidth - side + 1 ||
                  r.top < 0 ||
                  r.bottom > innerHeight - bottom + 1 ||
                  (e.closest('main') && r.bottom > m.bottom + 1)
                )
              })
              .map((e) => e.outerHTML.slice(0, 95))
          },
          [side, bottom],
        )
        assert.deepEqual(outside, [], [width, k, t, JSON.stringify(outside)].join(' '))
      }
    }
    await hit('stage7')
    await hit('HUD')
    assert.match(p.url(), /#D\/HUD\/8$/)
    await hit('pause')
    await hit('pause', '.veil')
    await hit('pause')
    await hit('Home')
    await hit('Settings')
    await hit('Graphics')
    await hit('Soundtrack')
    await p.locator('input').first().fill('36')
    const before = await p.locator('.knobs').textContent()
    await tab('C')
    assert.equal(await p.locator('.knobs').textContent(), before)
    assert.match(before, /36%/)
    await hit('Home')
    await hit('HUD')
    await p.keyboard.press('a')
    assert.match(p.url(), /#A\/HUD\/8$/)
    await p.keyboard.press('Escape')
    console.log(width, 'OK')
  }
  assert.equal(await storage(), initial)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
