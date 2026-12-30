// Launches a private loopback server over the production bundle. The first
// scenario has no test globals. Later checks use ?qa=1 for observation and
// explicitly marked shortcuts to the last stage and its terminal state.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5521 } })
const root = server.resolvedUrls.local[0]
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.setDefaultTimeout(12000)
const button = (a) => page.locator('[data-action="' + a + '"]')
const click = async (a) => button(a).click()
const key = async (k) => page.keyboard.press(k)
const state = async () => page.evaluate(() => window.qa.state())
const wait = async (fn) => page.waitForFunction(fn)
const capture = async (name) =>
  page.screenshot({ path: 'captures/' + name + '.png', animations: 'disabled' })
const aim = async (x, y, shoot = true) => {
  const p = await page.evaluate(([x, y]) => window.qa.project(x, y), [x, y])
  await page.mouse.move(p.x, p.y)
  if (shoot) await page.mouse.click(p.x, p.y)
}
const waitPlay = async () => wait(() => qa.state().phase === 'play' && qa.state().ready)
const waitResult = async (phase) =>
  page.waitForFunction((phase) => qa.state().phase === phase && qa.state().delay === 0, phase)
try {
  await mkdir('captures', { recursive: true })
  await page.goto(root)
  await button('classic').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  assert.equal(await page.evaluate(() => window.qa), undefined)
  assert.ok(
    await page.evaluate(
      () =>
        document.querySelector('#bg').naturalWidth >= 1600 &&
        getComputedStyle(document.querySelector('#fx').previousElementSibling).display === 'none',
    ),
  )
  await capture('Menu')
  await click('settings')
  await click('tab-display')
  await page.locator('#shake').focus()
  await key('Home')
  await click('tab-audio')
  await click('mute')
  await click('tab-display')
  await capture('Settings')
  if (await button('screen').count()) {
    await click('screen')
    await wait(() => !!document.fullscreenElement)
    await click('screen')
    await wait(() => !document.fullscreenElement)
    console.log('Fullscreen API entered and exited')
  }
  await click('back')
  await click('classic')
  await wait(() => document.querySelector('#bg').src.endsWith('/0.webp'))
  await capture('Briefing')
  await click('next')
  if (await button('skip').count()) await click('skip')
  // No state lookup, no hooks. Manually measured center on 1440x810.
  await page.mouse.click(1155, 235)
  await page.getByText('Mission clear!', { exact: true }).waitFor()
  console.log('Standard entry point, first level mouse clear')
  await click('menu')
  await click('choose')
  assert.ok(await button('stage-1').isEnabled())
  assert.ok(await button('stage-2').isDisabled())
  await page.goto(root + '?qa=1')
  await button('classic').waitFor()
  const saved = (await state()).save
  assert.ok(saved.learned & 1)
  assert.ok(saved.muted && saved.shake === 0 && saved.unlocked === 2)
  console.log('Chromium', browser.version(), 'initial quality', saved.quality)
  await click('classic')
  await click('fresh')
  await click('next')
  if (await button('skip').count()) await click('skip')
  await waitPlay()
  await page.mouse.move(1045, 265)
  await page.keyboard.down('d')
  await wait(() => qa.state().tanks[0].x > 2.84)
  await page.keyboard.up('d')
  await key('Escape')
  const pause = await state()
  assert.ok(pause.paused && pause.tanks[0].aim < -0.1)
  await page.waitForTimeout(220)
  assert.equal((await state()).elapsed, pause.elapsed)
  await click('pause')
  await waitPlay()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.ok((await state()).paused)
  await click('restart')
  await click('again')
  await page.setViewportSize({ width: 1152, height: 800 })
  await click('next')
  if (await button('skip').count()) await click('skip')
  await waitPlay()
  await aim(17.3, 3.1)
  await wait(() => qa.state().shots.length > 0)
  await waitResult('clear')
  await click('next')
  if (await button('skip').count()) await click('skip')
  await click('next')
  if (await button('skip').count()) await click('skip')
  await waitPlay()
  // Both reflected rays hit the outer rim inside the stage. No game mutations.
  const hitX = 2 + (15.9 * (6 - 0.16)) / (6 + 2.2 - 0.32)
  await aim(hitX, 0.16)
  await wait(() => qa.state().elapsed > 0.4)
  await aim(hitX, 11.84)
  await waitResult('clear')
  assert.equal((await state()).save.unlocked, 3)
  console.log('Classic 01 and 02, letterboxed aim, real bank shots, movement, pause, blur and restart')
  await click('menu')
  await click('choose')
  await capture('Practice')
  await click('stage-2')
  await click('next')
  if (await button('skip').count()) await click('skip')
  await waitPlay()
  assert.equal((await state()).mode, 'practice')
  await page.keyboard.down('ArrowUp')
  await wait(() => qa.state().tanks[0].y < 9.0)
  await page.keyboard.up('ArrowUp')
  await key('Space')
  await wait(() => qa.state().mines.length === 1)
  await waitResult('hit')
  assert.equal((await state()).lives, 3)
  await click('next')
  if (await button('skip').count()) await click('skip')
  await click('next')
  if (await button('skip').count()) await click('skip')
  await waitPlay()
  await key('Escape')
  await click('choose')
  await click('back')
  await click('classic')
  await click('fresh')
  await click('next')
  if (await button('skip').count()) await click('skip')
  for (let i = 2; i >= 0; i--) {
    await waitPlay()
    await key('Space')
    await waitResult(i ? 'hit' : 'over')
    assert.equal((await state()).lives, i)
    if (i) {
      await click('next')
      if (await button('skip').count()) await click('skip')
      await click('next')
      if (await button('skip').count()) await click('skip')
    }
  }
  await capture('Game-over')
  await click('next')
  if (await button('skip').count()) await click('skip')
  assert.equal((await state()).lives, 3)
  console.log(
    'Practice unlock and penalty-free retry, arrow movement, real three-mine game over and new run',
  )
  await click('menu')
  await click('settings')
  await click('tab-advanced')
  await click('reset')
  await click('confirmReset')
  assert.equal((await state()).save.unlocked, 1)
  await click('back')
  await page.reload()
  await button('classic').waitFor()
  assert.equal((await state()).save.unlocked, 1)
  await page.setViewportSize({ width: 1280, height: 720 })
  // Start level 02 via menu by clearing 01 again. 02 has safe cover at spawn.
  await click('classic')
  await click('next')
  if (await button('skip').count()) await click('skip')
  await waitPlay()
  await aim(17.3, 3.1)
  await waitResult('clear')
  await click('next')
  if (await button('skip').count()) await click('skip')
  await click('next')
  if (await button('skip').count()) await click('skip')
  await waitPlay()
  await page.waitForTimeout(380)
  const metrics = await page.evaluate(async () => {
    const gl = document.querySelector('#fx').previousElementSibling.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const start = performance.now(),
      frames = qa.state().frames
    await new Promise((resolve) => setTimeout(resolve, 3000))
    const seconds = (performance.now() - start) / 1000
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
      seconds,
      frames: qa.state().frames - frames,
      mode: qa.state().save.quality,
    }
  })
  console.log(
    'Idle stage 02 at 1280x720',
    metrics,
    Math.round((metrics.frames / metrics.seconds) * 10) / 10,
    'fps',
  )
  await key('Escape')
  await click('settings')
  await click('tab-display')
  await click('quality')
  await click('back')
  await click('pause')
  await waitPlay()
  const frame = (await state()).frames
  const t0 = Date.now()
  await page.waitForTimeout(2500)
  const end = await state()
  console.log(
    'Other renderer',
    end.save.quality,
    'play frames',
    end.frames - frame,
    'ms',
    Date.now() - t0,
  )
  assert.ok(end.frames > frame)
  await capture('Alternate-renderer')
  await key('Escape')
  await click('settings')
  if ((await state()).save.quality !== 'fast') {
    await click('tab-display')
    await click('quality')
  }
  await click('back')
  await click('leave')
  await click('menu')
  await page.setViewportSize({ width: 1600, height: 900 })
  // Explicitly jump to later levels only for captures and victory UI coverage.
  for (const i of [0, 3, 5, 7, 9, 11, 15, 19]) {
    await page.evaluate((i) => qa.stage(i), i)
    await click('next')
    if (await button('skip').count()) await click('skip')
    await waitPlay()
    if (i === 0) await aim(17.3, 3.1)
    else if (i === 3) {
      await aim(14.95, 4)
      await page.waitForTimeout(296)
      await aim(4.3, 4.7)
    } else if (i === 5) await aim(7.1, 1.2)
    else if (i === 7) await aim(3, 8.3)
    else if (i === 9) await aim(15.1, 2.05)
    else await aim(10, 6)
    await page.waitForTimeout(i === 0 ? 580 : 335)
    // Encoding a large PNG can take longer than the remaining shot flight.
    // Check the scene at capture time while the game is still advancing.
    const scene = await state()
    assert.equal(scene.stage, i)
    assert.equal(scene.phase, 'play')
    if (i === 0) assert.ok(scene.shots.some((s) => s.owner === 0))
    await capture('Stage-' + String(i + 1).padStart(2, '0'))
  }
  await page.evaluate(() => qa.end(true))
  await waitResult('victory')
  assert.ok((await state()).save.won)
  await capture('Victory')
  await click('next')
  if (await button('skip').count()) await click('skip')
  assert.equal((await state()).stage, 0)
  const fallback = await browser.newPage({ viewport: { width: 1024, height: 640 } })
  fallback.on('pageerror', (e) => errors.push(e.message))
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      if (kind === 'webgl2') return null
      return original.call(this, kind, ...args)
    }
  })
  await fallback.goto(root)
  await fallback.locator('[data-action=classic]').click()
  await fallback.locator('[data-action=next]').click()
  await fallback.locator('[data-action=skip]').click()
  await fallback.mouse.click(820, 201)
  await fallback.getByText('Mission clear!', { exact: true }).waitFor({ timeout: 9000 })
  await fallback.close()
  console.log('Canvas fallback with WebGL 2 unavailable cleared 01')
  assert.deepEqual(errors, [])
  console.log('QA shortcuts only for stage captures and victory, no browser errors')
} catch (e) {
  console.error(errors, await state().catch(() => null))
  await capture('Failure')
  throw e
} finally {
  await browser.close()
  server.httpServer.close()
}
