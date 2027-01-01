// A full Classic run through the public UI. Use a fresh browser, with no QA
// query, save injection, model access, level skips or outcome shortcuts.
// Playback controls requestAnimationFrame timestamps so the same inputs
// always reach the same 120 Hz simulation tick, even on a busy machine.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const tapes = JSON.parse(readFileSync('tests/fixtures/classic.json', 'utf8'))
assert.equal(tapes.length, 25)
const server = await preview({ preview: { host: '127.0.0.1', port: 5527 } })
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({
  executablePath,
  args: ['--enable-unsafe-swiftshader', '--disable-gpu', '--disable-accelerated-2d-canvas'],
})
const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' })
p.setDefaultTimeout(12000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})
const screen = async (name) => p.screenshot({ path: 'captures/replay-' + name + '.png' })
const tap = async (name) => p.getByRole('button', { name, exact: true }).click()
const frame = async (ticks) => p.evaluate((n) => window.advance(n), ticks)
const held = new Set()
async function drive(x, y) {
  const next = new Set([x < 0 ? 'a' : x > 0 ? 'd' : '', y < 0 ? 'w' : y > 0 ? 's' : ''].filter(Boolean))
  for (const key of held)
    if (!next.has(key)) {
      await p.keyboard.up(key)
      held.delete(key)
    }
  for (const key of next)
    if (!held.has(key)) {
      await p.keyboard.down(key)
      held.add(key)
    }
}
try {
  await mkdir('captures', { recursive: true })
  await p.addInitScript(() => {
    let callbacks = [],
      time
    window.requestAnimationFrame = (fn) => callbacks.push(fn)
    window.advance = (ticks) => {
      time ??= performance.now()
      do {
        // Stay below the app's normal 120 ms cap. A tiny offset on each
        // dispatch avoids landing one tick short due to binary rounding.
        const n = Math.min(12, ticks)
        time += n * (1000 / 120) + 0.00001
        const now = callbacks
        callbacks = []
        for (const fn of now) fn(time)
        ticks -= n
      } while (ticks > 0)
    }
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.evaluate(() => document.fonts.ready)
  assert.equal(await p.evaluate(() => window.qa), undefined)
  await tap('Classic')
  for (const [i, tape] of tapes.entries()) {
    const n = String(i + 1).padStart(2, '0')
    assert.equal(await p.locator('h1').innerText(), tape.name)
    await p.locator('#field:not(.awaiting)').waitFor()
    await frame(0)
    await tap('Start')
    await frame(288)
    await screen('stage-' + n)
    assert.equal(await p.locator('#hud .left .clay').first().innerText(), 'Mission ' + n)
    let tick = 0,
      lastShot = -25
    for (const [at, dx, dy, x, y, press, mine] of tape.actions) {
      assert.ok(at >= tick && at < tape.ticks)
      await frame(at - tick)
      tick = at
      if (i === 24 && at % 175 === 0) await screen('duel-' + at)
      await drive(dx, dy)
      // The tape was recorded when the game ignored presses within 25 ticks of a
      // shot or with five in flight. Now every press counts, so this player
      // keeps that rhythm by watching the ammunition lamps.
      const fire =
        press && at - lastShot >= 25 && (await p.locator('#hud .ammo i:nth-child(-n+5):not(.empty)').count())
      if (fire) lastShot = at
      if (mine) await p.keyboard.press('Space')
      if (fire) await p.mouse.click(x, y)
      else await p.mouse.move(x, y)
    }
    await frame(tape.ticks - tick)
    await drive(0, 0)
    await frame(96)
    const result = await p.locator('h1').allTextContents()
    console.log(n, tape.name, tape.ticks, 'ticks', (tape.ticks / 120).toFixed(2) + 's', result)
    assert.deepEqual(result, [i === tapes.length - 1 ? 'All clear!' : 'Mission clear!'])
    if (i < tapes.length - 1) await tap('Next mission')
  }
  await screen('victory')
  await tap('Main menu')
  await p.reload()
  await tap('Missions')
  const unlocked = new Set()
  for (let j = 0; j < 5; j++) {
    await p.locator('[data-action=chapter-' + j + ']').click()
    assert.equal(await p.locator('.tile:enabled').count(), 5)
    for (const id of await p
      .locator('.tile:enabled')
      .evaluateAll((xs) => xs.map((x) => x.dataset.action)))
      unlocked.add(id)
  }
  assert.equal(unlocked.size, 25)
  await p.waitForFunction(
    () => [...document.querySelectorAll('.print img')].every((i) => i.naturalWidth > 0),
    null,
    { polling: 30 },
  )
  await screen('unlocked')
  assert.deepEqual(errors, [])
  console.log('Classic cleared. All 25 rooms unlocked after reload.')
} catch (e) {
  console.error(errors)
  await screen('failure')
  throw e
} finally {
  await browser.close()
  server.httpServer.close()
}
