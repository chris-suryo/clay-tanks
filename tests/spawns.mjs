import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const server = await createServer({ server: { host: '127.0.0.1', watch: null, hmr: false } })
await server.listen()
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1024, height: 576 } })
  await p.goto(server.resolvedUrls.local[0] + '?qa=1')
  await p.waitForSelector('#home')
  for (let n = Number(process.argv[2] || 0); n < 25; n++) {
    await p.evaluate((n) => qa.stage(n), n)
    await p.waitForFunction(() => qa.state().ready)
    const data = await p.evaluate(async () => {
      const a = document.createElement('canvas')
      a.width = 1024
      a.height = 576
      const c = a.getContext('2d')
      const bg = document.querySelector('#bg')
      await bg.decode()
      c.drawImage(bg, 0, 0, 1024, 576)
      for (const layer of document.querySelectorAll('#world canvas:not([hidden])'))
        if (layer.width && layer.height) c.drawImage(layer, 0, 0, 1024, 576)
      return a.toDataURL('image/webp', 0.9).split(',')[1]
    })
    await writeFile('public/plates/spawn' + n + '.webp', Buffer.from(data, 'base64'))
  }
} finally {
  await b.close()
  await server.close()
}
