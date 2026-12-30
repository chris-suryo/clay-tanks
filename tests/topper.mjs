import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = process.env.LIVE ? null : await preview({ preview: { host: '127.0.0.1' } })
const b = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 874, height: 402 },
    ignoreHTTPSErrors: true,
  })
  const tap = (a) => p.locator('[data-action=' + a + ']').tap()
  await p.goto(server?.resolvedUrls.local[0] || 'https://clay-tanks.vercel.app/')
  await tap('garage')
  await tap('hat')
  assert.match(await p.locator('[data-action=hat]').textContent(), /Cap/)
  await tap('back')
  await p.reload()
  await p.waitForSelector('.topper')
  await tap('garage')
  await tap('hat')
  assert.match(await p.locator('[data-action=hat]').textContent(), /None/)
  console.log('fresh profile cap, reload and remove OK')
} finally {
  await b.close()
  server?.httpServer.close()
}
