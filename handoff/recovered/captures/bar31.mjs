import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const server = await createServer({ server: { host: '127.0.0.1', watch: null, hmr: false } })
await server.listen()
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try{const p=await b.newPage({viewport:{width:1024,height:576}});await p.goto(server.resolvedUrls.local[0]+"?qa=1")
for (const quality of ['fast','fine']){
await p.evaluate(q=>localStorage.setItem('clay-tanks.five.v1',JSON.stringify({quality:q})),quality)
await p.reload()
await p.waitForSelector('#home')
await p.evaluate(()=>qa.stage(0))
await p.waitForFunction(()=>qa.state().ready)
await p.evaluate(()=>{let [a,b,c]=qa.state().tanks;Object.assign(a,{x:10,y:10,aim:0});Object.assign(b,{x:11.54,y:10,aim:Math.PI});Object.assign(c,{x:2,y:.77,aim:-Math.PI/2})})
await p.setViewportSize({width:1022,height:575});await p.waitForTimeout(450);await p.setViewportSize({width:1024,height:576})
console.log(await p.evaluate(()=>qa.state().save.quality))
await p.evaluate(()=>document.querySelector('#ui').style.display='none')
await p.screenshot({path:'/tmp/'+quality+'31.png'})
}
}finally{await b.close();await server.close()}
