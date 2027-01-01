import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const local=!process.env.LIVE
const server=local?await preview({preview:{host:'127.0.0.1'}}):null
const base=local?server.resolvedUrls.local[0]:'https://clay-tanks.vercel.app/'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({ignoreHTTPSErrors:true})
p.on('pageerror',e=>console.error(e.message))
await p.goto(base)
await p.waitForSelector('#home')
await p.goto(base+'?practice=15')
await p.waitForSelector('[data-action=next]:enabled')
assert.equal(await p.locator('h1').textContent(),'Master Plan')
await p.click('[data-action=next]');await p.click('[data-action=skip]')
await p.keyboard.press('Space')
await p.waitForSelector('#remote:not([hidden])',{state:'attached'})
await p.keyboard.press('e')
await p.waitForFunction(()=>localStorage.getItem('clay.five.history.1'))
await p.reload()
console.log(base,await p.evaluate(()=>JSON.parse(localStorage.getItem('clay.five.history.1')).at(-1).cause))
}finally{await b.close();server?.httpServer.close()}
