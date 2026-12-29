import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium' })
const p = await b.newPage({ viewport: { width: 1600, height: 980 } })
const board = await b.newPage({ viewport: { width: 3296, height: 2080 } })
mkdirSync('captures', { recursive: true })
await p.goto(process.env.LAB_URL || 'http://127.0.0.1:5738')
for (const tab of ['Home', 'Missions', 'Settings', 'HUD', 'Type']) {
  await p.locator('header [data-act=' + tab + ']').click()
  let grid = ''
  for (const k of 'ABCD') {
    await p.locator('header [data-act=' + k + ']').click()
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
    })
    const data = await p.locator('main').screenshot({ path: 'captures/' + tab + k + '.png' })
    grid +=
      '<section><div><b>' +
      k +
      '</b>' +
      (await p.locator('header span').innerText()) +
      '<small>' +
      {
        A: 'Lilita One 400 + DM Sans 500 / 700',
        B: 'Bungee 400 + Outfit 600 / 800',
        C: 'Outfit 800 / 600',
        D: 'Barlow Condensed 700 + DM Sans 500 / 700',
      }[k] +
      '</small></div><img src="data:image/png;base64,' +
      data.toString('base64') +
      '"></section>'
  }
  await board.setContent(
    '<style>body{margin:32px;background:#101116;color:white;font:700 36px Arial}main{display:grid;grid-template-columns:1fr 1fr;gap:16px 32px}div{height:86px;display:flex;align-items:center;gap:20px}b{background:#ffeacc;color:#222;border-radius:10px;text-align:center;width:54px;line-height:54px}small{font:400 28px Arial;margin-left:auto;color:#ccc}img{display:block}header{font-size:34px;color:#ffeacc;letter-spacing:4px}</style><header>CLAY TANKS &nbsp; / &nbsp; ' +
      tab.toUpperCase() +
      ' &nbsp; / &nbsp; 06 &nbsp; CROSSWIND</header><main>' +
      grid +
      '</main>',
  )
  await board.screenshot({ path: 'captures/Clay-Tanks-' + tab + '.jpg', type: 'jpeg', quality: 93 })
}
await b.close()
