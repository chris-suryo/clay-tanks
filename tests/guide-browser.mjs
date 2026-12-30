import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:5901}})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try {
  mkdirSync('captures',{recursive:true})
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:852,height:393}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(server.resolvedUrls.local[0]+'?qa=1')
    await page.locator('[data-action=guide]').click()
    assert.equal(await page.locator('.guide-list .locked').count(),13)
    assert.equal(await page.locator('.guide-role').count(),0)
    await page.waitForTimeout(300)
    const bounds = await page.locator('.card').boundingBox()
    const back = await page.locator('.card [data-action=back]').boundingBox()
    assert.ok(bounds.y >= 0 && back.y + back.height <= page.viewportSize().height)
    if (mobile) {
      const box = await page.locator('.guide-list').boundingBox()
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height-30}]})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width/2,y:box.y+30}]})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await page.waitForTimeout(300)
      assert.ok(await page.locator('.guide-list').evaluate(e=>e.scrollTop)>0)
    }
    await page.screenshot({path:`captures/guide-${mobile?'phone':'desktop'}.png`})
    await page.locator('[data-action=back]').click()
    await page.locator('[data-action=classic]').click()
    await page.locator('[data-action=next]').click()
    await page.locator('[data-action=skip]').click()
    await page.waitForFunction(()=>qa.state().elapsed>0.1)
    await page.evaluate(()=>qa.end(true))
    await page.waitForSelector('.discovery')
    await page.locator('[data-action=menu]').click()
    await page.locator('[data-action=guide]').click()
    assert.ok(await page.locator('.guide-list article:not(.locked)').count()>0)
    assert.equal(await page.locator('.guide-role').count(), await page.locator('.guide-list article:not(.locked)').count())
    assert.equal(await page.locator('.locked .guide-role, .locked .guide-mark').count(), 0)
    await page.waitForTimeout(1000)
    await page.screenshot({path:`captures/guide-unlocked-${mobile?'phone':'desktop'}.png`})
    await page.reload()
    await page.locator('[data-action=guide]').click()
    assert.ok(await page.locator('.guide-list article:not(.locked)').count()>0)
    // A seeded local profile exercises the full list layout, not encounter logic.
    await page.evaluate(() => {
      const key = 'clay-tanks.five.v1'
      const save = JSON.parse(localStorage.getItem(key) || '{}')
      save.encountered = ['brown','amber','red','mint','plum','gold','ivory','coal','viper','oracle','warden','guard','king']
      localStorage.setItem(key, JSON.stringify(save))
    })
    await page.reload()
    await page.locator('[data-action=guide]').click()
    assert.equal(await page.locator('.guide-role').count(),13)
    assert.equal(await page.locator('.guide-specialist').count(),5)
    assert.equal(await page.locator('.guide-list article').evaluateAll(rows => rows.every(row => {
      const box = row.getBoundingClientRect()
      return [...row.children].every(child => child.getBoundingClientRect().bottom <= box.bottom + 1)
    })), true)
    await page.waitForTimeout(1000)
    await page.screenshot({path:`captures/guide-full-${mobile?'phone':'desktop'}.png`})
    assert.deepEqual(errors,[])
    console.log(mobile?'phone':'desktop','guide discovery and reload passed')
    await page.close()
  }
}finally{await browser.close();await server.close()}
