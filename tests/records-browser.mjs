import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const server=await preview({preview:{host:'127.0.0.1',port:5902}})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try {
 mkdirSync('captures',{recursive:true})
 for(const mobile of [false,true]) {
  const p=await browser.newPage({viewport:mobile?{width:852,height:393}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  const openRecords=async()=>{for(const a of ['settings','tab-advanced','records'])await p.locator('[data-action='+a+']').click()}
  await p.goto(server.resolvedUrls.local[0]+'?qa=1')
  await openRecords()
  await p.locator('#nickname').fill('CHRIS')
  // Records lives in Settings. Back and Escape both return to its tab.
  await p.locator('.card [data-action=settings]').click()
  await p.waitForSelector('[data-action=tab-advanced].active')
  await p.locator('[data-action=records]').click()
  await p.keyboard.press('Escape')
  await p.waitForSelector('[data-action=tab-advanced].active')
  await p.locator('[data-action=back]').click()
  assert.deepEqual(await p.locator('#bench button').allInnerTexts(),['Classic','Missions','Multiplayer','Settings','Field Guide','Customize'])
  await p.locator('[data-action=classic]').click()
  await p.locator('[data-action=next]').click();await p.locator('[data-action=skip]').click()
  await p.waitForFunction(()=>qa.state().elapsed>0.1)
  await p.evaluate(()=>qa.end(true))
  await p.waitForSelector('h1:text-is("Mission clear!")')
  await p.locator('[data-action=menu]').click()
  await openRecords()
  await p.waitForTimeout(300)
  assert.match(await p.locator('.records').innerText(),/CHRIS.*1\/25/s)
  const back=await p.locator('.card [data-action=settings]').boundingBox()
  assert.ok(back.y>=0&&back.y+back.height<=p.viewportSize().height)
  await p.screenshot({path:'captures/records-'+(mobile?'phone':'desktop')+'.png'})
  await p.reload();await openRecords()
  assert.match(await p.locator('.records').innerText(),/CHRIS.*1\/25/s)
  assert.deepEqual(errors,[])
  console.log(mobile?'phone':'desktop','records verified through menu, stage and reload')
  await p.close()
 }
}finally{await browser.close();await server.close()}
