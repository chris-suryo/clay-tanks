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
  await p.goto(server.resolvedUrls.local[0]+'?qa=1')
  await p.locator('[data-action=records]').click()
  await p.locator('#nickname').fill('CHRIS')
  await p.locator('[data-action=back]').click()
  await p.locator('[data-action=classic]').click()
  await p.locator('[data-action=next]').click();await p.locator('[data-action=skip]').click()
  await p.waitForFunction(()=>qa.state().elapsed>0.1)
  await p.evaluate(()=>qa.end(true))
  await p.waitForSelector('h1:text-is("Mission clear!")')
  await p.locator('[data-action=menu]').click()
  await p.locator('[data-action=records]').click()
  await p.waitForTimeout(300)
  assert.match(await p.locator('.records').innerText(),/CHRIS.*1\/25/s)
  const back=await p.locator('.card [data-action=back]').boundingBox()
  assert.ok(back.y>=0&&back.y+back.height<=p.viewportSize().height)
  await p.screenshot({path:'captures/records-'+(mobile?'phone':'desktop')+'.png'})
  await p.reload();await p.locator('[data-action=records]').click()
  assert.match(await p.locator('.records').innerText(),/CHRIS.*1\/25/s)
  assert.deepEqual(errors,[])
  console.log(mobile?'phone':'desktop','records verified through menu, stage and reload')
  await p.close()
 }
}finally{await browser.close();await server.close()}
