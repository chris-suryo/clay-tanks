// Hold the first arena off the wire, then fail a tank sheet once. The game
// must never start behind the title art, nor require a reload to recover.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const server = await preview({ preview: { host: '127.0.0.1', port: 5551 } })
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const b = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(9000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const tap = (name) => p.locator('[data-action="' + name + '"]').tap()
const next = p.locator('[data-action=next]')
let release
const gate = new Promise((r) => {
  release = r
})
let fail = false,
  failed = 0
await p.route('**/plates/0.webp', async (route) => {
  await gate
  await route.continue()
})
await p.route('**/plates/blue.webp', async (route) => {
  if (fail) {
    failed++
    await route.fulfill({ status: 503, body: '' })
  } else await route.continue()
})
try {
  await mkdir('captures', { recursive: true })
  // The title fetches the first arena early, so the load event waits for the gate.
  await p.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  await tap('classic')
  await next.waitFor()
  await p.keyboard.press('Enter')
  await p.waitForTimeout(100)
  await p.screenshot({ path: 'captures/loading.png' })
  assert.equal(
    await p.locator('#field.playing').count(),
    0,
    'Loading entered play before assets arrived',
  )
  assert.ok(await next.isDisabled())
  assert.equal(await next.textContent(), 'Loading…')
  release()
  await tap('next')
  if (await p.locator('[data-action=skip]').count()) await tap('skip')
  await p.locator('#field.playing').waitFor()
  await tap('pause')
  await tap('leave')
  await tap('menu')
  fail = true
  await p.reload()
  await tap('continue')
  await p.getByRole('button', { name: 'Retry loading' }).waitFor()
  assert.ok(failed > 0)
  assert.equal(await p.locator('#field.playing').count(), 0)
  await p.screenshot({ path: 'captures/loading-failed.png' })
  fail = false
  await tap('next')
  if (await p.locator('[data-action=skip]').count()) await tap('skip')
  await p.getByRole('button', { name: 'Start', exact: true }).waitFor()
  await tap('next')
  if (await p.locator('[data-action=skip]').count()) await tap('skip')
  await p.locator('#field.playing').waitFor()
  await p.touchscreen.tap(632, 113)
  await p.locator('.ammo i.empty').first().waitFor()
  assert.deepEqual(errors, [])
  console.log('Held stage, guarded Enter, image failure and retry, touch fire without game hooks.')
} finally {
  release()
  await b.close()
  server.httpServer.close()
}
