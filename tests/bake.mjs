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
  await page.goto(server.resolvedUrls.local[0] + 'art.html')
  await page.waitForFunction(() => !!window.bake)
  await mkdir('public/plates', { recursive: true })
  const list = process.argv.slice(2).map(Number)
  if (!list.length || process.argv.includes('sheets') || process.argv.includes('extras'))
    for (const kind of process.argv.includes('extras')
      ? ['extras']
      : ['brown', 'gold', 'coal', 'ivory', 'extras', 'blue', 'amber', 'red', 'mint', 'plum']) {
      const img = await page.evaluate((k) => window.bakeSheet(k), kind)
      await writeFile('public/plates/' + kind + '.webp', Buffer.from(img, 'base64'))
      console.log(kind)
    }
  for (const i of list.length ? list : Array.from({ length: 13 }, (_, i) => i - 1)) {
    if (isNaN(i)) continue
    const t = Date.now()
    const img = await page.evaluate((i) => window.bake(i), i)
    await writeFile('public/plates/' + (i < 0 ? 'menu' : i) + '.webp', Buffer.from(img, 'base64'))
    console.log('Baked', i, Date.now() - t, 'ms')
  }
} finally {
  await b.close()
  await server.close()
}
