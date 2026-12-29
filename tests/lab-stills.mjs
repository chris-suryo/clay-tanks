import { chromium } from 'playwright'
import { preview } from 'vite'
import { writeFileSync } from 'node:fs'
const server = await preview({
  build: { outDir: process.env.GAME_DIST || 'dist' },
  preview: { host: '127.0.0.1', port: 5680 },
})
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' })
  await p.addInitScript(() => {
    let frames = [],
      time
    window.requestAnimationFrame = (fn) => frames.push(fn)
    window.step = () => {
      time ??= performance.now()
      time += 16.667
      for (const fn of frames.splice(0)) fn(time)
    }
  })
  await p.goto(server.resolvedUrls.local[0] + '?qa=1')
  await p.addStyleTag({ content: '#hud{display:none!important}' })
  const data = []
  for (const i of [5, 0, 1, 2, 3, 4, 6, 7, 8, 9]) {
    await p.evaluate((i) => qa.stage(i), i)
    await p.waitForFunction(() => qa.state().ready, null, { polling: 60 })
    await p.locator('[data-action=next]').click()
    await p.locator('[data-action=skip]').click()
    await p.evaluate(() => step())
    const start = await p.evaluate(() => {
      let t = qa.state().tanks[0]
      return qa.project(t.x, t.y)
    })
    await p.mouse.click(start.x + (start.x > 750 ? -320 : 320), start.y - 90)
    await p.evaluate(() => {
      for (let i = 0; i < 7; i++) step()
    })
    data[i] = await p.evaluate(() => {
      let s = qa.state(),
        t = s.tanks[0]
      return { ...qa.project(t.x, t.y), enemies: s.tanks.length - 1, shots: s.shots.length }
    })
    await p.screenshot({ path: 'public/lab/field' + i + '.png' })
    console.log(i, data[i])
  }
  writeFileSync('public/lab/poses.json', JSON.stringify(data))
} finally {
  await b.close()
  await server.close()
}
