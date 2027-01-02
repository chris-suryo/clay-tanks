import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5612, watch: null, hmr: false },
})
await server.listen()
const b = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await b.newPage()
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await page.goto(
    server.resolvedUrls.local[0] +
      (process.argv[2] === 'hero' && process.argv.length === 3 ? 'art.html?hero' : 'art.html'),
  )
  await page.waitForFunction(() => !!window.bake)
  await mkdir('public/plates', { recursive: true })
  if (process.argv.includes('hero'))
    for (const kind of ['blue', 'amber'])
      for (const part of ['body', 'head'])
        await writeFile(
          'public/plates/' + kind + part + '.webp',
          Buffer.from(await page.evaluate(([k, p]) => window.hero(k, p), [kind, part]), 'base64'),
        )
  // Every player finish: the full turntable, the title sculpture and a small
  // body and turret for Customize.
  if (process.argv.includes('paint'))
    for (let coat = 0; coat < 5; coat++) {
      const save = (name, data) => writeFile('public/plates/' + name + '.webp', Buffer.from(data, 'base64'))
      const sheet = await page.evaluate((n) => window.bakeSheet('blue', n), coat)
      await save(
        'sample' + coat,
        await page.evaluate(async (data) => {
          const img = new Image()
          img.src = 'data:image/webp;base64,' + data
          await img.decode()
          const c = Object.assign(document.createElement('canvas'), { width: 192, height: 384 })
          c.getContext('2d').drawImage(img, 0, 0, 192, 192, 0, 0, 192, 192)
          c.getContext('2d').drawImage(img, 0, 384, 192, 192, 0, 192, 192, 192)
          return c.toDataURL('image/webp', 0.94).split(',')[1]
        }, sheet),
      )
      if (!coat) continue
      await save('blue' + coat, sheet)
      for (const part of ['body', 'head'])
        await save('blue' + part + coat, await page.evaluate(([p, n]) => window.hero('blue', p, n), [part, coat]))
      console.log('paint', coat)
    }
  if (process.argv.includes('flight'))
    for (const part of process.argv[3]?.split(',') ?? ['heli', 'rotor', 'riders', 'near', ...['desk', 'wall', 'bench'].flatMap((name) => [0, 1, 2, 3, 4].map((n) => name + n))])
      await writeFile('public/plates/' + part + '.webp', Buffer.from(await page.evaluate((p) => window.flight(p), part), 'base64'))
  if (process.argv.includes('icon')) {
    for (const size of [180, 192, 512])
      await writeFile(
        `public/tank-${size}.png`,
        Buffer.from(await page.evaluate((n) => window.tankIcon(n), size), 'base64'),
      )
  }
  if (process.argv.includes('cap'))
    await writeFile(
      'public/plates/piece14.webp',
      Buffer.from(await page.evaluate(() => window.trinket(14)), 'base64'),
    )
  if (process.argv.includes('crown'))
    await writeFile(
      'public/plates/piece15.webp',
      Buffer.from(await page.evaluate(() => window.trinket(15)), 'base64'),
    )
  if (!process.argv.slice(2).length || process.argv.includes('trinkets'))
    for (let j = 1; j <= 15; j++)
      await writeFile(
        'public/plates/piece' + j + '.webp',
        Buffer.from(await page.evaluate((i) => window.trinket(i), j), 'base64'),
      )
  const list = process.argv.slice(2).map(Number)
  if (
    !list.length ||
    process.argv.includes('elite') ||
    process.argv.includes('sheets') ||
    process.argv.includes('extras')
  )
    for (const kind of process.argv.includes('elite')
      ? ['viper', 'oracle', 'guard', 'warden', 'king']
      : process.argv.includes('extras')
        ? ['extras']
        : ['brown', 'gold', 'coal', 'ivory', 'extras', 'blue', 'amber', 'red', 'mint', 'plum']) {
      const img = await page.evaluate((k) => window.bakeSheet(k), kind)
      await writeFile('public/plates/' + kind + '.webp', Buffer.from(img, 'base64'))
      console.log(kind)
    }
  for (const i of list.length ? list : Array.from({ length: 25 }, (_, i) => i)) {
    if (isNaN(i)) continue
    const t = Date.now()
    const img = await page.evaluate((i) => window.bake(i), i)
    await writeFile(
      'public/plates/' + (i < 0 ? 'legacy-menu' : i) + '.webp',
      Buffer.from(img, 'base64'),
    )
    if (i >= 0)
      await writeFile(
        'public/plates/cover' + i + '.webp',
        Buffer.from(await page.evaluate(() => window.cover), 'base64'),
      )
    console.log('Baked', i, Date.now() - t, 'ms')
  }
} finally {
  await b.close()
  await server.close()
}
