import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=process.env.LIVE?null:await preview({preview:{host:'127.0.0.1'}})
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{const p=await b.newPage({viewport:{width:874,height:402},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true})
await p.addInitScript(()=>localStorage.setItem('clay-tanks.five.v1',JSON.stringify({hat:3,unlocked:15})))
await p.goto(server?.resolvedUrls.local[0]||'https://clay-tanks.vercel.app/')
await p.getByText('Customize',{exact:true}).waitFor()
await p.waitForSelector('.topper')
assert.ok(await p.evaluate(()=>{const angles=['.toy.blue div img+img','.topper'].map(s=>getComputedStyle(document.querySelector(s)).rotate);return angles[0]===angles[1]&&angles[0]!=='none'}))
await p.locator('[data-action=choose]').tap()
for(let i=0;i<3;i++){
await p.locator('[data-action=chapter-'+i+']').tap()
assert.equal(await p.locator('.tile:enabled').count(),5)
assert.ok(await p.locator('.index').evaluate(e=>e.scrollHeight<=e.clientHeight&&e.getBoundingClientRect().bottom<=innerHeight))
await p.locator('[data-action=pick-'+(5*i+4)+']').tap()
}
await p.screenshot({path:'/tmp/ch.png'})
await p.locator('[data-action=stage-14]').tap()
await p.getByText('Master Plan',{exact:true}).waitFor()
console.log('pass')
}finally{await b.close();server?.httpServer.close()}
