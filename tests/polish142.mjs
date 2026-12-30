import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const s=await preview({preview:{port:5875,host:'127.0.0.1'}})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-gpu']})
try {
const p=await b.newPage({viewport:{width:874,height:402},hasTouch:true,isMobile:true})
const errors=[];p.on('pageerror',e=>errors.push(e.message))
const hit=a=>p.locator('[data-action='+a+']').tap()
await p.goto(s.resolvedUrls.local[0]+'?qa=1');await p.waitForSelector('#home')
mkdirSync('captures',{recursive:true})
await p.evaluate(()=>qa.stage(4));await hit('next');await hit('skip');await p.evaluate(()=>qa.end(true))
await p.waitForFunction(()=>qa.state().phase==='clear'&&!qa.state().delay)
assert.equal(await p.locator('.life-award').innerText(),'+1 LIFE')
await p.screenshot({path:'captures/142-life.png'})
await hit('next');await p.waitForSelector('.crossing');await p.screenshot({path:'captures/142-transition.png'})
await p.evaluate(()=>qa.stage(15));await hit('next');await hit('skip');await p.waitForFunction(()=>qa.state().phase==='play')
await p.screenshot({path:'captures/142-railway.png'})
assert.deepEqual(errors,[]);console.log('PASS life award, chapter transition and railway rendering')
}finally{await b.close();await s.close()}
