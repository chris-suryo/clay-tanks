import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-gpu']})
try{
const p=await b.newPage()
p.setDefaultTimeout(9000)
await p.addInitScript(()=>{localStorage.setItem('clay.private.optin.v1','yes');localStorage.setItem('clay.private.device','0'.repeat(64))})
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.pathname==='/api/attempt')return r.fulfill({status:204})
 return r.fulfill({path:'dist'+(u.pathname==='/'?'/index.html':u.pathname)})
})
await p.goto('https://clay-tanks.vercel.app/')
await p.getByText('Missions',{exact:true}).click()
await p.locator('[data-action=chapter-3]').click()
assert.equal(await p.locator('.tile:enabled').count(),5)
await p.locator('[data-action=stage-19]').click()
await p.getByText('Last Train',{exact:true}).waitFor()
console.log('paired access smoke OK')
}finally{await b.close()}
