import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({preview:{host:'127.0.0.1',port:5659}})
const browser = await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try {
  for (const [quality, mobile] of [['fast',false],['fine',false],['fast',true]]) {
    const p=await browser.newPage({viewport:mobile?{width:852,height:393}:{width:1280,height:720}, isMobile:mobile, hasTouch:mobile})
    const errors=[]; p.on('pageerror',e=>errors.push(e.message))
    // Keep software rendering delays from consuming the entire approach window.
    await p.addInitScript(() => {
      let sim = performance.now(), prev = sim
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = fn => raf(now => {
        sim += Math.min(8, Math.max(0, now - prev)); prev = now; fn(sim)
      })
    })
    await p.addInitScript(q=>localStorage.setItem('clay-tanks.five.v1', JSON.stringify({quality:q})), quality)
    await p.goto(server.resolvedUrls.local[0]+'?qa=1')
    await p.evaluate(()=>qa.stage(18)); await p.locator('[data-action=next]').click()
    await p.locator('[data-action=skip]').click()
    await p.waitForFunction(()=>qa.state().elapsed>0.01)
    const start=await p.evaluate(()=>qa.state().freight)
    assert.equal(start.branch,0); assert.ok(start.pos<1120)
    const target=await p.evaluate(()=>qa.project(3.4,6.6))
    if (mobile) await p.touchscreen.tap(target.x,target.y)
    else { await p.mouse.move(target.x,target.y); await p.mouse.click(target.x,target.y) }
    await p.waitForFunction(()=>qa.state().freight?.branch===1,null,{timeout:30000})
    await p.screenshot({path:`captures/junction-switch-${mobile?'phone':quality}.png`})
    assert.deepEqual(errors,[]); console.log(mobile?'phone':quality, 'spawn shot selected upper branch')
    await p.close()
  }
} finally {await browser.close(); await server.close()}
