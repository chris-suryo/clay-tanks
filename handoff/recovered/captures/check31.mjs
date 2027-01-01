import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const server = await preview({ preview: { host: '127.0.0.1', port: 5672 } })
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await mkdir('captures', { recursive: true })
  const p = await b.newPage({
    viewport: { width: 874, height: 402 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const tap = (a) => p.locator('[data-action="' + a + '"]').tap()
  const c = await p.context().newCDPSession(p)
  await c.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { left: 62, right: 62, bottom: 21, top: 0 },
  })
  await p.goto(server.resolvedUrls.local[0] + '?qa=1')
  await p.waitForSelector('#home')
  await tap('garage')
  await tap('paint')
  await tap('back')
  await tap('choose')
  await tap('pick-0')
  await tap('stage-0')
  await tap('next')
  await tap('skip')
  await p.waitForFunction(() => qa.state().phase === 'play')
  const send = (type, ...touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints })
  let l = { id: 1, x: 98, y: 309 },
    r = { id: 2, x: 624, y: 190 }
  await send('touchStart', l)
  await send('touchStart', l, r)
  l.x += 40
  r.y -= 50
  await send('touchMove', l, r)
  await p.waitForFunction(() => qa.state().tanks[0].distance > 0)
  await send('touchEnd', r)
  await send('touchEnd')
  await p.waitForFunction(() => qa.state().shots.some((s) => s.owner === 0))
  console.log('Practice, steering, aim and release OK')
  await p.evaluate(() => qa.stage(4))
  await tap('next')
  await tap('skip')
  await p.evaluate(() => qa.end(true))
  await tap('next')
  await p.waitForSelector('.crossing')
  await p.evaluate(()=>{for(const a of document.querySelector(".crossing").getAnimations({subtree:true})){a.pause();a.currentTime=1730}});await p.screenshot({path:"/tmp/cross31.png"});await p.evaluate(()=>document.querySelector(".crossing").click())
  await p.waitForSelector('.crossing', { state: 'detached' })
  assert.equal(await p.evaluate(() => qa.state().stage), 5)
  await p.reload()
  await tap('continue')
  assert.equal(await p.locator('h1').innerText(), 'Crosswind')
  assert.deepEqual(errors, [])
  console.log('Chapter change and Continue OK (forced stage 5 clear)')
} finally {
  await b.close()
  await server.close()
}
