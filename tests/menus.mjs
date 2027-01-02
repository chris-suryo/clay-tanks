// Menu safety and focus with a simulated controller, keyboard and touch in Chromium.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5921 } })
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--disable-gpu'],
})
const url = server.resolvedUrls.local[0] + '?qa=1'
const key = 'clay-tanks.five.v1'
try {
  {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
    p.setDefaultTimeout(9000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.addInitScript(() => {
      window.pad = {
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
    })
    await p.goto(url)
    await p.waitForFunction(() => window.qa?.state().ready)
    const tick = () =>
      p.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      )
    const press = async (i) => {
      for (const v of [true, false]) {
        await p.evaluate(([i, v]) => (window.pad.buttons[i].pressed = v), [i, v])
        await tick()
      }
    }
    const focus = () => p.evaluate(() => document.activeElement?.dataset?.action)
    const go = async (action) => {
      for (let i = 0; i < 16 && (await focus()) !== action; i++) await press(13)
      assert.equal(await focus(), action)
      await press(0)
    }
    const title = () => p.locator('h1').first().innerText()
    // Repeated A stays on the same option instead of falling back to Done.
    await go('garage')
    await go('paint')
    await press(0)
    await press(0)
    assert.equal(await title(), 'Customize')
    assert.equal(await p.evaluate(() => qa.state().save.paint), 3)
    await press(1)
    assert.equal(await focus(), 'garage')
    // A double press on Reset data must land on Cancel.
    await p.evaluate(() => (qa.state().save.unlocked = 9))
    await go('settings')
    await go('tab-advanced')
    await go('reset')
    assert.equal(await title(), 'Erase everything?')
    assert.equal(await focus(), 'settings')
    await press(0)
    assert.equal(await p.evaluate(() => qa.state().save.unlocked), 9)
    await press(1)
    // Instructions follow the input in use, and the card survives the change.
    await go('classic')
    await p.waitForSelector('[data-action=next]:enabled')
    assert.match(await p.locator('.controls').innerText(), /Left stick/)
    await p.mouse.click(5, 5)
    assert.match(await p.locator('.controls').innerText(), /WASD/)
    await press(12)
    assert.match(await p.locator('.controls').innerText(), /Left stick/)
    await p.evaluate(() => (window.pad = null))
    await p.waitForFunction(() => /WASD/.test(document.querySelector('.controls')?.innerText))
    await p.getByText('Controller disconnected.').waitFor()
    // Lose every life. New run asks first and Escape leaves the result screens.
    await p.evaluate(() => qa.stage(7))
    for (let i = 0; i < 3; i++) {
      await p.waitForFunction(() => qa.state().ready)
      if (i) await p.click('[data-action=next]')
      await p.click('[data-action=next]')
      await p.click('[data-action=skip]')
      await p.waitForFunction(() => qa.state().phase === 'play')
      await p.evaluate(() => qa.end(false))
      await p.waitForFunction(() => qa.state().phase !== 'play' && !qa.state().delay)
    }
    assert.equal(await title(), 'Game over')
    await p.click('[data-action=classic]')
    assert.equal(await title(), 'Start a new run?')
    await p.keyboard.press('Escape')
    assert.equal(await title(), 'Game over')
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('#home .hot').innerText(), 'Checkpoint · 06')
    // Back returns to the screen that opened the question.
    await p.click('[data-action=choose]')
    await p.click('[data-action=classic]')
    await p.click('[data-action=back]')
    assert.ok(await p.locator('#missions').count())
    await p.click('[data-action=back]')
    // Reconnect. Directions follow the mission picture and the settings columns.
    await p.evaluate(() => {
      window.pad = {
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }
      qa.state().save.unlocked = 25
    })
    await press(12)
    await go('choose')
    assert.equal(await focus(), 'pick-24')
    await press(12)
    await press(12)
    await press(15)
    assert.equal(await focus(), 'stage-22')
    await press(14)
    assert.equal(await focus(), 'pick-22')
    await press(14)
    assert.equal(await focus(), 'pick-22')
    for (let i = 0; i < 3; i++) await press(12)
    assert.equal(await focus(), 'chapter-4')
    await press(13)
    assert.equal(await focus(), 'pick-22')
    await press(1)
    await go('settings')
    await press(15)
    assert.equal(await p.evaluate(() => document.activeElement.id), 'sfx')
    await press(13)
    assert.equal(await focus(), 'mute')
    await press(14)
    assert.equal(await focus(), 'tab-audio')
    await press(1)
    // The Field Guide scrolls although Back is its only button.
    await p.setViewportSize({ width: 1920, height: 1080 })
    await p.evaluate(() => (qa.state().save.encountered = ['brown', 'amber', 'red', 'mint', 'plum', 'gold', 'ivory', 'coal', 'viper', 'oracle', 'warden', 'guard', 'king']))
    await go('guide')
    const list = () =>
      p.locator('.guide-list').evaluate((e) => [e.scrollTop, e.scrollHeight - e.clientHeight])
    for (let i = 0; i < 6; i++) await press(13)
    const [top, end] = await list()
    assert.ok(end < 4 || top >= end - 2, 'guide did not reach its end')
    await press(1)
    await p.setViewportSize({ width: 1280, height: 720 })
    // Menu starts a mission. Losing the controller stops the countdown.
    await p.evaluate(() => qa.stage(7))
    await p.waitForFunction(() => qa.state().ready)
    await press(9)
    await p.locator('.count').waitFor()
    await p.evaluate(() => {
      window.saved = window.pad
      window.pad = null
    })
    await p.waitForFunction(() => !document.querySelector('.count'))
    assert.equal(await p.evaluate(() => qa.state().phase), 'brief')
    await p.evaluate(() => (window.pad = window.saved))
    await tick()
    await press(9)
    await p.locator('.count').waitFor()
    await press(9)
    await p.waitForFunction(() => qa.state().phase === 'play')
    // A stick held through the hit leaves the choice alone until it is let go.
    await p.evaluate(() => {
      window.pad.axes[0] = -1
      qa.end(false)
    })
    await p.waitForFunction(() => qa.state().phase === 'hit' && !qa.state().delay)
    await p.waitForTimeout(700)
    assert.equal(await focus(), 'next')
    await p.evaluate(() => (window.pad.axes[0] = 0))
    await tick()
    await press(14)
    assert.equal(await focus(), 'menu')
    await press(15)
    await press(0)
    await p.waitForFunction(() => qa.state().phase === 'brief' && qa.state().ready)
    await press(9)
    await press(9)
    await p.waitForFunction(() => qa.state().phase === 'play')
    await press(9)
    await go('leave')
    assert.equal(await title(), 'Leave Classic?')
    assert.equal(await focus(), 'back')
    await press(9)
    assert.equal(await title(), 'Paused')
    assert.deepEqual(errors, [])
    console.log('PASS controller focus, safe defaults, live instructions, game over, back')
    await p.close()
  }
  for (const [width, height] of [
    [852, 393],
    [568, 320],
  ]) {
    const p = await b.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true })
    p.setDefaultTimeout(9000)
    await p.goto(url)
    await p.waitForFunction(() => window.qa?.state().ready)
    const tap = (a) => p.locator('[data-action=' + a + ']').tap()
    await tap('settings')
    await tap('tab-advanced')
    await tap('lab')
    await p.waitForTimeout(400) // card entrance
    const back = await p.locator('.card [data-action=settings]').boundingBox()
    assert.ok(back.y + back.height <= height && back.height >= 44)
    assert.ok(await p.locator('.log').evaluate((e) => e.scrollHeight > e.clientHeight))
    await tap('settings')
    await tap('back')
    await tap('choose')
    const gap = await p.evaluate(
      () =>
        document.querySelector('.print').getBoundingClientRect().left -
        document.querySelector('[data-action=chapter-4]').getBoundingClientRect().right,
    )
    assert.ok(gap >= 0, 'chapter tabs overlap the preview')
    await tap('back')
    // A briefing with a tip waits to be read.
    await p.evaluate((k) => localStorage.removeItem(k), key)
    await p.evaluate(() => qa.stage(1))
    await p.waitForFunction(() => qa.state().ready)
    await tap('next')
    await tap('skip')
    await p.waitForFunction(() => qa.state().phase === 'play')
    await p.evaluate(() => qa.end(true))
    await p.waitForFunction(() => qa.state().phase === 'clear' && !qa.state().delay)
    await tap('next')
    await p.waitForFunction(() => qa.state().ready)
    await p.waitForTimeout(2600)
    assert.equal(await p.locator('.tip').innerText(), 'Mines break cracked clay. Drop one and get clear.')
    assert.equal(await p.evaluate(() => qa.state().phase), 'brief')
    assert.equal(await p.locator('.count').count(), 0)
    console.log('PASS touch', width, height, 'playtest scroll, chapter tabs, tip waits')
    await p.close()
  }
  {
    const ctx = await b.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true })
    const open = async () => {
      const p = await ctx.newPage()
      p.setDefaultTimeout(9000)
      await p.goto(url)
      await p.waitForFunction(() => window.qa?.state().ready)
      return p
    }
    const p = await open()
    const start = async (stage) => {
      await p.evaluate((s) => qa.stage(s), stage)
      await p.waitForFunction(() => qa.state().ready)
      await p.locator('[data-action=next]').tap()
      await p.locator('[data-action=skip]').tap()
      await p.waitForFunction(() => qa.state().phase === 'play')
    }
    // A double tap opens the question and stops there.
    for (const gap of [60, 150, 300]) {
      await start(7)
      await p.locator('#hud [data-action=pause]').tap()
      await p.waitForTimeout(300)
      const r = await p.locator('[data-action=restart]').boundingBox()
      const at = [r.x + r.width * 0.8, r.y + r.height / 2]
      await p.touchscreen.tap(...at)
      await p.waitForTimeout(gap)
      await p.touchscreen.tap(...at)
      await p.waitForTimeout(150)
      assert.equal(await p.evaluate(() => qa.state().stage), 7)
      assert.ok(await p.evaluate(() => qa.state().paused))
    }
    // Holding Enter presses one button, not a chain of them.
    await p.waitForTimeout(450)
    if (await p.locator('.card [data-action=back]').count()) await p.locator('[data-action=back]').tap()
    await p.locator('[data-action=leave]').focus()
    for (let i = 0; i < 12; i++) await p.keyboard.down('Enter')
    await p.keyboard.up('Enter')
    assert.equal(await p.locator('h1').first().innerText(), 'Leave Classic?')
    await p.waitForTimeout(450)
    await p.locator('[data-action=menu]').tap()
    // A tab left on the menu picks up progress made in another one.
    const q = await open()
    await p.evaluate(() => {
      qa.state().save.unlocked = 19
      document.querySelector('[data-action=garage]').click()
      document.querySelector('[data-action=paint]').click()
    })
    await q.waitForFunction(() => qa.state().save.unlocked === 19)
    await q.close()
    // Keys finish the chapter slide before they start the mission under it.
    await p.bringToFront()
    await start(4)
    await p.evaluate(() => qa.end(true))
    await p.waitForFunction(() => qa.state().phase === 'clear' && !qa.state().delay)
    await p.keyboard.press('Enter')
    await p.locator('.crossing').waitFor()
    await p.keyboard.press('Enter')
    assert.equal(await p.locator('.crossing').count(), 0)
    assert.equal(await p.locator('.count').count(), 0)
    console.log('PASS double tap, held Enter, second tab, chapter slide')
    await ctx.close()
  }
} finally {
  await b.close()
  server.httpServer.close()
}
